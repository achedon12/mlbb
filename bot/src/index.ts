import { fileURLToPath } from "node:url";
import { REST, Routes, ShardingManager } from "discord.js";
import { TtlCache } from "./cache.js";
import { ConfigError, loadConfig, requireDiscord, type Config } from "./config.js";
import { makeView } from "./embeds/common.js";
import { testMessage } from "./embeds/announcements.js";
import { greetingMessage } from "./embeds/greetings.js";
import { onboardingMessage } from "./embeds/onboarding.js";
import { ticketPanelMessage } from "./embeds/tickets.js";
import { createInternalServer, type InternalApi } from "./http/server.js";
import { log } from "./log.js";
import { DailyPoster } from "./managers/daily-poster.js";
import { CommunityEvents, restMessages } from "./managers/community-events.js";
import { restRoles } from "./community/roles.js";
import { predictionsApi } from "./site/predictions.js";
import { DeliveryService } from "./managers/delivery.js";
import { TierVoteChallengeManager, restEventsDiscord } from "./managers/tier-vote-challenge.js";
import { communityEventsApi } from "./site/community-events.js";
import { eventTargetsOf } from "./site/community.js";
import { WeeklyRecapManager, restRecapDiscord } from "./managers/weekly-recap.js";
import { recapApi } from "./site/recap.js";
import { Fleet } from "./managers/fleet.js";
import { LevelsManager, restLevelsDiscord } from "./managers/levels.js";
import { levelsApi } from "./site/levels.js";
import { ListingPoster, postCommandsToDbl } from "./managers/listing.js";
import { COMMANDS } from "./commands/index.js";
import { classifyError, errorLabel, restPoster } from "./managers/poster.js";
import { messageRest, publishRoleMenu, removeRoleMenuMessage } from "./managers/role-menu-publisher.js";
import { serializedLinkedRoles } from "./managers/linked-roles.js";
import { statsAnswer } from "./managers/stats.js";
import { SiteClient } from "./site/internal-api.js";
import { GameData } from "./site/game-data.js";
import { SupportApi } from "./site/support.js";
import { PatchThreads } from "./managers/patch-thread.js";
import { BOT_VERSION } from "./version.js";

/**
 * Manager process: spawns the shards (one gateway connection each, see
 * `shard.ts`) and runs everything that does not need the gateway: the
 * internal HTTP server, announcement delivery, daily posts, the full guild
 * sync and the bot-list stats.
 */

/** A full sync also catches servers left while the bot was down; twice a day is enough. */
const FULL_SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;

function startupConfig(): { config: Config; token: string; clientId: string } {
  try {
    const config = loadConfig();
    const { token, clientId } = requireDiscord(config);
    return { config, token, clientId };
  } catch (error) {
    if (error instanceof ConfigError) {
      log.error(error.message);
      process.exit(1);
    }
    throw error;
  }
}

const { config, token, clientId } = startupConfig();
if (!config.BOT_API_SECRET) {
  log.warn("BOT_API_SECRET is not set: settings, announcements, daily games and the internal API are off");
}
const site = config.BOT_API_SECRET ? new SiteClient(config.SITE_INTERNAL_URL, config.BOT_API_SECRET) : null;

const manager = new ShardingManager(fileURLToPath(new URL("./shard.js", import.meta.url)), {
  token,
  totalShards: "auto",
  respawn: true,
  mode: "process",
});
manager.on("shardCreate", (shard) => {
  log.info("shard launched", { shard: shard.id });
  shard.on("death", () => log.warn("shard died, respawning", { shard: shard.id }));
});

const fleet = new Fleet(manager);
const rest = new REST({ version: "10" }).setToken(token);
const poster = restPoster(rest);
let ready = false;
const startedAt = Date.now();

/** Channel ids each server lets the bot post in, cached briefly. */
const channelCache = new TtlCache<Set<string>>(5 * 60 * 1000, 5000);
async function ownsChannel(guildId: string, channelId: string): Promise<boolean> {
  const ids = await channelCache.getOrLoad(guildId, async () => new Set((await fleet.channels(guildId))?.channels.map((c) => c.id) ?? []));
  return ids.has(channelId);
}

/**
 * A server's custom emojis, for the dashboard's role menu pickers: one REST
 * call, cached a minute (the emoji cache of the shards is off), and dropped
 * when the dashboard saves.
 */
