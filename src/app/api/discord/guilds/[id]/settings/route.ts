import { db } from "@/lib/db";
import { BotUnavailable, grantableRoles, mentionableRoles, refreshGuildQuietly } from "@/lib/bot/client";
import { answer, authorizeGuild, guardDashboard, refused } from "@/lib/bot/dashboard-guard";
import {
  AUTO_ROLES_NOT_GRANTABLE,
  autoRoleNeedsGrantable,
  autoRolesChanged,
  autoRoleWrite,
  checkAgainstGuild,
  settingsInput,
  settingsRow,
  settingsView,
} from "@/lib/bot/settings";
import { logError } from "@/lib/log";

/** The bot is asked at save time who may manage the server and what exists: nothing from the page is trusted. */
export const dynamic = "force-dynamic";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await guardDashboard(request, settingsInput);
  if (gate instanceof Response) return gate;
  const { id } = await params;

  try {
    const lists = await authorizeGuild(gate.config, id, gate.user.id);
    if (lists instanceof Response) return lists;
    const guild = await db().guild.findUnique({ where: { id }, select: { id: true, leftAt: true, settings: true } });
    if (!guild || guild.leftAt) return refused(404, "unknown server");
    const stored = settingsView(id, guild.settings).autoRoles;
    const unchanged = !autoRolesChanged(stored, gate.body.autoRoles);
    // Only roles the bot reports as assignable. Saved even without Manage Roles, so restoring the permission
    // needs no second save; unchanged lists are not rechecked (another manager's unrelated save must not fail).
    const assignable = new Set(lists.roles.filter((r) => r.assignable).map((r) => r.id));
    if (unchanged) for (const roleId of [...stored.roleIds, ...stored.botRoleIds]) assignable.add(roleId);
    const checked = checkAgainstGuild(
      gate.body,
      new Set(lists.channels.map((c) => c.id)),
      new Set(mentionableRoles(lists.roles).map((r) => r.id)),
      assignable,
      { categories: new Set((lists.categories ?? []).map((c) => c.id)), textChannels: new Set(lists.channels.filter((c) => c.type === "text").map((c) => c.id)) },
    );
    if (!checked.ok) return refused(400, `unknown channel or role: ${checked.field}`);

    // And only roles this manager could give themselves (confused deputy).
    const grantable = autoRoleNeedsGrantable(stored, checked.value.autoRoles)
      ? (await grantableRoles(gate.config, id, gate.user.id)).grantable
      : null;
    const autoRoles = autoRoleWrite(stored, checked.value.autoRoles, gate.user.id, grantable);
    if (!autoRoles.ok) return refused(400, AUTO_ROLES_NOT_GRANTABLE);

    const row = settingsRow(checked.value, autoRoles.write);
    const settings = await db().guildSettings.upsert({ where: { guildId: id }, create: { guildId: id, ...row }, update: row });
    await refreshGuildQuietly(gate.config, id);
    return answer(settingsView(id, settings));
  } catch (error) {
    if (error instanceof BotUnavailable) return refused(503, "bot unavailable");
    await logError("discord dashboard: settings save failed", error, { guild: id });
    return refused(503, "storage unavailable");
  }
}
