-- AlterEnum
BEGIN;
CREATE TYPE "AgentName_new" AS ENUM ('CRISIS', 'MOOD', 'CONVERSATION');
ALTER TABLE "AgentRun" ALTER COLUMN "agent" TYPE "AgentName_new" USING ("agent"::text::"AgentName_new");
ALTER TABLE "PromptVersion" ALTER COLUMN "agent" TYPE "AgentName_new" USING ("agent"::text::"AgentName_new");
ALTER TYPE "AgentName" RENAME TO "AgentName_old";
ALTER TYPE "AgentName_new" RENAME TO "AgentName";
DROP TYPE "public"."AgentName_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "AlertChannel_new" AS ENUM ('IN_APP', 'EMAIL');
ALTER TABLE "Alert" ALTER COLUMN "channel" TYPE "AlertChannel_new" USING ("channel"::text::"AlertChannel_new");
ALTER TYPE "AlertChannel" RENAME TO "AlertChannel_old";
ALTER TYPE "AlertChannel_new" RENAME TO "AlertChannel";
DROP TYPE "public"."AlertChannel_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "AuditAction_new" AS ENUM ('CONVERSATION_READ', 'CONVERSATION_DELETED', 'CASE_ACKNOWLEDGED', 'CASE_RESOLVED', 'CASE_FALSE_POSITIVE', 'COUNSELOR_APPROVED', 'COUNSELOR_REJECTED', 'ONCALL_CHANGED', 'PROMPT_ACTIVATED', 'KNOWLEDGE_CHANGED');
ALTER TABLE "AuditLog" ALTER COLUMN "action" TYPE "AuditAction_new" USING ("action"::text::"AuditAction_new");
ALTER TYPE "AuditAction" RENAME TO "AuditAction_old";
ALTER TYPE "AuditAction_new" RENAME TO "AuditAction";
DROP TYPE "public"."AuditAction_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "ConversationType_new" AS ENUM ('CHAT');
ALTER TABLE "public"."Conversation" ALTER COLUMN "type" DROP DEFAULT;
ALTER TABLE "Conversation" ALTER COLUMN "type" TYPE "ConversationType_new" USING ("type"::text::"ConversationType_new");
ALTER TYPE "ConversationType" RENAME TO "ConversationType_old";
ALTER TYPE "ConversationType_new" RENAME TO "ConversationType";
DROP TYPE "public"."ConversationType_old";
ALTER TABLE "Conversation" ALTER COLUMN "type" SET DEFAULT 'CHAT';
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "KnowledgeType_new" AS ENUM ('HELPLINE', 'CRISIS_PROTOCOL', 'CULTURAL', 'GUIDANCE');
ALTER TABLE "KnowledgeRecord" ALTER COLUMN "type" TYPE "KnowledgeType_new" USING ("type"::text::"KnowledgeType_new");
ALTER TYPE "KnowledgeType" RENAME TO "KnowledgeType_old";
ALTER TYPE "KnowledgeType_new" RENAME TO "KnowledgeType";
DROP TYPE "public"."KnowledgeType_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "MemoryKind_new" AS ENUM ('TRIGGER');
ALTER TABLE "MemoryItem" ALTER COLUMN "kind" TYPE "MemoryKind_new" USING ("kind"::text::"MemoryKind_new");
ALTER TYPE "MemoryKind" RENAME TO "MemoryKind_old";
ALTER TYPE "MemoryKind_new" RENAME TO "MemoryKind";
DROP TYPE "public"."MemoryKind_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "Assessment" DROP CONSTRAINT "Assessment_studentId_fkey";

-- DropForeignKey
ALTER TABLE "CheckIn" DROP CONSTRAINT "CheckIn_conversationId_fkey";

-- DropForeignKey
ALTER TABLE "CheckIn" DROP CONSTRAINT "CheckIn_studentId_fkey";

-- DropForeignKey
ALTER TABLE "DataExport" DROP CONSTRAINT "DataExport_studentId_fkey";

-- DropForeignKey
ALTER TABLE "PushSubscription" DROP CONSTRAINT "PushSubscription_userId_fkey";

-- DropForeignKey
ALTER TABLE "SafetyPlan" DROP CONSTRAINT "SafetyPlan_studentId_fkey";

-- DropForeignKey
ALTER TABLE "TechniqueEvent" DROP CONSTRAINT "TechniqueEvent_messageId_fkey";

-- DropForeignKey
ALTER TABLE "TechniqueEvent" DROP CONSTRAINT "TechniqueEvent_studentId_fkey";

-- DropForeignKey
ALTER TABLE "TechniqueEvent" DROP CONSTRAINT "TechniqueEvent_techniqueId_fkey";

-- DropIndex
DROP INDEX "StudentProfile_checkinEnabled_checkinHour_idx";

-- AlterTable
ALTER TABLE "Conversation" DROP COLUMN "summaryEmbedding";

-- AlterTable
ALTER TABLE "MoodRecord" DROP COLUMN "needsTechnique";

-- AlterTable
ALTER TABLE "StudentProfile" DROP COLUMN "checkinEnabled",
DROP COLUMN "checkinHour";

-- DropTable
DROP TABLE "Assessment";

-- DropTable
DROP TABLE "CheckIn";

-- DropTable
DROP TABLE "DataExport";

-- DropTable
DROP TABLE "PushSubscription";

-- DropTable
DROP TABLE "SafetyPlan";

-- DropTable
DROP TABLE "Technique";

-- DropTable
DROP TABLE "TechniqueEvent";

-- DropEnum
DROP TYPE "AssessmentType";

-- DropEnum
DROP TYPE "ExportStatus";

