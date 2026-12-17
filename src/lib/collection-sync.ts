import type { StoredOwnership } from "./collection";

/**
 * The browser save stays the working copy; signed in, it is also kept on the account. Pure, so a client
 * component can import it.
 */

/** Far above the catalogue, low enough to bound a row. */
export const MAX_HEROES = 400;
export const MAX_SKINS = 4000;
export const HERO_ID = /^[a-z0-9-]{1,40}$/;
export const SKIN_ID = /^[0-9A-Za-z_-]{1,16}$/;

export interface RemoteCollection extends StoredOwnership {
  /** The version a write is based on. */
  updatedAt: string;
}

/** The account key is opaque (not the account id); `base` is the ancestor of the three-way merge. */
export interface SyncMeta {
  account: string;
  updatedAt: string | null;
  base: StoredOwnership;
  pending: boolean;
}

export const KEY_COLLECTION_SYNC = "mlbbdex:collection-sync";

const EMPTY: StoredOwnership = { heros: [], skins: [] };

const sorted = (values: Iterable<string>) => [...new Set(values)].sort();
const strings = (x: unknown) => (Array.isArray(x) ? x.filter((e): e is string => typeof e === "string") : []);

export function sameOwnership(a: StoredOwnership, b: StoredOwnership): boolean {
  const eq = (x: string[], y: string[]) => {
    const sx = sorted(x);
    const sy = sorted(y);
    return sx.length === sy.length && sx.every((v, i) => v === sy[i]);
  };
  return eq(a.heros, b.heros) && eq(a.skins, b.skins);
}

export function unionOwnership(a: StoredOwnership, b: StoredOwnership): StoredOwnership {
  return { heros: sorted([...a.heros, ...b.heros]), skins: sorted([...a.skins, ...b.skins]) };
}

/** A skin unticked here and untouched elsewhere stays unticked; one ticked on the other device appears here. */
function mergeList(base: string[], local: string[], remote: string[]): string[] {
  const b = new Set(base);
  const l = new Set(local);
  const r = new Set(remote);
  return sorted([...l, ...r, ...b].filter((id) => (l.has(id) !== b.has(id) ? l.has(id) : r.has(id))));
}

export function mergeOwnership(base: StoredOwnership, local: StoredOwnership, remote: StoredOwnership): StoredOwnership {
  return {
    heros: mergeList(base.heros, local.heros, remote.heros),
    skins: mergeList(base.skins, local.skins, remote.skins),
  };
}

/** So a write never carries a stale or invented id. */
export function keepKnown(o: StoredOwnership, heroes: ReadonlySet<string>, skins: ReadonlySet<string>): StoredOwnership {
  return { heros: sorted(o.heros.filter((h) => heroes.has(h))), skins: sorted(o.skins.filter((s) => skins.has(s))) };
}

export type Reconciled = {
  result: StoredOwnership;
  upload: boolean;
  fromElsewhere: boolean;
};

/**
 * First sync takes the union (nothing ticked is lost); a browser synced with another account takes this one's
 * copy rather than mixing two players'.
 */
export function reconcile(
  local: StoredOwnership,
  meta: SyncMeta | null,
  remote: RemoteCollection | null,
  account: string,
): Reconciled {
  const remoteSet = remote ? { heros: remote.heros, skins: remote.skins } : EMPTY;
  if (!meta || meta.account !== account) {
    if (meta && remote) return { result: remoteSet, upload: false, fromElsewhere: !sameOwnership(local, remoteSet) };
    const result = unionOwnership(local, remoteSet);
    return { result, upload: !remote || !sameOwnership(result, remoteSet), fromElsewhere: !sameOwnership(result, local) };
  }
  const changedElsewhere = (remote?.updatedAt ?? null) !== meta.updatedAt;
  if (!meta.pending) {
    if (!changedElsewhere) return { result: local, upload: false, fromElsewhere: false };
    return { result: remoteSet, upload: false, fromElsewhere: !sameOwnership(local, remoteSet) };
  }
  if (!changedElsewhere) return { result: local, upload: true, fromElsewhere: false };
  const result = mergeOwnership(meta.base, local, remoteSet);
  return { result, upload: !sameOwnership(result, remoteSet), fromElsewhere: !sameOwnership(result, local) };
}

export function readSyncMeta(raw: string | null): SyncMeta | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<SyncMeta> | null;
    if (!v || typeof v !== "object" || typeof v.account !== "string") return null;
    const base = (v.base ?? {}) as Partial<StoredOwnership>;
    return {
      account: v.account,
      updatedAt: typeof v.updatedAt === "string" ? v.updatedAt : null,
      base: { heros: strings(base.heros), skins: strings(base.skins) },
      pending: v.pending === true,
    };
  } catch {
    return null;
  }
}

export const BACKUP_FORMAT = "mlbbdex-collection";
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 256 * 1024;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  heroes: string[];
  skins: string[];
}

export function writeBackup(o: StoredOwnership, now = new Date()): string {
  const backup: Backup = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    heroes: sorted(o.heros),
    skins: sorted(o.skins),
  };
  return JSON.stringify(backup, null, 2) + "\n";
}

export type BackupRead =
  | { ok: true; collection: StoredOwnership; ignored: number }
  | { ok: false; reason: "size" | "json" | "format" | "version" | "empty" };

/** Also accepts the raw browser save (`{ heros, skins }`); unknown entries are dropped and counted. */
export function readBackup(text: string, heroes: ReadonlySet<string>, skins: ReadonlySet<string>): BackupRead {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, reason: "size" };
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return { ok: false, reason: "json" };
  }
  if (!v || typeof v !== "object" || Array.isArray(v)) return { ok: false, reason: "format" };
  const o = v as Record<string, unknown>;
  let raw: StoredOwnership;
  if (o.format === BACKUP_FORMAT) {
    if (o.version !== BACKUP_VERSION) return { ok: false, reason: "version" };
    if (!Array.isArray(o.heroes) || !Array.isArray(o.skins)) return { ok: false, reason: "format" };
    raw = { heros: strings(o.heroes), skins: strings(o.skins) };
  } else if (Array.isArray(o.heros) && Array.isArray(o.skins)) {
    raw = { heros: strings(o.heros), skins: strings(o.skins) };
  } else {
    return { ok: false, reason: "format" };
  }
  const known = keepKnown(raw, heroes, skins);
  const ignored = new Set(raw.heros).size + new Set(raw.skins).size - known.heros.length - known.skins.length;
  if (known.heros.length === 0 && known.skins.length === 0) return { ok: false, reason: "empty" };
  return { ok: true, collection: known, ignored };
}

export const backupName = (now = new Date()) => `mlbbdex-collection-${now.toISOString().slice(0, 10)}.json`;
