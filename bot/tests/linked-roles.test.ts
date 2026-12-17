import { RESTJSONErrorCodes } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import { applyLinkedRoles, LINKED_ROLE_SPECS, missingRoles, roleChanges, serializedLinkedRoles, type RoleRest } from "../src/managers/linked-roles.js";

vi.mock("../src/log.js", () => ({ log: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } }));

const GUILD = "100000000000000001";
const USER = "200000000000000002";
const OTHER_ROLE = "300000000000000003";

describe("linked role planning", () => {
  it("adds the wanted managed roles and removes the other managed ones, nothing else", () => {
    expect(roleChanges(["a", "b", "c"], ["b", "x"], ["a"])).toEqual({ add: ["a"], remove: ["b"] });
    expect(roleChanges(["a", "b"], ["a", "x"], ["a"])).toEqual({ add: [], remove: [] });
    // Never a role the bot does not manage, wanted or held.
    expect(roleChanges(["a"], ["x"], ["x"])).toEqual({ add: [], remove: [] });
    expect(roleChanges(["a", "b"], ["a", "b", "x"], [])).toEqual({ add: [], remove: ["a", "b"] });
  });

  it("recreates only the roles never created or deleted since", () => {
    const remembered = { rank_epic: "1", rank_legend: "2" };
    const missing = missingRoles(remembered, new Set(["1"])).map((s) => s.key);
    expect(missing).not.toContain("rank_epic");
    expect(missing).toContain("rank_legend");
    expect(missing).toHaveLength(LINKED_ROLE_SPECS.length - 1);
  });
});

/** A server in memory, behind the REST calls the module makes. */
function fakeGuild(o: { member?: string[] | null; roles?: string[]; refuseCreate?: boolean; refuseAssign?: boolean; refuseJoin?: boolean }) {
  const roles = new Set(o.roles ?? []);
  const held = new Set(o.member ?? []);
  let next = 400000000000000000n;
  const calls: string[] = [];
  const err = (code: number) => Object.assign(new Error("refused"), { code });
  const rest = {
    get: async (route: string) => {
      calls.push(`GET ${route}`);
      if (route === `/guilds/${GUILD}/members/${USER}`) {
        if (o.member === null) throw err(RESTJSONErrorCodes.UnknownMember);
        return { roles: [...held] };
      }
      return [...roles].map((id) => ({ id }));
    },
    post: async (route: string, options: { body: { permissions: string; hoist: boolean; mentionable: boolean } }) => {
      calls.push(`POST ${route}`);
      if (o.refuseCreate) throw err(RESTJSONErrorCodes.MissingPermissions);
      expect(options.body).toMatchObject({ permissions: "0", hoist: false, mentionable: false });
      const id = String(next++);
      roles.add(id);
      return { id };
    },
    put: async (route: string, options?: { body?: { access_token?: string } }) => {
      calls.push(`PUT ${route}`);
      if (route === `/guilds/${GUILD}/members/${USER}`) {
        if (o.refuseJoin) throw err(RESTJSONErrorCodes.MaximumNumberOfGuildsReached);
        expect(options?.body).toEqual({ access_token: "user-token" });
        o.member = [];
        return;
      }
      if (o.refuseAssign) throw err(RESTJSONErrorCodes.MissingPermissions);
      held.add(route.split("/").at(-1)!);
    },
    delete: async (route: string) => {
      calls.push(`DELETE ${route}`);
      held.delete(route.split("/").at(-1)!);
    },
  } as unknown as RoleRest;
  return { rest, roles, held, calls };
}

