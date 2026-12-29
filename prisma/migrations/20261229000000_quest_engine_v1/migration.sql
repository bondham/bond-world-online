-- BOND WORLD ONLINE — STORY BIBLE & QUEST ENGINE V1.0
-- PostgreSQL Migration: 20261229000000_quest_engine_v1

CREATE TYPE "QuestType" AS ENUM (
  'MAIN', 'SIDE', 'HUNTING', 'COLLECTION', 'EXPLORATION', 'PUZZLE',
  'DUNGEON', 'HIDDEN', 'DAILY', 'WEEKLY', 'WORLD_EVENT', 'GUILD'
);

CREATE TYPE "ObjectiveType" AS ENUM (
  'TALK_TO_NPC', 'KILL_MONSTER', 'COLLECT_ITEM', 'INTERACT_OBJECT',
  'EXPLORE_AREA', 'DISCOVER_LOCATION', 'DEFEAT_BOSS', 'DELIVER_ITEM',
  'SOLVE_PUZZLE', 'CRAFT_ITEM', 'ACTIVATE_MECHANISM', 'SURVIVE_DURATION',
  'PARTY_OBJECTIVE', 'CHOOSE_BRANCH'
);

CREATE TYPE "PlayerQuestStatus" AS ENUM (
  'DISCOVERED', 'ACTIVE', 'READY_TO_TURN_IN', 'COMPLETED', 'FAILED', 'ABANDONED'
);

CREATE TYPE "DiscoveryMethod" AS ENUM (
  'NPC_DIALOGUE', 'ANCIENT_BOOK', 'HIDDEN_NOTE', 'ENVIRONMENTAL_OBJECT',
  'SECRET_CAVE', 'RUINS', 'STATUE', 'MONUMENT', 'ENVIRONMENTAL_PUZZLE',
  'TIME_EVENT', 'WEATHER_EVENT', 'RARE_ENCOUNTER', 'SPECIAL_ITEM', 'QUEST_CHAIN'
);

CREATE TABLE "QuestChain" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "chapter" INTEGER,
  "isMainStory" BOOLEAN NOT NULL DEFAULT false,
  "regionId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuestChain_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "QuestChain_code_key" ON "QuestChain"("code");
CREATE INDEX "QuestChain_regionId_isMainStory_idx" ON "QuestChain"("regionId", "isMainStory");

CREATE TABLE "QuestDefinition" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "storyText" TEXT NOT NULL,
  "type" "QuestType" NOT NULL,
  "regionId" TEXT NOT NULL,
  "recommendedLevel" INTEGER NOT NULL DEFAULT 1,
  "isHidden" BOOLEAN NOT NULL DEFAULT false,
  "isRepeatable" BOOLEAN NOT NULL DEFAULT false,
  "partyEligible" BOOLEAN NOT NULL DEFAULT false,
  "minPartySize" INTEGER NOT NULL DEFAULT 1,
  "maxPartySize" INTEGER NOT NULL DEFAULT 5,
  "discoveryMethod" "DiscoveryMethod" NOT NULL DEFAULT 'NPC_DIALOGUE',
  "discoveryConfig" JSONB NOT NULL DEFAULT '{}',
  "giverNpcId" TEXT,
  "turnInNpcId" TEXT,
  "nextQuestCode" TEXT,
  "abandonable" BOOLEAN NOT NULL DEFAULT true,
  "chainId" TEXT,
  "chainOrder" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QuestDefinition_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuestDefinition_chainId_fkey" FOREIGN KEY ("chainId") REFERENCES "QuestChain"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "QuestDefinition_code_key" ON "QuestDefinition"("code");
CREATE INDEX "QuestDefinition_regionId_type_idx" ON "QuestDefinition"("regionId", "type");
CREATE INDEX "QuestDefinition_chainId_chainOrder_idx" ON "QuestDefinition"("chainId", "chainOrder");

