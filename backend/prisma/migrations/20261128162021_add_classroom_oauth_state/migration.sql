-- CreateTable
CREATE TABLE "ClassroomOAuthState" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "stateHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassroomOAuthState_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClassroomOAuthState_stateHash_key" ON "ClassroomOAuthState"("stateHash");

-- CreateIndex
CREATE INDEX "ClassroomOAuthState_userId_idx" ON "ClassroomOAuthState"("userId");

-- CreateIndex
CREATE INDEX "ClassroomOAuthState_expiresAt_idx" ON "ClassroomOAuthState"("expiresAt");

-- AddForeignKey
ALTER TABLE "ClassroomOAuthState" ADD CONSTRAINT "ClassroomOAuthState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