describe("linked roles in the official server", () => {
  it("changes nothing for someone outside the server", async () => {
    const g = fakeGuild({ member: null });
    expect(await applyLinkedRoles(g.rest, GUILD, { user: USER, want: ["rank_epic"], roles: {} })).toEqual({ member: false, roles: {}, added: 0, removed: 0 });
    expect(g.calls).toEqual([`GET /guilds/${GUILD}/members/${USER}`]);
  });

  it("creates the missing roles once, then gives and takes them", async () => {
    const g = fakeGuild({ member: [OTHER_ROLE] });
    const first = await applyLinkedRoles(g.rest, GUILD, { user: USER, want: ["rank_legend", "lane_jungle"], roles: {} });
    expect(Object.keys(first.roles)).toHaveLength(LINKED_ROLE_SPECS.length);
    expect(g.held).toEqual(new Set([OTHER_ROLE, first.roles.rank_legend, first.roles.lane_jungle]));

    g.calls.length = 0;
    const second = await applyLinkedRoles(g.rest, GUILD, { user: USER, want: ["rank_mythic", "lane_jungle"], roles: first.roles });
    expect(second.roles).toEqual(first.roles);
    expect(g.calls.filter((c) => c.startsWith("POST"))).toEqual([]);
    expect(second).toMatchObject({ added: 1, removed: 1 });
    expect(g.held).toEqual(new Set([OTHER_ROLE, first.roles.rank_mythic, first.roles.lane_jungle]));
  });

  it("recreates a deleted role instead of losing it, keeps a renamed one", async () => {
    const g = fakeGuild({ member: [] });
    const { roles } = await applyLinkedRoles(g.rest, GUILD, { user: USER, want: [], roles: {} });
    g.roles.delete(roles.rank_epic!);
    const after = await applyLinkedRoles(g.rest, GUILD, { user: USER, want: [], roles });
    expect(after.roles.rank_epic).not.toBe(roles.rank_epic);
    expect(after.roles.rank_legend).toBe(roles.rank_legend);
  });

  it("goes on without Manage Roles: nothing created, nothing thrown", async () => {
    const g = fakeGuild({ member: [], refuseCreate: true });
    expect(await applyLinkedRoles(g.rest, GUILD, { user: USER, want: ["rank_epic"], roles: {} })).toEqual({ member: true, roles: {}, added: 0, removed: 0 });
    const h = fakeGuild({ member: [], refuseAssign: true });
    expect(await applyLinkedRoles(h.rest, GUILD, { user: USER, want: ["rank_epic"], roles: {} })).toMatchObject({ member: true, added: 0 });
  });

  it("answers null without an official server, and runs one member at a time", async () => {
    expect(await serializedLinkedRoles(fakeGuild({}).rest, undefined)({ user: USER, want: [], roles: {} })).toBeNull();
    const g = fakeGuild({ member: [] });
    const apply = serializedLinkedRoles(g.rest, GUILD);
    const [a, b] = await Promise.all([apply({ user: USER, want: [], roles: {} }), apply({ user: USER, want: [], roles: {} })]);
    // Both left the site with no ids: the second uses the ones the first created.
    expect(b!.roles).toEqual(a!.roles);
    expect(g.calls.filter((c) => c.startsWith("POST")).length).toBe(LINKED_ROLE_SPECS.length);
  });

  it("adds someone outside the server with their own token, then gives the roles", async () => {
    const g = fakeGuild({ member: null });
    const result = await applyLinkedRoles(g.rest, GUILD, { user: USER, want: ["rank_epic"], roles: {}, join: "user-token" });
    expect(result).toMatchObject({ member: true, joined: true, guild: GUILD, added: 1 });
    expect(g.calls).toContain(`PUT /guilds/${GUILD}/members/${USER}`);
    expect(g.held).toEqual(new Set([result.roles.rank_epic]));
  });

  it("does not add a member twice, and says so", async () => {
    const g = fakeGuild({ member: [] });
    expect(await applyLinkedRoles(g.rest, GUILD, { user: USER, want: [], roles: {}, join: "user-token" })).toMatchObject({ member: true, joined: false, guild: GUILD });
    expect(g.calls).not.toContain(`PUT /guilds/${GUILD}/members/${USER}`);
  });

  it("changes nothing when Discord refuses to add the member", async () => {
    const g = fakeGuild({ member: null, refuseJoin: true });
    expect(await applyLinkedRoles(g.rest, GUILD, { user: USER, want: ["rank_epic"], roles: {}, join: "user-token" })).toEqual({
      member: false,
      roles: {},
      added: 0,
      removed: 0,
      joined: false,
      guild: GUILD,
    });
  });
});
