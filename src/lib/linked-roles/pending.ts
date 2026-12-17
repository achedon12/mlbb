import { z } from "zod";
import { LOCALES } from "@/i18n/config";
import { unseal } from "@/lib/bot/seal";

/**
 * The linked role flow's pending exchange, sealed in its own cookie
 * (`LINKED_ROLE_COOKIE`): state, PKCE verifier and the language to land in.
 * `flow` keeps a login's exchange from ever being read as this one; `join`
 * marks the "join with roles" flow, which shares the callback.
 */
export const linkedRolePendingShape = z.object({
  flow: z.literal("linkedRole"),
  state: z.string(),
  verifier: z.string(),
  locale: z.enum(LOCALES),
  join: z.boolean().optional(),
});
export type LinkedRolePending = z.infer<typeof linkedRolePendingShape>;

export const linkedRolePending = (o: Omit<LinkedRolePending, "flow">): LinkedRolePending => ({ flow: "linkedRole", ...o });

export function openLinkedRolePending(secret: string, value: string | undefined): LinkedRolePending | null {
  const parsed = linkedRolePendingShape.safeParse(unseal(secret, "oauth", value));
  return parsed.success ? parsed.data : null;
}
