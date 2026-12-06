-- AlterEnum
ALTER TYPE "AuditAction" ADD VALUE 'CONVERSATION_DELETED';

-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Conversation_studentId_deletedAt_lastMessageAt_idx" ON "Conversation"("studentId", "deletedAt", "lastMessageAt");
