-- Discord linked roles: the sealed OAuth grant of each Discord account that went through the flow.
CREATE TABLE "RoleConnection" (
    "discordKey" VARCHAR(24) NOT NULL,
    "discordId" VARCHAR(20),
    "grant" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoleConnection_pkey" PRIMARY KEY ("discordKey")
);

CREATE INDEX "RoleConnection_updatedAt_idx" ON "RoleConnection"("updatedAt");

-- The roles the bot keeps in the official server for them.
CREATE TABLE "LinkedRoleSlot" (
    "key" VARCHAR(32) NOT NULL,
    "roleId" VARCHAR(20) NOT NULL,

    CONSTRAINT "LinkedRoleSlot_pkey" PRIMARY KEY ("key")
);
