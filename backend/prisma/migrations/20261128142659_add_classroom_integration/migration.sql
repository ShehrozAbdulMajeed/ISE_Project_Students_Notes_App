-- CreateEnum
CREATE TYPE "ClassroomConnectionStatus" AS ENUM ('CONNECTED', 'REAUTH_REQUIRED');

-- CreateTable
CREATE TABLE "ClassroomIntegration" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "googleAccountId" TEXT NOT NULL,
    "googleEmail" TEXT NOT NULL,
    "accessTokenEncrypted" TEXT NOT NULL,
    "refreshTokenEncrypted" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "status" "ClassroomConnectionStatus" NOT NULL DEFAULT 'CONNECTED',
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSuccessfulSyncAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassroomIntegration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClassroomIntegration_userId_key" ON "ClassroomIntegration"("userId");

-- CreateIndex
CREATE INDEX "ClassroomIntegration_googleAccountId_idx" ON "ClassroomIntegration"("googleAccountId");

-- AddForeignKey
ALTER TABLE "ClassroomIntegration" ADD CONSTRAINT "ClassroomIntegration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
