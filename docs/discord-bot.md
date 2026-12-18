# MLBBDex Discord bot — design

A free, public, multi-server Discord bot named **MLBBDex**, companion of
mlbbdex.com, with a server owner panel and a super admin panel on the site.
Everything is free: no plans, no paywall, no payment code.

## Goals

- Bring the site to where MLBB players already are: their Discord servers.
- Reuse what works on the site (daily MLBBdle and quiz, nickname generator,
  hero sheets, tier lists, patch notes) instead of inventing new content.
- Be listed and found: top.gg, discordbotlist.com, discord.bots.gg, and an
  indexable `/bot` page on the site.
- Secure by default: least privilege, no stored Discord user tokens, signed
  internal calls, secrets only in environment variables.

## Architecture

```
            Discord gateway
                  │
        ┌─────────▼─────────┐   HMAC-signed HTTP    ┌──────────────────────┐
        │  bot/ (discord.js)│ ────────────────────▶ │ Next.js site          │
        │  no DB access     │   /api/bot/*          │  /api/bot/* (internal)│
        │  :3100 internal   │ ◀──────────────────── │  /bot pages, panels   │
        └───────────────────┘   HMAC-signed HTTP    │  Prisma ──▶ Postgres  │
                                (guild checks,      └──────────────────────┘
                                 broadcasts)
```

- **`bot/`**: its own package (TypeScript, ESM, discord.js 14, Node 22), its
  own Dockerfile, no database driver. It reads game data from the site's
  public API (`/api/v1/*`, cached in memory) and everything stateful through
  the internal API. Runs under discord.js `ShardingManager` (`totalShards:
  "auto"`) from day one, so growth past 2,500 servers needs no rewrite.
- **Site**: owns Postgres through Prisma (only the site container has
  `DATABASE_URL`). Adds the internal API, the `/bot` landing, the dashboard,
  the super admin panel, privacy and terms pages.
- **Postgres 17** in `docker-compose.yml`, on an internal network, no
  published port, named volume, healthcheck. `prisma migrate deploy` runs at
  site start (or a one-shot `migrate` service) — never `db push` in
  production.

## Security

- **Bot ↔ site**: every internal request carries
  `X-MLBBDex-Timestamp` (unix seconds) and
  `X-MLBBDex-Signature` = hex HMAC-SHA256(`BOT_API_SECRET`,
  `${timestamp}.${method}.${path}.${body}`). The receiver rejects a timestamp
  more than 300 s away and compares in constant time. Same scheme both ways.
  `BOT_API_SECRET` is ≥ 32 random bytes (`openssl rand -hex 32`); a shorter
  one is refused by the verifier itself, not only by the configuration.
- Replay: the site remembers every signature it accepted for 600 s and
  refuses it a second time (the bot re-signs and retries once on a 401);
  the bot does the same for the site's POSTs.
- Order on the site's `/api/bot/*`: 404 without the bot's configuration,
  rate limit, body cap (declared length, then the stream itself, before
  anything is parsed: 256 KB, 2 MB for the guild sync), signature, then
  JSON and zod. Every signature failure answers the same
  `401 {"error":"unauthorized"}`; the reason only goes to the log. Every
  answer is `Cache-Control: no-store`.
