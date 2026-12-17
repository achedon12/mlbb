/** Its Linked Roles stay its own; it speaks for requests without a server id (bots from before per-server features). */
export const OFFICIAL_GUILD_ID = "1571086017287561237";

export const guildOrOfficial = (guildId: string | null | undefined): string => guildId ?? OFFICIAL_GUILD_ID;
