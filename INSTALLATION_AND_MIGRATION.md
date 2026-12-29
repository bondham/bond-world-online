# BOND WORLD ONLINE — INSTALLATION & MIGRATION GUIDE

## Prerequisites
- Node.js 22+
- npm 10+
- PostgreSQL 15+ (or Docker via `docker-compose.yml`)

## 1. Install Dependencies
```bash
npm install
```

## 2. Database Setup & Prisma Migration
```bash
cp .env.example .env
# Set DATABASE_URL in .env, then start PostgreSQL:
docker compose up -d postgres

# Generate Prisma Client and apply migration:
npx prisma generate --schema=prisma/schema.prisma
npx prisma migrate deploy --schema=prisma/schema.prisma
```
The SQL migration is located at `prisma/migrations/20261229000000_quest_engine_v1/migration.sql`.

## 3. Run Locally
- **Frontend (Phaser 3 + Vite):** `npm run dev:client` (`http://localhost:5173`)
- **Quest Engine Server:** `npm --workspace=server run dev` (`http://localhost:2567`)

## 4. Run Automated Tests & Typechecks
```bash
npm run test:shared
npm --workspace=server run typecheck
npm --workspace=server run test
npm run typecheck:client
npm run build:client
```