type Emoji = { id: string; name: string; animated: boolean };
const emojiCache = new TtlCache<Emoji[]>(60 * 1000, 500);
const messages = messageRest(rest);
async function guildEmojis(guildId: string): Promise<Emoji[] | null> {
  if (!(await fleet.hasGuild(guildId))) return null;
  return emojiCache.getOrLoad(guildId, async () => {
    const raw = (await rest.get(Routes.guildEmojis(guildId))) as { id?: string | null; name?: string | null; animated?: boolean; available?: boolean }[];
    return raw
      .filter((e): e is { id: string; name: string; animated?: boolean; available?: boolean } => Boolean(e.id && e.name) && e.available !== false)
      .map((e) => ({ id: e.id, name: e.name, animated: e.animated === true }))
      .slice(0, 500);
  });
}

// A discussion thread and a poll on the patch announcement, in the servers that turned them on.
const gameData = new GameData(config.SITE_URL);
const patchThreads = site
  ? new PatchThreads({
      support: new SupportApi(site),
      adjustments: async (version) => (await gameData.patch(version))?.adjustments ?? [],
      rest,
    })
  : null;

const delivery = site
  ? new DeliveryService({
      site,
      poster,
      siteUrl: config.SITE_URL,
      ownsChannel,
      defaultChannel: async (guildId) => (await fleet.channels(guildId))?.defaultChannelId ?? null,
      chatChannel: async (guildId) => (await fleet.channels(guildId))?.chatChannelId ?? null,
      onSent: (a, target, channelId, messageId) => {
        if (!patchThreads || a.type !== "patches") return;
        const version = (a.payload as { version?: unknown }).version;
        if (typeof version !== "string") return;
        void patchThreads.announced({ guildId: target.guildId, channelId, messageId, version });
      },
    })
  : null;
const daily = site
  ? new DailyPoster({ site, poster, siteUrl: config.SITE_URL, botId: clientId, ownsChannel })
  : null;
// Predictions and weekly champions, in every server that set their channel.
const communityEvents = site
  ? new CommunityEvents({
      api: predictionsApi(site),
      messages: restMessages(rest, clientId),
      roles: restRoles(rest, clientId),
      championTargets: () => eventTargetsOf(site, "weeklyChampionsChannelId"),
      ownsChannel,
      siteUrl: config.SITE_URL,
    })
  : null;
// The monthly tier list vote and the weekly challenge, likewise.
const tierVoteChallenge = site
  ? new TierVoteChallengeManager({
      botId: clientId,
      api: communityEventsApi(site),
      discord: restEventsDiscord(rest),
      roles: restRoles(rest, clientId),
      voteTargets: () => eventTargetsOf(site, "tierVoteChannelId"),
      challengeTargets: () => eventTargetsOf(site, "weeklyChallengeChannelId"),
      ownsChannel,
      stats: async () => ({ rankings: (await gameData.rankings()).heroes, heroes: await gameData.heroes() }),
      siteUrl: config.SITE_URL,
    })
  : null;
// The weekly recap, in every server that chose a channel with /recap.
const weeklyRecap = site
  ? new WeeklyRecapManager({
      botId: clientId,
      records: predictionsApi(site),
      site: recapApi(site),
      discord: restRecapDiscord(rest),
      ownsChannel,
      siteUrl: config.SITE_URL,
      championGuilds: async () => (await eventTargetsOf(site, "weeklyChampionsChannelId")).map((t) => t.guildId),
    })
  : null;
// Activity levels and streak reminders: in every server that turned them on.
const levels = site
  ? new LevelsManager({
      api: levelsApi(site),
      discord: restLevelsDiscord(rest),
      roles: restRoles(rest, clientId),
      ownsChannel,
      siteUrl: config.SITE_URL,
    })
  : null;
const listing = new ListingPoster(clientId, { topgg: config.TOPGG_TOKEN, dbl: config.DBL_TOKEN, dbotsgg: config.DBOTSGG_TOKEN }, async () => ({
  guilds: (await fleet.guilds()).length,
  shards: fleet.shardCount,
}));

async function fullSync(): Promise<void> {
  if (!site) return;
  try {
    // One call with every shard's servers: a partial list sent as `full`
    // would mark the other shards' servers as left.
    const guilds = await fleet.guilds();
    await site.syncGuilds(true, guilds);
    log.info("full guild sync", { guilds: guilds.length });
  } catch (error) {
    log.warn("full guild sync failed", { error });
  }
}

const linkedRoles = serializedLinkedRoles(rest, config.SUPPORT_GUILD_ID);

