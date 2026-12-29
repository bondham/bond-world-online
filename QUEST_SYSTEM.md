# BOND WORLD ONLINE — QUEST SYSTEM ARCHITECTURE (`QUEST_SYSTEM.md`)

## 1. 10-Module Server-Authoritative Architecture (`server/src/quest/`)
1. **`QuestEngine.ts`**: Unified facade wiring all modules and executing the authoritative event pipeline (`dispatchGameEvent`).
2. **`QuestManager.ts`**: Lifecycle management (accept, abandon, claim, disconnect/reconnect restoration, seamless region travel).
3. **`QuestDiscovery.ts`**: Server-validated discovery engine (NPC dialogue, monuments, ancient books, hidden notes, secret caves, ruins, statues, puzzles, time-of-day, weather, special items, quest chains). Never exposes undiscovered hidden quests.
4. **`QuestProgress.ts`**: Multi-objective processor supporting all 14 objective types (`TALK_TO_NPC`, `KILL_MONSTER`, `COLLECT_ITEM`, `INTERACT_OBJECT`, `EXPLORE_AREA`, `DISCOVER_LOCATION`, `DEFEAT_BOSS`, `DELIVER_ITEM`, `SOLVE_PUZZLE`, `CRAFT_ITEM`, `ACTIVATE_MECHANISM`, `SURVIVE_DURATION`, `PARTY_OBJECTIVE`, `CHOOSE_BRANCH`) with sequential, parallel, dependent, optional, conditional, and branching rules.
5. **`QuestValidator.ts`**: Server authority guard—rejects any event lacking `serverIssued === true`, enforces character ownership, prerequisites, structured requirements, and per-character rate limits.
6. **`QuestReward.ts`**: Transaction-safe, idempotent reward claims using unique `(characterId, questCode, claimKey)` locks and mutually exclusive branch validation.
7. **`QuestChain.ts`**: Main/side quest chains, persistent `PlayerStoryFlag` decision history, reputation deltas, and dynamic NPC dialogue resolution.
8. **`QuestParty.ts`**: Configurable 2–5 player parties and 5–20 world boss raids with leader-accepted quests, shared objective sync, individual contribution scoring, leave/late-join eligibility rules, and safe reward distribution.
9. **`QuestWorldState.ts`**: Authoritative day/night clock (`DAWN`/`DAY`/`DUSK`/`NIGHT`), weather (`CLEAR`/`RAIN`/`FOG`/`SNOW`/`SANDSTORM`/`ECLIPSE`), world events, and multi-phase boss encounter state machine.
10. **`QuestScheduler.ts`**: Repeatable reset window keys (`once`, `daily:YYYY-MM-DD`, `weekly:YYYY-Www`, `event:YYYY-MM`).

## 2. Security & Anti-Cheat Model
- **Server Authority**: Clients can only send request intents (`quest:accept`, `quest:choice`, `quest:claim`, `party:*`, `world:travel`) to `WorldQuestRoom`.
- **Forgery Rejection**: Any client attempt to send `quest:force_complete`, `quest:set_progress`, `quest:grant_reward`, or untrusted events (`serverIssued !== true`) is rejected with `FORBIDDEN_CLIENT_MUTATION` and recorded in `QuestAuditLog`.
- **Idempotency**: Duplicate reward claims are blocked by both status check and the unique `QuestRewardClaim` lock inside a transaction.
