# 🧱 Block Indexer

A simple UTXO-based blockchain indexer built with NestJS + PostgreSQL + Drizzle ORM.  
The app tracks transactions, computes wallet balances, and supports rollback of the blockchain state.

> 📖 For detailed endpoints and examples, see [API_DOCS.md](./API_DOCS.md)

---

## ⚙️ How to Run

### 1. Install dependencies

```bash
cd block-indexer
npm install
```

### 2. Available scripts

| Script                        | Description                                                              |
| ----------------------------- | ------------------------------------------------------------------------ |
| **`npm run stack:up`**        | Starts **db + app** (assumes migrations already applied).                |
| **`npm run stack:init`**      | Starts **db + migrator + app**, applying migrations automatically.       |
| **`npm run stack:init:seed`** | Same as above, plus loads **demo seed data** (recommended).              |
| **`npm run db:reset`**        | Removes DB volume, rebuilds, applies migrations + seed from scratch.     |
| **`npm run dev:db`**          | Runs only the Postgres container (for local dev).                        |
| **`npm run dev:app`**         | Runs the NestJS app locally (hot reload) connected to the Dockerized DB. |
| **`npm run stack:down`**      | Stops and removes all containers.                                        |
| **`npm run db:migrate`**      | Applies migrations manually.                                             |
| **`npm run db:seed`**         | Applies only the seed file manually.                                     |
| **`npm run test:e2e`**        | Initializes the full stack with seed, then runs all e2e tests.           |

---

## 🧩 Development Flow

For fast iteration:

```bash
npm run dev:db     # start DB in Docker
npm run dev:app    # run app locally in dev mode
```

For a clean environment:

```bash
npm run db:reset
```

---

## 🧪 Running Tests

All end-to-end tests are written with **Vitest + Axios**, targeting a live local instance.

```bash
npm run test:e2e
```

This will:

1. Initialize a seeded stack (`stack:init:seed`)
2. Run the full e2e suite (`block-indexer/spec/*.e2e.spec.ts`)
3. Validate blocks, balances, and rollback logic

---

## 🗃️ Seed Data

The stack includes a `seed.sql` file under
`block-indexer/src/db/seed.sql`, which inserts demo transactions and wallet balances for testing (`tx1`–`tx5`, `addr1`–`addr12`).

---

## 🧭 Useful Commands

| Action                       | Command                             |
| ---------------------------- | ----------------------------------- |
| Start stack (db + app)       | `npm run stack:up`                  |
| Start stack w/ seed data     | `npm run stack:init:seed`           |
| Reset DB completely          | `npm run db:reset`                  |
| Run app locally w/ Docker DB | `npm run dev:db && npm run dev:app` |
| Run full e2e suite           | `npm run test:e2e`                  |

---

> 📚 See [API_DOCS.md](./API_DOCS.md) for full endpoint documentation.