- Rate limits key on the client address the reverse proxy saw: the
  `X-Forwarded-For` entry `TRUSTED_PROXY_HOPS` places from the right
  (default 1), validated as an IP; the client-supplied entries to its left
  are ignored, and so is `X-Real-IP`. Requests without a trustworthy
  address (the bot's direct calls) share one window.
- The bot's HTTP server binds to the internal docker network only, caps
  bodies at 64 KB, and rate limits.
- **Dashboard login**: Discord OAuth2 authorization code flow with PKCE and a
  `state` cookie (sealed, 10 minutes, scoped to `/api/discord/callback`,
  cleared by the callback whatever the outcome), scope `identify` only. The
  redirect URI comes from `NEXT_PUBLIC_SITE_URL`, never from the request;
  the login lands on `/<locale>/bot/dashboard` or `/<locale>/bot/admin`,
  nothing else. The Discord access token is used
  once to read the user id, then dropped: nothing Discord-issued is stored.
  Session = encrypted, httpOnly, Secure, SameSite=Lax cookie
  (`BOT_SESSION_SECRET`, 7 days), holding the Discord user id, name, avatar.
- **Who may configure a server**: asked live to the bot on every read and
  write (`GET /internal/guilds/manageable?user=<id>`,
  `GET /internal/guilds/<guild>/manageable?user=<id>`): the member must have
  `ManageGuild` in that server and the bot must be in it. Listing a user's
  servers costs the bot one Discord member lookup per server it is in, so
  the dashboard pages that ask the bot are capped at 20 views a minute per
  account and 60 per address (past that, "the bot is unreachable").
- **Super admins**: Discord user ids in `BOT_SUPER_ADMIN_IDS`
  (comma-separated), checked server-side on every admin route.
- Mutating routes check `Origin` against `NEXT_PUBLIC_SITE_URL` (and
  `Sec-Fetch-Site: same-origin` when the browser sends it), cap bodies at
  16 KB while reading them, validate them with zod, and are rate limited
  (`limitByMinute`). A server's write takes its id from the path only,
  asks the bot for ManageGuild on that request, and checks every channel
  and role id against what the bot reports for that server.
- Bot invite permissions, least privilege: View Channels, Send Messages,
  Send Messages in Threads, Embed Links, Attach Files, Read Message History,
  Use External Emojis, Add Reactions. Scopes `bot applications.commands`.
  No Administrator. **Not Manage Roles either**: the auto-roles and the
  role menus need it, and a server's admin who turns them on grants it
  (and drags the bot's role above the roles to give); the dashboard says
  so when it is missing.
- Intents: `Guilds` and `GuildVoiceStates` (not privileged, for the
  temporary voice channels), plus one privileged intent, `GuildMembers`, for a
  single purpose: the `guildMemberAdd` / `guildMemberRemove` events behind
  the welcome and goodbye messages and the auto-roles (plus
  `guildMemberUpdate`, for a member passing membership screening). The
  bot never lists or fetches members
  with it and stores nothing about them; the member cache stays empty.
  No message events, never presences. The application's **Message
  Content** switch is on (since 2026-12-18) for two REST reads only: a
  ticket's messages when it closes (the transcript) and the weekly
  challenge thread (its image posts); see those sections. It needs **Server Members
  Intent** switched on in the developer portal (Bot > Privileged Gateway
  Intents; Discord's review once the bot is past 100 servers). Each shard
  reads the application's flags before connecting: without the switch it
  connects with `Guilds` alone and logs a warning, and only those two
  messages and the auto-roles are off. A 4014 close (intent refused anyway) makes the shard
  log the same warning and exit; its respawn connects without it.
- No personal data beyond Discord ids/names needed for features; documented
  on `/bot/privacy`; `/bot` data deleted when the bot leaves a server
  (after 30 days, so a re-invite keeps its settings).

## Data model (Prisma)

- `Guild`: id (Discord snowflake, PK), name, icon, memberCount,
  joinedAt, leftAt (nullable), updatedAt. No language: the bot speaks
  English only.
- `GuildSettings` (1:1 Guild): for each announcement type —
  `patches`, `skins`, `events`, `advanceServer`, `esports` — a channel id
  (nullable = off) and an optional role id to mention; `dailyMlbbdleChannelId`,
  `dailyQuizChannelId`, `dailyPickBanChannelId`, `dailyDraftSpyChannelId`,
  `dailyExactGoldChannelId` (games played on the site, announced with a link
  and their rules), `dailyHourUtc` (0–23, default 12); for the
  welcome and goodbye messages, `welcomeChannelId` / `goodbyeChannelId`
  (nullable = off, the default), `welcomeMessage` / `goodbyeMessage`
  (nullable = the default text, at most 500 characters) and
  `welcomeFailing` / `goodbyeFailing`; for the auto-roles, `autoRoleIds`
  (people) and `botAutoRoleIds` (bots), each 0 to 3 role ids (empty = off,
  the default), one `autoRoleFailing` with its `autoRoleFailReason`
  (`bot` or `granter`), and `autoRolesConfiguredBy`, the Discord id of the
  manager who chose them.
  For the bot's own updates: `botUpdatesOff` (default false) and
  `botUpdatesChannelId` (null = the server's default channel).
- `RoleMenu`: id, guildId (cascade with the guild), channelId, title
  (≤ 100), description (≤ 1000, null = the bot's default sentence),
  mode (`single` or `multiple`), options (JSON, 1 to 25
  `{roleId, label ≤ 80, emoji}`, `emoji` a unicode emoji or the server's
  `<:name:id>`, or null), configuredBy (the manager who chose the roles),
  messageId / messageChannelId (the message posted, null until published),
  publishedAt, createdAt, updatedAt (the publish sets it to publishedAt:
  later means "changes not published"). At most 10 per server.
- `TempVoiceHub`: id, guildId (cascade), channelId (a voice channel of the
  server; unique per server), userLimit (0 to 99, 0 = none), nameTemplate
  (≤ 80, `{user}` for the member's display name, null = the bot's default
  name, in English). At most 5 per server.
- `TempVoiceChannel`: channelId (PK), guildId (cascade), hubChannelId,
  ownerId, createdAt: a voice channel the bot created from a hub, kept
  until it is deleted, so that a restart finds it again.
- `Announcement`: id, type, key (e.g. patch version, skin id), payload
  (JSON), createdAt. Unique (type, key).
- `Delivery`: announcementId + guildId (composite PK), status, messageId,
  error, sentAt — so a restart never posts twice.
- `CommandLog`: id, command, guildId (nullable), locale, durationMs, ok,
  createdAt. No user id (counts only). Indexed on createdAt (every admin
  figure reads a time window, aggregated by Postgres).
- `DailyResult`: guildId, day, game (`mlbbdle-classic`, `mlbbdle-skill`,
  `quiz`), discordUserId, discordUserName, guesses/points, createdAt. Unique
  (guildId, day, game, discordUserId). For the server leaderboards.
- `CommunityLevel` (guildId + discordUserId), `LfgCredit`, `StreakReminder`:
  activity levels and streak reminders, see `src/lib/community-levels/`
  (XP rules and curve in `logic.ts`). Off per server until `/levels setup`
  (or the dashboard) turns them on (`GuildSettings.levelsOn`,
  `levelUpChannelId`, `streakRemindersOn`, `levelRoles`).
- `ProfileCard`: discordKey (PK, a hash of the Discord id), accountId
  (unique, the community's hash of the in-game id and server), public,
  showId, snapshot (JSON), snapshotAt, linkedAt. The `/profile` card, see
  [Profile card](#profile-card).

## Internal API (site, `/api/bot/*`, HMAC-signed)

- `POST /api/bot/guilds/sync` — `{ full: boolean, guilds: [{id,name,icon,memberCount}] }`.
  Full sync on bot ready marks absent guilds as left.
- `POST /api/bot/guilds/:id/join`, `POST /api/bot/guilds/:id/leave`.
- `GET  /api/bot/guilds/:id/settings` → settings (defaults if none),
  `welcome` and `goodbye` included as `{channelId, message, failing}`,
  `autoRoles` as `{roleIds, botRoleIds, failing, failReason, configuredBy}`.
- `POST /api/bot/guilds/:id/greeting-failure` — `{kind: "welcome"|"goodbye"}`:
  the bot could not post that message (channel gone, permission lost); it
  is marked failing, and the bot skips it until the settings are saved.
- `POST /api/bot/guilds/:id/auto-role-failure` — `{reason: "bot"|"granter"}`:
  the bot could not give the auto-roles (`bot`: Manage Roles lost, a role
  gone, moved above it or given a dangerous permission; `granter`: the
  manager who chose them left or can no longer give them); same rule,
  until the settings are saved.
- `GET  /api/bot/guilds/:id/role-menus` → `{menus: [{id, channelId, title,
  description, mode, options, configuredBy, messageId, messageChannelId}]}`
  (none for a server unknown or left).
- The settings also carry `tempVoice: {hubs: [{channelId, userLimit, nameTemplate}]}`.
- `POST /api/bot/guilds/:id/temp-voice` — `{channelId, hubChannelId, ownerId}`:
  a temporary voice channel the bot just created (idempotent; 404 for a
  server unknown or left, at most 200 per server).
- `GET  /api/bot/temp-voice[?after=<channel id>]` → `{channels: [{guildId,
  channelId, hubChannelId, ownerId}], next}`, a thousand per page: every
  registered channel, read by each shard after a restart.
- `POST /api/bot/temp-voice/forget` — `{channelIds: [...]}` (1 to 500):
  channels deleted or found gone.
- `GET|POST /api/bot/guilds/:id/community` — a server's
  community settings `{lfgChannelId, lfgVoiceCategoryId,
  onboardingChannelId, onboardingDm, onboardingRoles: {key: roleId},
  predictionsChannelId, weeklyChampionsChannelId, tierVoteChannelId,
  weeklyChallengeChannelId}` (an event channel null: that event is off);
  POST changes only the fields sent (the bot's `/community` command and
  the onboarding's role ids). 404 for a server unknown (or left, on POST).
- `GET  /api/bot/guilds/:id/lfg` → `{posts: [...]}`, the open `/lfg` posts;
  `POST` `{post}` saves one as it now stands, `{closed: messageId}`
  forgets it. At most 200 open per server; a message id stays with its server.
- `GET /api/bot/community/active` → `{lfg, tickets}`: the servers with open
  `/lfg` posts or tickets, restored by their shard after a restart.
- `GET /api/bot/community/channels?feature=<column>` → `{guilds: [{guildId,
  channelId}]}`: the servers that set that event channel.
- `GET|POST /api/bot/guilds/:id/support` — a server's support
  settings `{ticketCategoryId, ticketStaffRoleId, ticketLogChannelId,
  ticketDmTranscript, patchThreadChannelId, patchThreadsOff,
  patchThreadVersion}`; POST changes only the fields sent (`/staff`, and
  the patch threads' version). 404 for a server unknown (or left, on POST).
- `GET  /api/bot/guilds/:id/tickets` → `{tickets: [...]}`, every ticket not
  deleted; `POST {ticket}` saves one as it now stands, keyed by its channel.
  409 for a second ticket of the same member and category, a channel id of
  another server's ticket, or past 200 tickets.
- `GET  /api/bot/announcements/pending` → announcements with the guilds and
  channels still to deliver (the site creates announcements from its own
  data: new patch in `patches.json`, new skins in `skins.json`, events,
  advance server, esports results — detected at site start and after each
  data deploy, idempotent by (type, key)). During an international
  tournament (M-series, MSC), the site's live esports refresh
  (`src/lib/esports-live/`) adds `esports` announcements of `kind`
  `reminder` (a session of matches, about an hour ahead, `expiresAt` its
  first start: never delivered late) and `results` (the series finished
  since its last read), what was announced kept in `EsportsLive.announced`.
  A `botUpdates` announcement (what's new in the bot, written in
  `src/lib/bot/updates.ts`) targets every server that did not turn it off:
  `channelId` is null unless the owner picked one, and the bot posts in the
  server's default channel (Discord's system channel), else in
  `fallbackChannelId`, a channel the owner already chose for another post,
  else a chat channel it may post in, picked by its name
  (`bot/src/discord/fallback-channel.ts`: a general or bot channel first;
  never rules, news, welcome, logs, staff, announcement or NSFW channels),
  else nowhere. No mention, once per version. To announce an update: bump
  `version` in `bot/package.json` and add its notes in the same change.
- `POST /api/bot/deliveries` — `[{announcementId, guildId, status, messageId?, error?}]`
  (up to 500; `announcementId` as a number or a numeric string), written
  as one bulk upsert.
- `POST /api/bot/commands/log` — batch of `{command, guildId, locale, durationMs, ok}`
  (the bot buffers and flushes every 30 s).
- `GET  /api/bot/daily?day=YYYY-MM-DD` → today's MLBBdle secrets (classic,
  skill) and quiz rounds, computed with `src/lib/mlbbdle.ts` / `quiz.ts`
  exactly like the site, so Discord and site share the same daily puzzle.
- `GET  /api/bot/daily/guilds?hour=0..23[&after=<guild id>]` →
  `{ hour, guilds: [{guildId, dailyMlbbdleChannelId, dailyQuizChannelId, …one per game}], next }`:
  the servers whose daily post goes out at that hour, a thousand per page
  (`next` = the `after` of the following page, null on the last). The
  bot's hourly round reads this, never every server's settings.
- `POST /api/bot/daily/results`, `GET /api/bot/daily/leaderboard?guild=&game=&period=day|week|all`
  (summed per player by the database; "all" reads the last 366 days).
- `GET  /api/bot/levels?user=` (level, XP, streak) or `?guild=&user=[&home=1]`
  (a server's leaderboard); `POST /api/bot/levels` `sync` / `done` /
  `release` (level-ups, each claimed). `GET|POST /api/bot/guilds/:id/levels`
  (the server's levels settings and roles). `GET /api/bot/streaks` (today's
  reminders), `POST` `claim` (once per member and day) / `set` (opt in or out).
- `GET  /api/bot/profile?user=&viewer=&locale=` → the `/profile` card of
  `user` asked by `viewer`, as `image/png`, or `{reason}` in JSON when
  there is none to show (`notLinked`, `stale`, `unavailable`,
  `rateLimited`); see [Profile card](#profile-card).

## Bot internal API (`bot/`, HMAC-signed, port 3100, internal network)

- `GET  /health`
- `GET  /internal/guilds/manageable?user=<id>` → guilds where the user has
  ManageGuild and the bot is present (id, name, icon).
- `GET  /internal/guilds/:id/manageable?user=<id>` → `{ manageable: boolean }`.
- `GET  /internal/guilds/:id/channels` → text/announcement channels the bot
  can post in, and roles (for the dashboard pickers): every role but
  @everyone, each with `assignable` and `refusal` (`managed`, `above_bot`,
  `dangerous`, or null), and `manageRoles` (does the bot hold it). Managed
  roles are never offered as a mention.
  Also the voice channels (`voiceChannels: [{id, name, category}]`) and
  `manageChannels` / `moveMembers`, for the temporary voice section.
- `GET  /internal/guilds/:id/can-assign?user=<id>` → `{member, roles:
  [{id, refusal}]}`: which roles that user may have the bot give, the
  member fetched live (`refusal`: `not_member`, `no_manage_roles`,
  `above_user`, or null).
- `GET  /internal/guilds/:id/emojis` → `{emojis: [{id, name, animated}]}`:
  the server's custom emojis (one REST call from the manager, cached a
  minute; the shards' emoji cache is off), for the role menu pickers and
  the save's checks.
- `POST /internal/guilds/:id/refresh` (body: a nonce): the dashboard saved
  this server; the manager drops its channel and emoji caches and the
  shard holding the server forgets its settings, role menus and the
  managers it looked up, so a save applies at once instead of within the
  2-minute cache.
- `POST /internal/guilds/:id/role-menus/publish` `{menu}` →
  `{ok, messageId, channelId}` or `{ok: false, error}` (`channel_not_available`,
  `missing_permissions`, `invalid_menu`): posts the menu's message, or
  edits the one already posted (posted again if it was deleted; a new one
  when the channel changed, the old one deleted). The channels, old and
  new, must be ones the bot reports for that server.
- `POST /internal/guilds/:id/role-menus/remove` `{channelId, messageId}`:
  deletes a deleted menu's message, in a channel of that server only.
- `POST /internal/announcements/flush` → deliver pending now (called by the
  site after it creates announcements).
- `POST /internal/test-post` `{guildId, channelId}` → posts a test
  embed (the dashboard "send a test" button). With `kind: "welcome"|"goodbye"`,
  `message` (the text being edited, or null), `member` `{id, username, avatar}`
  (the dashboard user), `guildName` and `memberCount` (from the site's
  database), it posts that message instead, pinging nobody.
- `POST /internal/linked-roles` `{user, want, roles, join?}` → `{member, roles,
  added, removed, joined?, guild?}`: linked roles in the official server
  (`SUPPORT_GUILD_ID`, 404 without one); with `join` (the member's
  `guilds.join` access token), someone outside is added first; see "Linked roles".
- `GET  /internal/stats` → shards, ping, guild count, uptime, memory.

## Commands

The bot speaks English only. Every command, option and choice has an
English name and description and no localizations; every reply, embed,
button, menu, modal and automatic post is in English too. All the texts
live in one file, `bot/src/i18n/en.json`, read with `t("ui.…")`. There is
no per-server or per-member language. Every reply embed links back to the
matching mlbbdex.com page (under `/en`, with a
`?utm_source=discord&utm_medium=bot` tag so Matomo counts it as a campaign).

At startup, the shard's one-shot site reads (open `/lfg` posts, tickets,
the temporary voice channel sweep, the partial guild sync) run in the
background and are tried again with backoff (5 s, 10 s, 20 s, then every
30 s, for up to 10 minutes) when the site is unavailable, as it is for a
moment during a deploy (`bot/src/managers/startup-retry.ts`).

- `/hero <name>` — role, lanes, tier, win/pick/ban, best build, emblem,
  spells, combos; buttons: Build · Counters · Skins · Open on MLBBDex.
- `/build <hero>` — top measured build(s) with items and emblem.
- `/counter <hero>` — heroes that beat it and that it beats, measured.
- `/tierlist [rank] [lane|role]` — top tiers.
- `/compare <hero> <hero>` — head-to-head.
- `/item <name>`, `/emblem <name>`, `/spell <name>`.
- `/patch [version]` — latest (or given) patch summary: buffs/nerfs.
- `/skins [hero]` — newest skins, or a hero's skins.
- `/events` — current and upcoming events.
- `/nickname <text> [style]` — styled nickname, with a select menu of styles
  (the site's most used tool).
- `/mlbbdle [mode]` — play today's daily hero in Discord: autocomplete
  guesses, ephemeral feedback grid, public "solved in N" message, server
  leaderboard.
- `/quiz` — today's quiz, buttons for answers, server leaderboard.
- `/leaderboard [game] [period]` — server rankings.
- `/servertime` — game server time and daily reset countdown.
- `/profile [user]` — a player's Mobile Legends card as an image (see
  [Profile card](#profile-card)); every refusal is ephemeral.
- `/setup` — link to this server's dashboard page (ManageGuild only).
- `/help` — an overview, then one page per family (Heroes & builds, Meta,
  Patch & news, Games, Tools, Server setup) switched with a select menu,
  each command with an example; links: add to server, support
  server, website, vote on top.gg.
- `/invite`, `/about` (version, servers, online since; links: invite, site,
  support server, vote, privacy).

Autocomplete everywhere a hero/item/emblem/spell is asked, English names.
All replies within 3 s (defer when calling the site; the main lists are
warmed at start and every 10 minutes). Errors are a friendly embed, never a
stack trace: a name that matches nothing gets "did you mean …?" with the
closest names (the autocomplete matcher, then a few typos away), a site
that does not answer gets a retry hint.

Style: one colour per family (heroes gold, meta red, news green, games
blue, tools violet, setup blurple; a hero sheet takes its tier's colour),
the footer "mlbbdex.com · Data: …" with the site's icon. The hero sheet
has the square icon as thumbnail and the original skin's artwork as image.
Under `/hero`, `/build`, `/counter`, `/tierlist` and `/patch`: one row of
link buttons, "Open on MLBBDex" and, outside the community server
(`SUPPORT_GUILD_ID`), "Add to your server". No DM, no extra message.

## Profile card

`/profile [user]` posts a PNG card of a player: in-game avatar, name,
country flag and name, level, in-game id and server (optional), a win-rate
gauge, matches and wins of the latest season, the current rank with its
emblem and stars (and the highest rank when above), the region (SEA, EU…,
from the account's country), the season, and the three most played heroes
of the season on strips of their artwork, with matches, win rate and a bar.
Night blue and gold, the "ML MLBBDex" mark, "mlbbdex.com" and the date of
the figures in the footer. Sample: [`docs/discord-profile-card.png`](discord-profile-card.png).

**Where the figures come from.** The player statistics service
(`arena.rone.dev/api/user/*`, relaying Moonton's battle report) only
answers with the player's own token, obtained by the in-game code login
(`src/lib/mlbb-auth.ts`); it has no public lookup by id. The site never
stores that token (it lives in the `mlbb_jeu` cookie). So the card is a
**snapshot**: when the player links or refreshes it from their account page,
the site reads `/info` (name, avatar, level, rank, highest rank, country),
`/season`, the latest season's `/heroes/frequent` (summed into matches and
wins) and `/stats` (all seasons, used when the season's heroes are down),
then stores `src/lib/discord-profile/snapshot.ts`'s shape and drops the
token. Figures older than 30 days are not shown (to anyone) and the row is
deleted by the site's six-hourly chores.

**Linking (proof of ownership).** On `/account` (signed in with the game
account, which proves it), the "Discord profile card" section offers to
sign in with Discord (`/api/discord/login?next=account`, which proves the
Discord account) and then "Link and create my card" (`POST
/api/discord-profile {action: "link"}`, same origin, both logins on the
request). Linking replaces any earlier link of either account: one card per
Discord account and per game account. The game login alone is enough to
refresh the figures, change the options or unlink (`PATCH`, `DELETE`): the
owner of the game account can always take the card down.

**Who sees what** (`cardAccess` in `src/lib/discord-profile/access.ts`):
- `/profile`: your own card once linked. Typing it is choosing to post it:
  the card goes to the channel.
- `/profile user:@someone`: only if they ticked "Others can post my card"
  on the site. **Off by default**: linking is for yourself; showing your
  rank and heroes to anyone who types your name is a separate choice.
  "Not linked", "private" and "figures too old" give the same answer, so
  the bot never reveals who linked an account.
- "Show my game ID and server on the card": on by default, can be turned off.

**Drawing.** `src/lib/discord-profile/card.tsx`, with `next/og` (satori and
resvg), Rajdhani (SIL OFL, `public/fonts`), the emblems of
`public/visuels/rangs` and the hero artworks of `public/visuels/heros`
converted by sharp. The avatar (Moonton's CDN only) and the flag (Twemoji)
are fetched with a short timeout; without them the card shows initials and
the country code. Labels come from the site's catalogue, in English. A drawn card stays ten minutes in memory (keyed by the figures'
date, the options and the language, forty at most), two draws run at a
time, one draw is given up after 20 s. Per member typing the command: four
a minute.

**Bot side.** `bot/src/commands/profile.ts`: deferred like every command;
the card is sent as an attachment with a link to the account page; every
"no" (not linked, figures too old, not public, rate limited, site down)
replaces the deferred reply with an ephemeral follow-up and, where there is
one, a button to fix it on the site.

## Linked roles

Discord's **Linked Roles**, for the **official MLBBDex server only**
(`SUPPORT_GUILD_ID`). A member opens a role in that server's menu → Linked
Roles, goes through the site, and their values show on their profile under
Connections ("MLBBDex", with the in-game name only when their card is
public). Nothing is advertised to other servers (no bot page section, no
`/setup` or `/help` text).

**Other servers.** Discord offers the app in every server's Linked Roles
menu and cannot be told otherwise, so the site enforces it: before pushing
anything, it asks the bot (`POST /internal/linked-roles`, the bot token,
`GET /guilds/{SUPPORT_GUILD_ID}/members/{user}`). Not a member: nothing is
pushed, the connection is removed (`DELETE /users/@me/applications/{id}/role-connection`),
and the flow lands on `/account?linkedRole=outside` with the server's
invite. The same check runs on every later push, so leaving the server
clears the connection at the next refresh of the card.

**The bot's own roles.** Discord's public API has no endpoint to set a
role's Linked Roles requirements (the "Links" tab; roles only expose a
read-only `guild_connections` tag), so the bot does not rely on an admin
setting them up: in the official server it keeps a fixed set of roles
(`bot/src/managers/linked-roles.ts`: Epic, Legend, Mythic, Mythical Honor,
Mythical Glory, Mythical Immortal, Gold Lane, EXP Lane, Mid Lane, Jungler,
Roamer; no permissions, not hoisted, not mentionable). It creates any that
is missing, recreates one that was deleted, and the site remembers their
ids (`LinkedRoleSlot`) so a role an admin renamed is kept, not duplicated.
On every push the site sends the roles the member qualifies for
(`plannedRoleKeys`: their current rank from Epic up, and their main lane)
and the bot gives those and takes the other managed ones, leaving every
other role alone. Requests run one at a time in the bot. Missing Manage
Roles or a role above the bot's own: a warning, that change skipped.

**Fields** (`src/lib/linked-roles/schema.json`, at most five, integers),
for admins who also want requirement-based roles:

| Key | Condition | Value |
| --- | --- | --- |
| `rank_tier` | at least | current rank: 1 Warrior, 2 Elite, 3 Master, 4 Grandmaster, 5 Epic, 6 Legend, 7 Mythic, 8 Mythical Honor (25 points), 9 Mythical Glory (50), 10 Mythical Immortal (100) |
| `mythic_points` | at least | stars since entering Mythic, 0 below |
| `main_lane` | equal | lane of the season's most played heroes (first lane of each hero's sheet, weighted by matches): 1 Gold, 2 EXP, 3 Mid, 4 Jungle, 5 Roam |
| `season_matches` | at least | matches of the latest season |
| `win_rate` | at least | win rate of the latest season, whole percent |

All from the `/profile` card's snapshot (`roleMetadata` in
`src/lib/linked-roles/metadata.ts`). A value the snapshot does not hold (no
rank, all-seasons figures only, no hero the site knows) is left out, which
Discord counts as unmet. No card, or figures older than 30 days: no values,
no role. Discord has no string field, so the lane is one integer compared
with "equal" rather than five booleans. The MLBBdle streak was left out:
five fields is Discord's limit, and the streak lives in the browser-synced
progress (`PlayerSync`), not with the card.

**Registering the fields**: once, and after any change to `schema.json`,
with the bot token (`DISCORD_TOKEN`, `DISCORD_CLIENT_ID`; never printed):
`npm run discord:role-metadata` (`-- --check` lists what Discord has,
`-- --dry-run` prints the body). On the server, from the repository folder,
without Node on the host:
`docker run --rm --env-file .env -v "$PWD:/app:ro" -w /app node:22-alpine node scripts/discord-role-metadata.mjs`.

**Developer Portal**: General Information → Linked Roles Verification URL
`https://mlbbdex.com/api/discord/linked-role`; OAuth2 → Redirects
`https://mlbbdex.com/api/discord/linked-role/callback`. In the official
server, the bot's role must sit above the roles it manages (it creates them
under its own) and hold Manage Roles.

**Flow**: `/api/discord/linked-role` seals a state and PKCE verifier in a
ten-minute cookie scoped to its routes and sends the member to Discord for
`identify role_connections.write`. The callback checks the state, trades the
code, keeps the grant (access and refresh tokens) sealed with
`BOT_SESSION_SECRET` (purpose `roleConnection`) in `RoleConnection`, keyed by
the same hash of the Discord id as `ProfileCard`, with the Discord id itself
(the bot needs it to take the roles away even once the OAuth token is dead),
applies the roles and
pushes the values as above, signs the member in with Discord on the site,
and lands on `/account?linkedRole=ok|link|outside|failed#discord-card`.
Without a card (`link`), the account page is where they link it: the values
follow as soon as they do.

**Join with my roles**: for a signed-in member, a link on the account page,
the home page's member block and the Discord invitation blocks opens
`/api/discord/linked-role/join`: the same exchange, sealed with a `join`
mark, for `identify guilds.join role_connections.write`, ending on the same
callback (no other redirect to register). The bot adds a member who is not
in the official server (`PUT /guilds/{SUPPORT_GUILD_ID}/members/{user}` with
their access token; the token is never logged, the error is not passed on),
then the roles and values follow as above. Values pushed: the member lands
in the server on Discord (`discord.com/channels/{guild}`); no card yet:
`/account?linkedRole=joined`; not added: `joinFailed`, with the invite. The
bot needs Create Invite in the official server to add members. Clicks are
counted as `Discord` / `Roles connect` (name: where the link sits).

**Keeping them current**: every new snapshot (link, refresh on the account
page, `/profile` reading fresh figures) and every change of the "public"
option pushes again, in the background; the access token is renewed with
the refresh token when it expires (one push at a time per member, a refresh
token being single use). Unlinking the card, or moving it to another Discord
account, takes the bot's roles away (by the stored id, whatever the OAuth
token's state), removes the connection when the token still allows it, and
drops the grant. A grant Discord no longer honours (refresh refused, or the
connection push answered 401/403) has its roles taken away the same way.
The row only goes once the bot confirmed: until then it stays, marked
retired (`grant = ''`), and the six-hourly chores try again; they also
handle grants left a week without a card (purged as stale, or never linked).

## Announcements

Rich embeds (image, colour per type), one per type, posted to the configured
channel, with the optional role mention. Delivery is idempotent (`Delivery`),
retried with backoff, and a channel that lost permissions marks the setting
as failing (shown in the dashboard) instead of retrying forever. The daily
MLBBdle/quiz post goes out at `dailyHourUtc` with a "Play" button.

## Welcome and goodbye messages

Posted by the shard that receives the member event (a server's events
always reach the same shard), to the channel the server chose, as a small
gold embed (the newcomer's avatar as thumbnail on a welcome).

- Text: the owner's (up to 500 characters) or the default one in the
  English one (`ui.greetings` in `bot/src/i18n/en.json`). Placeholders:
  `{user}` (a mention on a welcome, the plain name on a goodbye: someone
  who left is never pinged), `{username}`, `{server}`, `{count}` (member
  count, formatted in English).
- Safety: in the owner's text @everyone and @here are broken and role and
  user mentions removed; the names filled in are escaped; the welcome
  carries the newcomer's mention in `content` with `allowed_mentions` set
  to that user alone, a goodbye allows nothing. Bots joining are not
  greeted.
- Raids: the first member of a burst is greeted at once, the next ones
  within 10 s are held; at the end of the window, 5 or fewer get one
  message each, more get a single summary ("Welcome to the N new
  members!"), and while it goes on, one summary per 10 s window at most.
  Goodbyes follow the same rule. Only the first few held members are kept
  in memory, for those seconds.
- Delivery: settings through `GET /api/bot/guilds/:id/settings` and its
  2-minute cache. A channel that is unset is skipped silently; one that is
  gone or no longer lets the bot post is skipped, logged at warn and
  reported to `POST /api/bot/guilds/:id/greeting-failure`.

## Auto-roles

Given by the shard that receives the member event, in one
`member.roles.add([...], "MLBBDex auto-role")` call: `autoRoleIds` to a
person who joins, `botAutoRoleIds` to a bot that is added (never the other
list). Off until a role is chosen.

- Never escalate: before every assignment the bot checks, against its
  cache, that it holds Manage Roles and that each role is below its highest
  role, not managed (integration, bot, booster), not @everyone, and has
  none of Administrator, Manage Server, Manage Roles, Manage Channels, Ban
  Members, Kick Members, Moderate Members, Manage Webhooks, Mention
  Everyone. The dashboard lists only those as choices (the others shown
  disabled with the reason), and the save asks the bot for the same list on
  that request and refuses any other id: another server's role, a typed
  id, a dangerous one.
- No confused deputy: Manage Server opens the dashboard, it does not let
  anyone hand out roles. Whoever sets the lists must be able to give every
  role themselves (owner, or Manage Roles and the role strictly below
  their highest role), asked live to the bot (`can-assign`) on the save;
  otherwise the save is refused ("auto-roles not grantable") and the
  pickers already show those roles disabled with the reason. The saver
  becomes `autoRolesConfiguredBy`. Lists left unchanged are not checked
  again, so another manager can still save other settings; when they are
  failing, a saver who can give them takes them over and clears the flag,
  one who cannot leaves them failing. Before every assignment the bot
  checks that this manager is still a member who could give them (member
  lookup cached 5 minutes per server and manager); if not, nothing is
  given and the auto-roles are marked failing with the reason `granter`,
  which the dashboard explains.
- Membership screening: Discord refuses a role to a member still
  `pending` (rules not accepted yet). Such a member is remembered in
  memory (server and member id, 24 hours at most, 10,000 per shard) and
  given the roles when Discord reports `pending` false. That arrives as
  `guildMemberUpdate`, or as `guildMemberAvailable` when the member is out
  of the (one-entry) member cache, so the bot cannot compare old and new
  itself; a later update of a member it does not remember gives nothing,
  so a role an admin removed is not given back. A restart forgets those
  members: they get no auto-roles. Bots skip screening and get theirs at
  once.
- Raids: one queue per shard, 2 assignments at a time (@discordjs/rest
  waits out the rate limits), capped at 2,000 members waiting; past that a
  member is skipped and logged. There is nothing to coalesce, unlike the
  greetings: each member needs their own call.
- Failures: a refused check or Discord's Missing Permissions marks the
  auto-roles failing (`POST /api/bot/guilds/:id/auto-role-failure`, warn
  log); the bot skips them until the settings are saved. A member who left
  already, an outage or a 5xx is only logged.

## Role menus

A message the bot posts for a server (an embed with the server's title and
text, a select menu of up to 25 roles with their labels and emojis, and a
"Remove my role(s)" button) where members pick their own roles. Off until
a manager creates one; at most 10 per server. The use it was made for: a
community server's ranks (Warrior to Mythical Immortal, one at a time,
with its `rank_*` emojis).

- Modes: `single` (picking a role gives it and removes the menu's other
  roles the member has: ranks; the new role is given first, so a swap cut
  short leaves two, never none) and `multiple` (each role picked is
  toggled). The button removes every role of the menu the member has.
- Custom ids: `rolemenu:<menu id>` (select) and `rolemenu:<menu id>:clear`
  (button). The pick is acknowledged by re-sending the message's own
  components, which resets the menu on the member's screen (picking the
  same role later still reaches the bot); the answer is ephemeral, in
  English, roles shown as mentions (never pinging).
- Trust nothing in the interaction but which menu and which values: the
  bot reads the server's menus from the site (`GET
  /api/bot/guilds/:id/role-menus`, 2-minute cache per shard, forgotten
  when the dashboard saves or publishes, read again fresh on a miss, at
  most once per server every 10 s),
  for the server the interaction comes from (another server's menu id
  finds nothing), requires the message clicked to be the one recorded for
  the menu (an old copy answers "no longer active"), and refuses any value
  that is not one of its options, or several in single mode.
- Before every change, for every role touched (added or removed), the
  auto-roles' rules: Manage Roles held, role below the bot's highest, not
  managed, not @everyone, none of the dangerous permissions; and the
  manager who configured the menu (`configuredBy`) is still a member who
  could give it (owner, or Manage Roles and the role below their highest),
  that lookup cached 5 minutes per server and manager (shared with the
  auto-roles, dropped on a refresh). A refusal is told to the member
  (role gone, bot not allowed, menu paused) and logged; nothing is marked
  failing: the dashboard computes it live.
- Each role is added and removed with its own call (`PUT`/`DELETE
  .../members/:user/roles/:role`), never a whole role list, so a change
  made meanwhile is not overwritten.
- Abuse: 5 changes per member and server in 30 s, one at a time, counted
  in memory only (10,000 members per shard at most).
- Save (`POST /api/discord/guilds/:id/role-menus`, `PUT` and `DELETE
  .../role-menus/:menu`): the dashboard gate, ManageGuild asked live, the
  menu read under the server of the path, the channel among the bot's,
  every role among those the bot reports assignable (roles left unchanged
  are not checked again), every custom emoji among the server's (asked to
  the bot), and the confused-deputy rule of the auto-roles: a saver who
  can give every role becomes `configuredBy`; one who cannot may still edit
  the text or the channel of a menu whose roles stay the same (the owner
  stays), never change its roles or create one ("role menu not grantable").
- Publish (`POST .../role-menus/:menu/publish`, 6 a minute per user): the
  same checks, then the bot posts or edits; the site records the message
  and asks the bot to forget its copy. A role no longer assignable refuses
  the publish ("role menu roles unavailable").
- Dashboard: one card per menu (channel, mode, roles with their emojis,
  "published", "not published yet" or "changes not published"; warnings
  when a role can no longer be given, or when its manager can no longer
  give its roles, asked live to the bot for up to 3 managers), an editor
  (channel, title, text, mode, roles added from a picker offering only the
  roles the bot and the signed-in manager may give, label, emoji from the
  server's emojis or any unicode one, order) with a preview of the
  message. A role named like one of the server's emojis gets it at once
  ("Mythical Glory" finds `rank_mythical_glory` or `rank_mythic_glory`).

## Temporary voice channels

- "Join to create": a member who joins one of a server's hubs (up to 5
  voice channels, e.g. "Custom games" with a limit of 10 and "Ranked"
  with 5) gets a voice channel of their own, created right below the hub
  in its category, named from the hub's template (`{user}` = their display
  name; default "🎯 {user}'s lobby", clipped to
  100 characters), with the hub's user limit; the bot moves them in and
  deletes the channel once the last member leaves. The hub stays.
- Intent `GuildVoiceStates` (not privileged); the voice state cache is on
  (channel and user ids, nothing stored), and occupants are counted from
  it, not from `channel.members` (the member cache stays nearly empty).
  Only the shard holding a server receives its voice events: each server
  is handled by one process, and the sweep below skips the other shards'
  servers.
- Permissions, granted by the server (the invite asks for neither):
  Manage Channels and Move Members, View Channel and Connect on the hub
  and its category. The new channel copies the category's overwrites (the
  hub's outside one), minus any bit the bot does not hold itself (Discord
  refuses those); the member gets View Channel, Connect, Speak, Manage
  Channels (rename, user limit), Move Members, Mute and Deafen Members in
  it, each only if the bot holds it, and never a bit the server took from
  them: View Channel, Connect and Speak only if they hold them on the hub,
  no moderation bit denied to them or one of their roles (hub or category
  overwrites, @everyone aside), none while timed out, their own overwrite's
  denies copied; the bot gives itself View Channel,
  Connect, Manage Channels and Move Members there so it can always delete
  it. A missing permission creates nothing and is logged once per server
  every 10 minutes.
- Edge cases: a member who already owns a channel is sent back to it; one
  creation per member at a time and one every 10 s at most; 50 temporary
  channels per server at most; a member who left the hub before the move
  (or that Discord reports gone) leaves an empty channel, deleted at once;
  a full category (50 channels) puts the channel outside any category; the
  server's 500-channel cap is logged; a deleted hub creates nothing (the
  dashboard flags it); a channel deleted by someone is forgotten; a
  channel later picked as a hub is never deleted.
- Persistence: every created channel is registered on the site
  (`TempVoiceChannel`). After a restart each shard reads the list and, for
  its own servers, deletes the empty ones, forgets the gone ones and
  watches the others; the settings unreadable, it touches nothing. The
  bot only ever deletes a channel it created (in memory) or that the site
  lists as created by it, and only a voice channel.
- Dashboard: a "Temporary voice channels" section, saved on its own
  (`PUT /api/discord/guilds/:id/temp-voice`, every hub at once; each hub
  must be a voice channel the bot reports for the server, on this
  request), with the voice channels (category › name), the user limit,
  the name template with a live preview, and warnings when the bot lacks
  Manage Channels or Move Members or a hub was deleted.

## Community: /lfg and welcome onboarding

In every server, with the site configured (`BOT_API_SECRET`); unset, all
of it is off. `/lfg`, `/community`, `/staff` and `/predictions` are global
commands like the others. Each setting is also on the dashboard
(`src/components/bot/community-sections.tsx`). Only the Linked Roles and
"join with my roles" stay in the official server (`SUPPORT_GUILD_ID`); at
start the shard holding it removes the guild commands an older bot
registered there.

- `/community` (Manage Server): `lfg [channel] [category]` sets where
  `/lfg` posts go (unset: where the command is used) and the category of
  the groups' voice channels (unset: no voice button); `welcome [channel]
  [dm]` where newcomers are greeted (or by direct message when no channel
  is set and `dm` is on, off by default); `panel` posts the role pickers in
  the current channel for the members already there (also "Post the role
  pickers" on the dashboard, `POST /internal/guilds/:id/panel`); `events
  feature [channel]` where the predictions, weekly champions, tier list
  vote or weekly challenge go (no channel: off); `show`. Stored on
  `GuildSettings` (`lfgChannelId`, `lfgVoiceCategoryId`,
  `onboardingChannelId`, `onboardingDm`, `onboardingRoles`, the four
  `*ChannelId` of the events).
- `/lfg mode slots [lane] [rank] [note]`: a post with the author and the
  free slots (1 to 4 players wanted), "Join" / "Leave" / "Close" (author or
  Manage Messages) and, with a category set, "Voice channel". It closes
  itself when full or after 60 minutes, buttons removed. One open post per
  author, 3 posts per 10 minutes, 8 clicks per 30 s; one change at a time
  per post. The note is one line, 120 characters, mentions and masked
  links removed; every message is sent with mentions off. Each member is
  shown with one role when they have one: their highest rank (a verified
  linked role before a self-declared one), else a lane role. Rules:
  `bot/src/managers/lfg.ts`; posts are saved on the site (`LfgPost`) so a
  restart goes on with the open ones and closes the expired ones.
- The group's voice channel is created in the category (taking its
  permissions), limited to the group's size, and handed to the temporary
  voice channels' manager: deleted once empty, or after 5 minutes if
  nobody joins, and swept after a restart like the others.
- Onboarding: a newcomer gets an embed with three pickers (languages,
  lanes, rank) and a link to the account page's Discord card (the linked
  roles). Picks become exactly the member's roles of that group (the role
  menus' `planRoleChange`, `set` action) after the role menus' checks
  (`checkGuildRoles`). The roles ("English", "Plays Jungle", "Rank: Epic"...,
  named apart from the verified linked roles) are created on first use
  with no permission, or adopted when a role of that exact name exists,
  and kept by id (`onboardingRoles`): a rename never duplicates them.
  The pickers sent by DM work only when that server is on the shard that
  receives the click (always so with one shard).
- Permissions there: Manage Roles with the bot's role above the onboarding
  roles, Manage Channels (and View Channel, Connect) on the voice category,
  View Channel, Send Messages and Embed Links in the LFG and welcome
  channels. A missing one is logged and that action skipped.

## Community: support tickets and patch threads

Same gate as `/lfg` (`BOT_API_SECRET`), in every server
(`bot/src/discord/support.ts`), also set on the dashboard.

- `/staff` (Manage Server): `tickets role category [log] [dm]` sets the
  staff role, the category where ticket channels are created, the channel
  receiving transcripts and whether the member gets theirs by DM (off by
  default); `panel [categories]` posts the ticket panel here (or "Post the
  ticket panel" on the dashboard; a menu of
  categories, on by default, and an "Open a ticket" button for "other");
  `patch [channel] [off]` where patch threads open (unset: on the
  announcement itself); `show`, with what the bot lacks. Stored on
  `GuildSettings` (`ticket*`, `patchThread*`).
- Tickets: a category picked (site bug, bot, account/profile, suggestion,
  other) opens a modal (subject, one line, 100 characters; description,
  1000), then a private text channel under the category: @everyone denied
  View Channel, the member and the staff role allowed, the bot allowed to
  manage it. Its first message pings the staff role (the only
  mention allowed) with the subject and description escaped, and two
  buttons: Close (member or staff) and Take charge (staff = the role or
  Manage Server). Closing locks the member to read-only, posts the
  transcript (`transcript-<channel>.txt`, messages oldest first,
  attachments as links, 1000 messages at most) to the log channel and by
  DM when on, and offers Reopen / Delete (staff); the channel is deleted 10
  minutes later unless reopened. One ticket per member and category until
  deleted, 3 openings per 10 minutes, 8 clicks per 30 s, one change at a
  time per ticket. Tickets are saved on the site (`SupportTicket`): after a
  restart, the open ones go on, due deletions happen, channels deleted by
  hand are forgotten. Rules: `bot/src/managers/tickets.ts`.
- Transcripts need the Message Content intent (developer portal, Bot >
  Privileged Gateway Intents): without it Discord returns other members'
  messages empty, and the transcript says so (the subject and description
  are always there, in the bot's own first message).
- Patch threads (off until a server turns them on): when the patch
  announcement is delivered to a server (its announcement settings must
  include patches), the manager
  opens a thread on that message, or in the configured channel with a link
  to it, named "Patch X.Y.Z: buffed or nerfed?",
  and posts a native poll on the patch's buffed heroes (from the site's
  patch data, in the notes' order, 10 at most; none below 2) for 48 hours.
  `patchThreadVersion` is written before the thread is made, so a restart
  or a second delivery never opens another; a failure gives it back.
  `bot/src/managers/patch-thread.ts`.
- Permissions there: on the ticket category, View Channel, Manage Channels
  and Manage Roles (Manage Permissions), plus Send Messages, Embed Links,
  Attach Files, Read Message History; in the log channel, View Channel,
  Send Messages, Embed Links, Attach Files; in the announcement (or patch
  thread) channel, Create Public Threads, Send Messages in Threads, Create
  Polls, Read Message History. A missing one is logged and that action
  skipped.

## Community: predictions and weekly champions

In every server that set the channel (`/community events` or the
dashboard; `predictionsChannelId`, `weeklyChampionsChannelId`, null: off).
One manager loop serves them all: each server's post is claimed on the
site first, so two processes never post twice.

- **Esports predictions** (`src/lib/predictions/`, bot
  `managers/community-events.ts`, `community/predictions.ts`). Every minute the
  bot calls `POST /api/bot/community/predictions/sync`: the site opens the
  live tracker's matches of an international event (M-series, MSC) whose
  two teams and start are known, within the next 24 h
  (`PredictionMatch`), copies their results, and answers what to post,
  close and settle and which leaderboards are due, per server
  (`PredictionPost`, one per match and server). The bot posts "Who
  wins?" (a button per team, a menu for the exact series score; the length
  of the series is guessed from the finished ones of the same round, else
  Bo3 Swiss / Bo5 bracket / Bo7 grand final) in the server's channel. A
  member's prediction (`Prediction`, one per member and match, from
  whichever server, scored once for everyone) can change until the match
  starts; the site refuses it after. At the start the post loses its
  buttons; with the result it shows the winner, the split per team and how
  many were right. 1 point for the winner, 2 more for the exact score; no
  stake, no currency. `/predictions leaderboard` shows the tournament's
  board among that server's predictors; one is posted after each match day
  (Paris days) in each server, and at the end its first place gets that
  server's "Oracle of <tournament>" role (created or adopted by name, its
  id kept). A post is looked for among the channel's recent
  messages before it is sent; leaderboards are claimed on the site first
  (`CommunityRecord`, `POST /api/bot/community/records`): a restart never
  posts twice.
- **Weekly champions** (`src/lib/bot/weekly.ts`, bot `community/weekly.ts`).
  On Monday from 9:00 (Paris), or on Tuesday if the bot was down,
  last week's daily games played through the bot in that server
  (`DailyResult`, MLBBdle both modes and quiz; the games played on the site
  keep no per-player result on the server) are ranked
  (`GET /api/bot/community/weekly`): MLBBdle 10 points for a first-guess
  find, one less per extra guess, 3 at least; quiz 2 per right answer;
  streaks of consecutive days shown. The podium (ties at the third place
  included, five at most) gets the "Champion of the week" role, taken
  from last week's holders; the role is created (or adopted by name) once
  a server has winners, and kept by id. Posted in the server's channel.
- Roles need Manage Roles and the bot's role above them; any refusal is
  logged and skipped, never fatal.

## Site pages

- `/[locale]/bot` — landing: what it does, live server count, command list
  (indexable HTML, not images), screenshots, "Add to Discord" and "Join the
  server" buttons, FAQ; JSON-LD `SoftwareApplication`; in the sitemap and
  llms.txt; linked from the header/menus and footer.
- `/[locale]/bot/dashboard` — login with Discord, list of the user's
  manageable servers (and "add the bot" for the others), per-server form:
  announcement channels + role per type, daily games channel and
  hour, welcome and goodbye messages (on/off, channel, optional text with
  the placeholders and a live preview), auto-roles (on/off, up to 3 roles
  for members and 3 for bots, a warning when the bot lacks Manage Roles or
  a role is above its own), role menus (see above), "send a test" buttons,
  delivery health.
- `/[locale]/bot/admin` — super admins only (a signed-in user who is not one
  gets a 404). Over 24 h (by hour), 7 or 30 days (by UTC day), each figure
  against the window before of the same length:
  - overview: what needs attention (`src/lib/admin/alerts.ts`: bot down,
    shard not ready, failing settings, failed deliveries, error rate of 5 %
    or more, failed or old backup), the bot's health, the main figures;
  - `/servers`: every server, searched by name or id, filtered (present,
    failing, left), sorted and paged by the database; joins and leaves. `/servers/[id]`: one server's settings (read only), use
    over 30 days and latest posts;
  - `/commands`: commands per bucket, errors, p95, users' languages, most
    active servers;
  - `/announcements`: deliveries per bucket, type and status, where each of
    the last announcements stands, every failure with its reason, how many
    servers receive each type; action "flush announcements";
  - `/games`: players and results of the daily games, the servers that play,
    which games servers post and when;
  - `/system`: shards, the last errors and bot warnings of the site's log,
    database backups; action "back up now".

  Every figure is aggregated by Postgres (`src/lib/bot/stats.ts`,
  `src/lib/bot/admin-lists.ts`, a few queries at a time so the
  five-connection pool stays free for the bot) and every chart is
  server-rendered HTML/SVG with CSS tooltips and a screen-reader table
  (`src/components/admin/charts.tsx`). `CommandLog` stores no user id, so
  there is no "unique users of commands" figure: the unique players come
  from the daily games.
- `/[locale]/account/admin` — the site's side, same frame, same people (a 404
  for everyone else, signed out included): audience, pages, events and goals,
  public API (read from Matomo with `MATOMO_API_TOKEN`, the token that
  already counts the API calls, see `.env.example`; a fixed list of read-only
  reports on the two configured sites, `src/lib/admin/matomo-client.ts`), accounts, forum, builds and notifications (counts only).
  Periods are 7 days, 28 days or 13 weeks, whole UTC days ending yesterday.
  Reached from an admin's own account page, signed in with Discord.
  Neither panel is counted in Matomo (`data-untracked`).
- `/[locale]/bot/privacy`, `/[locale]/bot/terms` — required by Discord's
  developer portal and the bot lists.
- The community Discord server link (permanent invite,
  `NEXT_PUBLIC_DISCORD_INVITE_URL`) in the header, footer and `/bot`.

## Community: monthly tier list vote and weekly challenge

In every server, each off until its channel is set (`/community events` or
the dashboard; `tierVoteChannelId`, `weeklyChallengeChannelId`). Run by the
manager process over REST (`bot/src/managers/tier-vote-challenge.ts`),
every minute, in Paris time (`bot/src/community/schedule.ts`); the list of
servers is read every 10 minutes, each server's post leased on its own
(`CommunityTierPost`, `WeeklyChallenge` keyed by server and week).

- **Community tier list vote** (bot `community/tier-vote.ts`,
  `commands/tier-vote.ts`; site `src/lib/community-events/`). On the 1st
  from 10:00 (caught up until the 25th) the bot posts the month's vote: a
  button per lane. A click opens the member's own picker (ephemeral): the
  lane's heroes (from the site's `/api/v1/heroes`) in one or two menus of
  25 options at most, up to five "strongest" heroes per lane, with the
  current picks preselected and a "remove all" button. Picks are saved at
  once (`CommunityTierVote`, one row per member and lane, whatever server
  it comes from: one vote per member and month) and changeable
  until the month ends in Paris; the site checks every hero belongs to the
  lane. On the 1st from 9:00 (caught up for a week) the past month's
  results are computed (`tallyTierVotes`: a hero's score is the share of
  its lane's voters who named it; S from 40 %, A 25 %, B 15 %, C 8 %, D
  below), stored once on `CommunityTierMonth` and posted in every server,
  and each server's vote post loses its buttons. The latest results show on
  `/[locale]/tier-list/community`, linked from the tier list.
- **Weekly challenge** (bot `community/challenges.ts`, about thirty
  challenges, `community/challenge-entries.ts`). On Monday from 10:00
  (caught up until Saturday) the bot posts the week's challenge, drawn
  stably from the week among those not given there in the last 24 weeks; some
  name heroes from the live statistics (under 48 % win rate, most banned,
  least played, newest…). A public thread is opened on the post. Every two
  minutes the bot reads the thread: a member's first image post before
  Sunday 20:00 is their entry (`WeeklyChallengeEntry`, one per member),
  and gets the vote emoji 🔥. On Sunday from 20:00 (caught up until
  Tuesday) the votes are counted (the emoji's reactions, the bot and the
  author left out), the most voted entry wins (a tie goes to the earliest
  entry; no winner without a vote), the "Weekly challenge" role (created
  if missing, remembered by id on `WeeklyChallenge`) is taken from last
  week's winner and given to the new one, the result is posted and the
  thread locked.
- Every post is claimed on the site first (`claimUntil`, a ten-minute
  lease) and looked for among the channel's latest messages before it is
  sent: a restart never posts twice. A channel outside the server, a
  missing permission or role is logged (once an hour) and skipped.
- Needs, in the server: View Channel, Send Messages, Embed Links, Read
  Message History, Add Reactions, Create Public Threads, Manage Threads (to
  lock the thread) and Manage Roles (the bot's role above the challenge
  role); and **Message Content Intent** in the developer portal, without
  which the screenshots in the thread are invisible to the bot (a warning
  says so at start).

## Database backups

One `pg_dump` a day at 03:30 UTC, the three newest kept
(`src/lib/db-backup.ts`, scheduled with node-cron from
`src/instrumentation.ts`).

- **Where it runs: the site container.** It is the only process holding
  `DATABASE_URL`, it already runs the bot's chores, and the admin panel
  that lists the backups and offers "back up now" lives in it: the list is
  a directory read, the button a direct call, with no new service, network
  route or secret. The image gains `postgresql17-client` (a few MB, Alpine
  package), matching the compose database's major version: an older
  pg_dump refuses a newer server. A dedicated cron container would need
  its own copy of the database password and an API for the panel to read
  its state.
- **Format**: custom (`--format=custom --compress=6 --no-owner
  --no-privileges`), restored with `pg_restore`:
  `pg_restore --clean --if-exists -d "$DATABASE_URL" backups/mlbbdex-….dump`.
- **Where**: `BACKUP_DIR` (`/app/backups` in the image), mounted from
  `./backups` on the host (in `.gitignore` and `.dockerignore`). The host
  folder must belong to the image's user:
  `mkdir -p backups && chown 1001:1001 backups`. Files are named
  `mlbbdex-YYYYMMDD-HHMMSS.dump` (UTC), so name order is date order.
- **Atomic**: the dump is written to a hidden `.….partial` file and renamed
  once pg_dump exits 0 with a non-empty file; a failed dump is deleted.
  Rotation then deletes all but the three newest, and any partial file a
  crash left behind.
- **One at a time**: an in-process flag, plus a lock file created
  exclusively in the folder (two containers sharing it never dump at
  once); a lock older than the dump's 10-minute timeout is a crashed run
  and is taken over.
- **No secret in arguments or logs**: the connection goes to pg_dump as
  `PG*` variables of its own environment (which inherits nothing else of
  the site's, so no bot secret either), never on its command line where
  `ps` would show it. Logs carry file names, sizes and pg_dump's last
  message only.
- **Catch-up**: a site started with no backup of the last 26 hours makes
  one two minutes after startup.
- **Status**: `status.json` in the folder keeps the last run (when, how
  long, which file, or why it failed); the admin panel shows it with the
  list. "Back up now" is `POST /api/discord/admin/backup`, behind the same
  gate as the flush (Origin and `Sec-Fetch-Site`, session, rate limit,
  super admin checked on the request): 409 while a backup runs.
- Only in production, or in development when `BACKUP_DIR` is set.

Three daily dumps on the same disk protect against a bad migration or a
mistaken delete, not against losing the server: copy `./backups`
elsewhere (rsync from another host) for that.

## Listing

- `bot/` posts its server count (and shard count) every 30 minutes to
  top.gg (`TOPGG_TOKEN`), discordbotlist.com (`DBL_TOKEN`) and
  discord.bots.gg (`DBOTSGG_TOKEN`); each is optional — no token, no post.
- The command list goes to discordbotlist.com (`POST
  /api/v1/bots/<id>/commands`, `Authorization: Bot <DBL_TOKEN>`, the very
  array registered with Discord), which shows it on the bot's page: after
  each global `npm run deploy-commands` (skipped with an info line without
  `DBL_TOKEN` or with `DEV_GUILD_ID`; a refusal never fails the Discord
  registration), and once at every start of the manager, with a 10 s
  timeout. The token is never logged.
- Vote webhooks (top.gg, DBL) at `/api/bot/votes/<list>` verified with their
  secret (`TOPGG_WEBHOOK_SECRET`, `DBL_WEBHOOK_SECRET`), as each list
  documents it: top.gg v1 signs `${t}.${rawBody}` (HMAC-SHA256, header
  `x-topgg-signature: t=…,v1=…`, refused past 5 minutes, accepted once);
  top.gg legacy and discordbotlist.com send the secret as `Authorization`.
  Constant-time comparisons, 4 KB body cap, nothing parsed before the
  request is authenticated. A vote only thanks
  the voter in DM if they allow it and counts for the admin stats (free bot:
  no rewards to unlock).
- Listing copy (short and long descriptions, tags, in English) kept in
  `bot/LISTING.md`.

## Environment variables

Site: `DATABASE_URL`, `BOT_API_SECRET`, `BOT_INTERNAL_URL`
(`http://bot:3100`), `BOT_SESSION_SECRET`, `DISCORD_CLIENT_ID`,
`DISCORD_CLIENT_SECRET`, `BOT_SUPER_ADMIN_IDS`,
`NEXT_PUBLIC_DISCORD_CLIENT_ID`, `NEXT_PUBLIC_DISCORD_INVITE_URL`,
`TOPGG_WEBHOOK_SECRET`, `DBL_WEBHOOK_SECRET`, `TRUSTED_PROXY_HOPS`
(reverse proxies appending to `X-Forwarded-For`, default 1),
`MATOMO_API_TOKEN` (optional: API call counting and the site's admin panel), `BACKUP_DIR`
(database dumps, `/app/backups` in the image).

Bot: `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, `BOT_API_SECRET`,
`SITE_URL` (public API) and `SITE_INTERNAL_URL` (`http://mlbb:3001`),
`BOT_HTTP_HOST`, `BOT_HTTP_PORT`, `TOPGG_TOKEN`, `DBL_TOKEN`, `DBOTSGG_TOKEN`,
`SUPPORT_SERVER_URL`, `SUPPORT_GUILD_ID` (the community server's id: no
"Add to your server" button there, and its Linked Roles). The event
channels are per server settings, no longer variables.

Postgres: `POSTGRES_PASSWORD` (compose only).

Without the Discord variables the site hides every bot page and the internal
API answers 404, as the push notifications already do: nothing breaks for a
deployment without the bot.

## Testing

- Site: unit tests for HMAC signing/verification (replay, skew, tamper),
  OAuth state/PKCE, settings validation, announcement detection
  idempotence, daily puzzle parity with the site, leaderboard ranking.
- Bot: unit tests for command option parsing, the English texts (every
  command, option and choice named and described within Discord's limits,
  no localizations, every key the code uses present in `en.json`), the
  startup retries,
  embed builders, signing, delivery retry/backoff, listing poster, and the
  welcome and goodbye messages (placeholders, sanitising, allowed
  mentions, raid coalescing with fake timers, failing channels, intents),
  and the auto-roles (dangerous permissions, hierarchy and managed roles,
  people and bots apart, pending members, the raid queue, failures), and
  the role menus (single-choice swap, toggles, unknown option or menu,
  another server's menu, old message, role deleted or made dangerous,
  configurer who lost the permission, rate limit, publish and move).
- Site: the role menu routes as requests (`tests/unit/bot-role-menu-routes.test.ts`:
  foreign channel, role or emoji, dangerous role, confused deputy, the
  owner kept on a text edit, publish and delete, the bot's read parsed by
  the bot's own schema).
- Site, against a real Postgres (`tests/functional/bot-database.test.ts`,
  skipped without `TEST_DATABASE_URL`): bulk guild sync and deliveries,
  pending targets, daily servers by hour, leaderboard and admin aggregates,
  the welcome and goodbye settings and the auto-roles (migration
  defaults, signed read, failing flag), the role menus (signed read per
  server, none once left, cascade).
- Both: `npm run typecheck`, `npm run lint`, `npm test`, build.
