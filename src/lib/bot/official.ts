/**
 * The official MLBBDex server. Its Linked Roles stay its own; for the
 * community features it is a server like the others, and the one a request
 * without a server id (a bot from before they were per server) speaks for.
 */
export const OFFICIAL_GUILD_ID = "1571086017287561237";

export const guildOrOfficial = (guildId: string | null | undefined): string => guildId ?? OFFICIAL_GUILD_ID;
