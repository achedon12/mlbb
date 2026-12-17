import { saveRoleMenu } from "@/lib/bot/role-menu-routes";

/** Creates a role menu; the dashboard's "publish" posts it. */
export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return saveRoleMenu(request, id, null);
}
