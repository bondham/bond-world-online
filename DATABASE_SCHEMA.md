# BOND WORLD ONLINE — DATABASE SCHEMA (`DATABASE_SCHEMA.md`)

## 1. Preserved Existing Models (`prisma/schema.prisma`)
- `Account`, `Character`, `InventoryItem`, and legacy `QuestProgress` are preserved with full backward compatibility. `Character` is extended with relational links to all Quest Engine V1.0 tables.

## 2. Quest Engine V1.0 Tables & Constraints
| Model | Purpose | Key Unique / Index Constraints |
|---|---|---|
| `QuestChain` | Main & side story quest chains | `@unique(code)`, `@@index([regionId, isMainStory])` |
| `QuestDefinition` | Data-driven quest catalog | `@unique(code)`, `@@index([regionId, type])`, `@@index([chainId, chainOrder])` |
| `QuestObjective` | Multi-objective definitions | `@@unique([questId, code])`, `@@index([questId, orderIndex])` |
| `QuestRequirement` | Structured quest requirements | `@@index([questId])` |
| `QuestReward` | Base & branch-exclusive rewards | `@@index([questId, branchChoiceId])` |
| `QuestChoice` | Branching dialogue choices | `@@unique([questId, choiceCode])` |
| `PlayerQuest` | Persistent per-character quest state | `@@unique([characterId, questId])`, `@@index([characterId, status])` |
| `PlayerObjectiveProgress` | Per-objective progress counter | `@@unique([playerQuestId, objectiveId])` |
| `QuestDiscovery` | Authoritative discovery records | `@@unique([characterId, questId])` |
| `QuestRewardClaim` | Idempotent reward lock | `@@unique([characterId, questId, claimKey])` |
| `PartyQuest` | Authoritative party quest state | `@@unique([partyId, questId])` |
| `PartyQuestMember` | Party contribution & eligibility | `@@unique([partyQuestId, characterId])` |
| `WorldState` | Global clock, weather & events | `@unique(key)` |
| `PlayerStoryFlag` | Persistent moral/story decisions | `@@unique([characterId, flagKey])` |
| `QuestAuditLog` | Security & reward audit trail | `@@index([characterId, createdAt])`, `@@index([eventType, createdAt])` |

## 3. Migration File
- `prisma/migrations/20261229000000_quest_engine_v1/migration.sql`
