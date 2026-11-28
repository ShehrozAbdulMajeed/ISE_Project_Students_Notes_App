-- Add PROCESSING status for safe reminder claiming
ALTER TYPE "ReminderStatus" ADD VALUE 'PROCESSING';

-- Track when a reminder was claimed for processing
ALTER TABLE "Reminder"
ADD COLUMN "processing_at" TIMESTAMP(3);

-- Store Firebase Cloud Messaging device tokens
CREATE TABLE "PushSubscription" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PushSubscription_token_key"
ON "PushSubscription"("token");

CREATE INDEX "PushSubscription_userId_idx"
ON "PushSubscription"("userId");

ALTER TABLE "PushSubscription"
ADD CONSTRAINT "PushSubscription_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;