const api: InternalApi = {
  ready: () => ready,
  linkedRoles,
  manageableGuilds: (userId) => fleet.manageable(userId),
  isManageable: (guildId, userId) => fleet.isManageable(guildId, userId),
  channels: (guildId) => fleet.channels(guildId),
  grantable: (guildId, userId) => fleet.grantable(guildId, userId),
  flush: () => delivery?.flush() ?? Promise.resolve(null),
  emojis: (guildId) => guildEmojis(guildId),
  async refresh(guildId) {
    channelCache.delete(guildId);
    emojiCache.delete(guildId);
    await fleet.forget(guildId);
  },
  async publishRoleMenu(guildId, menu) {
    channelCache.delete(guildId);
    const result = await publishRoleMenu(messages, makeView(config.SITE_URL, "role-menu"), menu, (channelId) =>
      ownsChannel(guildId, channelId),
    );
    if (!result.ok) log.info("role menu not published", { guild: guildId, error: result.error });
    return result;
  },
  async removeRoleMenu(guildId, channelId, messageId) {
    // Only a channel of that server: the ids come from the site, the check from Discord.
    if (!(await ownsChannel(guildId, channelId))) return { ok: false };
    return { ok: await removeRoleMenuMessage(messages, channelId, messageId) };
  },
  async postPanel(guildId, kind, channelId, categories) {
    channelCache.delete(guildId);
    if (!(await ownsChannel(guildId, channelId))) return { ok: false, error: "channel_not_available" };
    const view = makeView(config.SITE_URL, kind === "tickets" ? "ticket-panel" : "onboarding");
    const body = kind === "tickets" ? ticketPanelMessage(view, categories) : onboardingMessage(view, guildId);
    try {
      await poster.post(channelId, body);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: classifyError(error) === "forbidden" ? "missing_permissions" : errorLabel(error) };
    }
  },
  async testPost(guildId, channelId, greeting) {
    channelCache.delete(guildId);
    if (!(await ownsChannel(guildId, channelId))) return { ok: false, error: "channel_not_available" };
    const view = makeView(config.SITE_URL, "test-post");
    // A greeting test shows the real message, with the dashboard user as
    // the member, but pings nobody: it is the owner trying, not a newcomer.
    const message = greeting
      ? greetingMessage(
          view,
          greeting.kind,
          {
            member: {
              id: greeting.member.id,
              username: greeting.member.username,
              avatarUrl: greeting.member.avatar
                ? rest.cdn.avatar(greeting.member.id, greeting.member.avatar, { size: 128 })
                : rest.cdn.defaultAvatar(Number((BigInt(greeting.member.id) >> 22n) % 6n)),
            },
            guildName: greeting.guildName,
            memberCount: greeting.memberCount,
            custom: greeting.message,
          },
          { ping: false, title: view.t(greeting.kind === "welcome" ? "ui.greetings.testWelcome" : "ui.greetings.testGoodbye") },
        )
      : testMessage(view);
    try {
      await poster.post(channelId, message);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: classifyError(error) === "forbidden" ? "missing_permissions" : errorLabel(error) };
    }
  },
  async stats() {
    return statsAnswer({
      ...(await fleet.stats()),
      startedAt,
      now: Date.now(),
      managerRssBytes: process.memoryUsage().rss,
      version: BOT_VERSION,
      node: process.version,
    });
  },
};

const server = createInternalServer({ secret: config.BOT_API_SECRET, api });
server.on("error", (error) => log.error("internal server error", { error }));
server.listen(config.BOT_HTTP_PORT, config.BOT_HTTP_HOST, () =>
  log.info("internal server listening", { host: config.BOT_HTTP_HOST, port: config.BOT_HTTP_PORT }),
);

let fullSyncTimer: NodeJS.Timeout | null = null;
let stopping = false;

async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  log.info("stopping", { signal });
  delivery?.stop();
  daily?.stop();
  communityEvents?.stop();
  listing.stop();
  tierVoteChallenge?.stop();
  weeklyRecap?.stop();
  levels?.stop();
  if (fullSyncTimer) clearInterval(fullSyncTimer);
  server.close();
  // Each shard flushes its command logs on SIGTERM before leaving.
  for (const shard of manager.shards.values()) {
    shard.removeAllListeners("death");
    shard.kill();
  }
  setTimeout(() => process.exit(0), 3000).unref();
}
process.once("SIGTERM", () => void shutdown("SIGTERM"));
process.once("SIGINT", () => void shutdown("SIGINT"));

try {
  await manager.spawn({ timeout: 120_000 });
} catch (error) {
  log.error("shards failed to start", { error });
  process.exit(1);
}
ready = true;
log.info("all shards ready", { shards: manager.shards.size });

await fullSync();
fullSyncTimer = setInterval(() => void fullSync(), FULL_SYNC_INTERVAL_MS);
fullSyncTimer.unref();
delivery?.start();
daily?.start();
communityEvents?.start();
listing.start();
tierVoteChallenge?.start();
weeklyRecap?.start();
levels?.start();
// Once per start: discordbotlist.com lists the commands from what it was
// last sent, so a deploy that changed them shows there too.
if (config.DBL_TOKEN) void postCommandsToDbl(clientId, config.DBL_TOKEN, COMMANDS.map((c) => c.data()));
