import type { Command, ComponentHandler } from "../discord/types.js";
import { about } from "./about.js";
import { build } from "./build.js";
import { community } from "./community.js";
import { compare } from "./compare.js";
import { counter } from "./counter.js";
import { dailyPlayHandler } from "./daily-play.js";
import { emblem } from "./emblem.js";
import { events } from "./events.js";
import { help, helpMenu } from "./help.js";
import { hero, heroButtonsHandler } from "./hero.js";
import { invite } from "./invite.js";
import { item } from "./item.js";
import { leaderboard } from "./leaderboard.js";
import { levels, reminders, streakHandler } from "./levels.js";
import { lfg, lfgButtons } from "./lfg.js";
import { mlbbdle } from "./mlbbdle.js";
import { nickname, nicknameMenu } from "./nickname.js";
import { onboardingPicker } from "./onboarding.js";
import { patch } from "./patch.js";
import { predictHandler, predictions } from "./predictions.js";
import { profile } from "./profile.js";
import { quiz, quizButtonsHandler } from "./quiz.js";
import { recap } from "./recap.js";
import { roleMenuHandler } from "./role-menu.js";
import { servertime } from "./servertime.js";
import { setup } from "./setup.js";
import { staff } from "./staff.js";
import { ticketHandler } from "./tickets.js";
import { skins } from "./skins.js";
import { spell } from "./spell.js";
import { tierlist } from "./tierlist.js";
import { tierVoteHandler } from "./tier-vote.js";

/** Every slash command, registered globally by `npm run deploy-commands`. */
export const COMMANDS: Command[] = [
  hero, build, counter, tierlist, compare, item, emblem, spell, patch, skins, events,
  nickname, mlbbdle, quiz, leaderboard, levels, reminders, servertime, profile, setup, recap, help, invite, about,
];

/**
 * The official server's own commands (`SUPPORT_GUILD_ID`), registered in
 * that server only by the shard holding it (`discord/community.ts`).
 */
export const SUPPORT_COMMANDS: Command[] = [lfg, community, staff, predictions];

export const COMPONENTS: ComponentHandler[] = [
  heroButtonsHandler,
  nicknameMenu,
  quizButtonsHandler,
  dailyPlayHandler,
  helpMenu,
  roleMenuHandler,
  lfgButtons,
  onboardingPicker,
  ticketHandler,
  predictHandler,
  streakHandler,
  // The official server's monthly tier list vote (its buttons answer only there).
  tierVoteHandler,
];

/** Commands by their English name, which is what interactions carry. */
export function commandMap(): Map<string, Command> {
  return new Map([...COMMANDS, ...SUPPORT_COMMANDS].map((c) => [c.data().name, c]));
}