CREATE TABLE "QuestObjective" (
  "id" TEXT NOT NULL,
  "questId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "orderIndex" INTEGER NOT NULL DEFAULT 0,
  "type" "ObjectiveType" NOT NULL,
  "description" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "requiredCount" INTEGER NOT NULL DEFAULT 1,
  "isOptional" BOOLEAN NOT NULL DEFAULT false,
  "isParallel" BOOLEAN NOT NULL DEFAULT false,
  "dependsOnCode" TEXT,
  "conditionConfig" JSONB NOT NULL DEFAULT '{}',
  "branchGroup" TEXT,
  CONSTRAINT "QuestObjective_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuestObjective_questId_fkey" FOREIGN KEY ("questId") REFERENCES "QuestDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "QuestObjective_questId_code_key" ON "QuestObjective"("questId", "code");
CREATE INDEX "QuestObjective_questId_orderIndex_idx" ON "QuestObjective"("questId", "orderIndex");

CREATE TABLE "QuestRequirement" (
  "id" TEXT NOT NULL,
  "questId" TEXT NOT NULL,
  "requirementType" TEXT NOT NULL,
  "requirementKey" TEXT NOT NULL,
  "requirementVal" JSONB NOT NULL DEFAULT '{}',
  CONSTRAINT "QuestRequirement_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuestRequirement_questId_fkey" FOREIGN KEY ("questId") REFERENCES "QuestDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "QuestRequirement_questId_idx" ON "QuestRequirement"("questId");

CREATE TABLE "QuestReward" (
  "id" TEXT NOT NULL,
  "questId" TEXT NOT NULL,
  "branchChoiceId" TEXT,
  "exp" INTEGER NOT NULL DEFAULT 0,
  "gold" INTEGER NOT NULL DEFAULT 0,
  "items" JSONB NOT NULL DEFAULT '[]',
  "storyFlags" JSONB NOT NULL DEFAULT '[]',
  "reputation" JSONB NOT NULL DEFAULT '{}',
  "unlockRegionId" TEXT,
  "isProvisional" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "QuestReward_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuestReward_questId_fkey" FOREIGN KEY ("questId") REFERENCES "QuestDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "QuestReward_questId_branchChoiceId_idx" ON "QuestReward"("questId", "branchChoiceId");

CREATE TABLE "QuestChoice" (
  "id" TEXT NOT NULL,
  "questId" TEXT NOT NULL,
  "choiceCode" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "consequenceText" TEXT NOT NULL,
  "exclusiveGroup" TEXT NOT NULL,
  "setsStoryFlags" JSONB NOT NULL DEFAULT '{}',
  "nextQuestCode" TEXT,
  "reputationDelta" JSONB NOT NULL DEFAULT '{}',
  CONSTRAINT "QuestChoice_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuestChoice_questId_fkey" FOREIGN KEY ("questId") REFERENCES "QuestDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "QuestChoice_questId_choiceCode_key" ON "QuestChoice"("questId", "choiceCode");

CREATE TABLE "PlayerQuest" (
  "id" TEXT NOT NULL,
  "characterId" TEXT NOT NULL,
  "questId" TEXT NOT NULL,
  "status" "PlayerQuestStatus" NOT NULL DEFAULT 'ACTIVE',
  "chosenBranchCode" TEXT,
  "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "resetWindowKey" TEXT,
  CONSTRAINT "PlayerQuest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PlayerQuest_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PlayerQuest_questId_fkey" FOREIGN KEY ("questId") REFERENCES "QuestDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PlayerQuest_characterId_questId_key" ON "PlayerQuest"("characterId", "questId");
CREATE INDEX "PlayerQuest_characterId_status_idx" ON "PlayerQuest"("characterId", "status");

CREATE TABLE "PlayerObjectiveProgress" (
  "id" TEXT NOT NULL,
  "characterId" TEXT NOT NULL,
  "playerQuestId" TEXT NOT NULL,
  "objectiveId" TEXT NOT NULL,
  "currentCount" INTEGER NOT NULL DEFAULT 0,
  "isCompleted" BOOLEAN NOT NULL DEFAULT false,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PlayerObjectiveProgress_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PlayerObjectiveProgress_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PlayerObjectiveProgress_playerQuestId_fkey" FOREIGN KEY ("playerQuestId") REFERENCES "PlayerQuest"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PlayerObjectiveProgress_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "QuestObjective"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PlayerObjectiveProgress_playerQuestId_objectiveId_key" ON "PlayerObjectiveProgress"("playerQuestId", "objectiveId");
CREATE INDEX "PlayerObjectiveProgress_characterId_isCompleted_idx" ON "PlayerObjectiveProgress"("characterId", "isCompleted");

CREATE TABLE "QuestDiscovery" (
  "id" TEXT NOT NULL,
  "characterId" TEXT NOT NULL,
  "questId" TEXT NOT NULL,
  "discoverySource" TEXT NOT NULL,
  "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  CONSTRAINT "QuestDiscovery_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuestDiscovery_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "QuestDiscovery_questId_fkey" FOREIGN KEY ("questId") REFERENCES "QuestDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "QuestDiscovery_characterId_questId_key" ON "QuestDiscovery"("characterId", "questId");
CREATE INDEX "QuestDiscovery_characterId_idx" ON "QuestDiscovery"("characterId");

CREATE TABLE "QuestRewardClaim" (
  "id" TEXT NOT NULL,
  "characterId" TEXT NOT NULL,
  "questId" TEXT NOT NULL,
  "claimKey" TEXT NOT NULL,
  "branchChoiceCode" TEXT,
  "rewardSnapshot" JSONB NOT NULL DEFAULT '{}',
  "claimedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuestRewardClaim_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuestRewardClaim_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "QuestRewardClaim_questId_fkey" FOREIGN KEY ("questId") REFERENCES "QuestDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "QuestRewardClaim_characterId_questId_claimKey_key" ON "QuestRewardClaim"("characterId", "questId", "claimKey");
CREATE INDEX "QuestRewardClaim_characterId_claimedAt_idx" ON "QuestRewardClaim"("characterId", "claimedAt");

CREATE TABLE "PartyQuest" (
  "id" TEXT NOT NULL,
  "partyId" TEXT NOT NULL,
  "questId" TEXT NOT NULL,
  "leaderCharId" TEXT NOT NULL,
  "status" "PlayerQuestStatus" NOT NULL DEFAULT 'ACTIVE',
  "sharedObjectives" JSONB NOT NULL DEFAULT '{}',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PartyQuest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PartyQuest_questId_fkey" FOREIGN KEY ("questId") REFERENCES "QuestDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PartyQuest_partyId_questId_key" ON "PartyQuest"("partyId", "questId");
CREATE INDEX "PartyQuest_partyId_status_idx" ON "PartyQuest"("partyId", "status");

CREATE TABLE "PartyQuestMember" (
  "id" TEXT NOT NULL,
  "partyQuestId" TEXT NOT NULL,
  "characterId" TEXT NOT NULL,
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "contributionScore" INTEGER NOT NULL DEFAULT 0,
  "isEligible" BOOLEAN NOT NULL DEFAULT true,
  "hasClaimedReward" BOOLEAN NOT NULL DEFAULT false,
  "leftAt" TIMESTAMP(3),
  CONSTRAINT "PartyQuestMember_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PartyQuestMember_partyQuestId_fkey" FOREIGN KEY ("partyQuestId") REFERENCES "PartyQuest"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PartyQuestMember_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PartyQuestMember_partyQuestId_characterId_key" ON "PartyQuestMember"("partyQuestId", "characterId");
CREATE INDEX "PartyQuestMember_characterId_idx" ON "PartyQuestMember"("characterId");

CREATE TABLE "WorldState" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "value" JSONB NOT NULL DEFAULT '{}',
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorldState_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WorldState_key_key" ON "WorldState"("key");

CREATE TABLE "PlayerStoryFlag" (
  "id" TEXT NOT NULL,
  "characterId" TEXT NOT NULL,
  "flagKey" TEXT NOT NULL,
  "flagValue" JSONB NOT NULL DEFAULT 'true',
  "sourceQuest" TEXT,
  "setAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PlayerStoryFlag_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PlayerStoryFlag_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PlayerStoryFlag_characterId_flagKey_key" ON "PlayerStoryFlag"("characterId", "flagKey");
CREATE INDEX "PlayerStoryFlag_characterId_idx" ON "PlayerStoryFlag"("characterId");

CREATE TABLE "QuestAuditLog" (
  "id" TEXT NOT NULL,
  "characterId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "questCode" TEXT NOT NULL,
  "payload" JSONB NOT NULL DEFAULT '{}',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuestAuditLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuestAuditLog_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "QuestAuditLog_characterId_createdAt_idx" ON "QuestAuditLog"("characterId", "createdAt");
CREATE INDEX "QuestAuditLog_eventType_createdAt_idx" ON "QuestAuditLog"("eventType", "createdAt");
