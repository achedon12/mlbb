import { ChannelType, RESTJSONErrorCodes, Routes, type REST, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { t, type Locale } from "../i18n/index.js";
import { log } from "../log.js";
import type { SupportApi } from "../site/support.js";
import { classifyError, errorLabel } from "./poster.js";

/**
 * Patch day in the official server: when the bot's patch announcement is
 * posted there, a discussion thread opens on that message (or in the
 * channel the staff picked), titled "Patch X.Y.Z: buffed or nerfed?", with
 * a native poll on the patch's buffed heroes, open 48 hours.
 *
 * Once per patch: the version is written on the server's settings
 * (`patchThreadVersion`) before the thread is made, so neither a restart
 * nor a second delivery opens another; a thread on the message is unique
 * anyway (Discord refuses a second one). A creation that fails gives the
 * version back, so the next announcement of that patch may try again.
 * Runs in the manager process, over REST, like the delivery it follows.
 */

/** Discord's limits: 10 answers of 55 characters, a 300-character question, a 100-character thread name. */
export const POLL_MAX_ANSWERS = 10;
export const POLL_ANSWER_MAX = 55;
export const POLL_QUESTION_MAX = 300;
export const THREAD_NAME_MAX = 100;
export const POLL_HOURS = 48;
/** Threads archive after three days without a message. */
const AUTO_ARCHIVE_MINUTES = 4320;
/** An adjustment of a hero at least two buffs to choose from; fewer, the thread has no poll. */
export const POLL_MIN_ANSWERS = 2;

export interface Adjustment {
  name: string;
  slug: string;
  type?: string | null;
}

const cut = (text: string, max: number) => {
  const chars = [...text.replace(/\s+/g, " ").trim()];
  return chars.length <= max ? chars.join("") : `${chars.slice(0, max - 1).join("").trimEnd()}…`;
};

/**
 * The poll's answers: the patch's buffed heroes, in the notes' order, each
 * once, at most ten (Discord's limit), names cut to 55 characters.
 */
export function patchPollOptions(adjustments: readonly Adjustment[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const a of adjustments) {
    if (a.type !== "buff" || !a.name.trim()) continue;
    const key = a.slug || a.name;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cut(a.name, POLL_ANSWER_MAX));
    if (out.length === POLL_MAX_ANSWERS) break;
  }
  return out;
}

export const patchThreadName = (locale: Locale, version: string) => cut(t(locale, "ui.patchThread.name", { version }), THREAD_NAME_MAX);

/** The poll message, mentions off; null without enough buffs to choose from. */
export function patchPollMessage(locale: Locale, version: string, options: string[]): RESTPostAPIChannelMessageJSONBody | null {
  if (options.length < POLL_MIN_ANSWERS) return null;
  return {
    poll: {
      question: { text: cut(t(locale, "ui.patchThread.question", { version }), POLL_QUESTION_MAX) },
      answers: options.slice(0, POLL_MAX_ANSWERS).map((text) => ({ poll_media: { text } })),
      duration: POLL_HOURS,
      allow_multiselect: false,
    },
    allowed_mentions: { parse: [] },
  };
}

export interface PatchThreadDeps {
  guildId: string;
  support: Pick<SupportApi, "settings" | "update">;
  /** The patch's adjustments, in the server's language (the site's patch data). */
  adjustments(version: string, locale: Locale): Promise<Adjustment[]>;
  rest: Pick<REST, "post">;
}

export interface Announced {
  guildId: string;
  channelId: string;
  messageId: string;
  version: string;
  locale: Locale;
}

export class PatchThreads {
  /** Versions being handled in this process. */
  private readonly running = new Set<string>();

  constructor(private readonly deps: PatchThreadDeps) {}

  /** A patch announcement was posted. Never throws. */
  async announced(a: Announced): Promise<"opened" | "skipped" | "failed"> {
    if (a.guildId !== this.deps.guildId || this.running.has(a.version)) return "skipped";
    this.running.add(a.version);
    try {
      const settings = await this.deps.support.settings(a.guildId, { fresh: true });
      if (settings.patchThreadsOff || settings.patchThreadVersion === a.version) return "skipped";
      const previous = settings.patchThreadVersion;
      // Claimed first: a crash past this point leaves no thread, never two.
      await this.deps.support.update(a.guildId, { patchThreadVersion: a.version });
      try {
        await this.open(a, settings.patchThreadChannelId);
        log.info("patch thread opened", { version: a.version });
        return "opened";
      } catch (error) {
        if ((error as { code?: unknown }).code === RESTJSONErrorCodes.ThreadAlreadyCreatedForMessage) return "skipped";
        log.warn("patch thread not opened", { version: a.version, kind: classifyError(error), error: errorLabel(error) });
        await this.deps.support.update(a.guildId, { patchThreadVersion: previous }).catch(() => undefined);
        return "failed";
      }
    } catch (error) {
      log.warn("patch thread skipped", { version: a.version, error: errorLabel(error) });
      return "failed";
    } finally {
      this.running.delete(a.version);
    }
  }

  private async open(a: Announced, channelId: string | null): Promise<void> {
    const name = patchThreadName(a.locale, a.version);
    const link = `https://discord.com/channels/${a.guildId}/${a.channelId}/${a.messageId}`;
    let threadId: string;
    if (channelId) {
      ({ id: threadId } = (await this.deps.rest.post(Routes.threads(channelId), {
        body: { name, type: ChannelType.PublicThread, auto_archive_duration: AUTO_ARCHIVE_MINUTES },
        reason: "MLBBDex patch discussion",
      })) as { id: string });
    } else {
      ({ id: threadId } = (await this.deps.rest.post(Routes.threads(a.channelId, a.messageId), {
        body: { name, auto_archive_duration: AUTO_ARCHIVE_MINUTES },
        reason: "MLBBDex patch discussion",
      })) as { id: string });
    }
    const intro = t(a.locale, "ui.patchThread.intro", { version: a.version });
    await this.deps.rest.post(Routes.channelMessages(threadId), {
      body: { content: channelId ? `${intro}\n${link}` : intro, allowed_mentions: { parse: [] } },
    });
    const adjustments = await this.deps.adjustments(a.version, a.locale).catch((error: unknown) => {
      log.warn("patch thread: the patch's heroes could not be read", { error: errorLabel(error) });
      return [];
    });
    const poll = patchPollMessage(a.locale, a.version, patchPollOptions(adjustments));
    if (!poll) return;
    // A poll refused (Send Polls off in the thread) leaves the thread as it is.
    await this.deps.rest.post(Routes.channelMessages(threadId), { body: poll }).catch((error: unknown) =>
      log.warn("patch poll not posted", { version: a.version, error: errorLabel(error) }),
    );
  }
}
