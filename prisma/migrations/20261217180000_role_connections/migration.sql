-- Discord linked roles: the sealed OAuth grant of each Discord account that went through the flow.
CREATE TABLE "RoleConnection" (
    "discordKey" VARCHAR(24) NOT NULL,
    "grant" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoleConnection_pkey" PRIMARY KEY ("discordKey")
);

CREATE INDEX "RoleConnection_updatedAt_idx" ON "RoleConnection"("updatedAt");
