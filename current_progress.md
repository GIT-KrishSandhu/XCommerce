# X Commerce — Current Progress

**Last updated:** 2026-08-24
**Project phase:** Sprint 4 complete, all UI polished. Ready for Sprint 5 (Vercel deployment and hardening).
**Status:** Safe to resume. No secrets are committed. All 22 automated tests pass.

---

## Product Direction

X Commerce is an agent-native sales desk for a sustainable-gifts merchant. It turns a free-text buyer request into a policy-validated, executable Deal Contract, then binds a Razorpay test payment and produces an append-only audit trail.

Core design rules:

- An LLM may propose but never authorize money, inventory, or fulfillment.
- Every commercial decision is policy-gated and written as an immutable audit event.
- Deal Contracts lock amount, items, policy version, and expiry before payment is opened.
- Revenue growth is measured against a treatment/control baseline and never claimed without measurement.

Full product specification: `docs/X-COMMERCE-PRD.md`

---

## Sprint 0 -- Discovery and Validation (Complete)

- Wrote the full PRD covering Razorpay track requirements, non-goals, API contracts, state transitions, policy rules, security expectations, and risks.
- Chose the delivery stack: Next.js 16 + TypeScript, Supabase PostgreSQL, Drizzle ORM, Razorpay Standard Checkout (test mode), Vercel deployment, Vitest for unit tests.
- Chose OpenRouter.ai as the LLM gateway (free-tier `google/gemini-2.0-flash-lite-preview-02-05:free`).
- Defined the demo scenario: sustainable-gifts merchant, buyer query under budget, approved Deal Contract, Razorpay test payment, and a duplicate-webhook idempotency demonstration.

---

## Sprint 1 -- Transactional Core (Complete)

**Engineering setup:**
- TypeScript Next.js application with strict type checking, lint, and Drizzle migration scripts.
- `.env.example` added; `.env.local` is Git-ignored.
- All required package build scripts configured in `pnpm-workspace.yaml`.

**Domain model:**
- Zod schemas for `BuyerIntent`, `DealContract`, `QuoteRequest`, `AuditEvent`, and `PolicyDecision`.
- Full deal state machine: `DRAFT -> QUOTED -> APPROVED -> ORDER_CREATED -> PAYMENT_PENDING -> PAID -> FULFILLED` plus failure and uncertainty paths.
- Deterministic policy engine with five checks: minimum 15% margin, maximum 10% first-time-buyer discount, HIGH confidence required for next-day delivery, autonomous limit of Rs 5,000, and inventory availability.

**API foundation:**
- Versioned sustainable-gifts catalog (3 SKUs: GIFT-102, GIFT-203, GIFT-307).
- Merchant Capability Card API for an AI buyer agent.
- In-memory commerce store for fast local development.
- `CommerceService` orchestrating intent creation, quote generation, policy evaluation, Deal Contract issuance, and Decision Receipt retrieval.

**Persistence:**
- Drizzle table schemas for `buyer_intents`, `deal_contracts`, `payment_attempts`, `audit_events`, and `growth_interventions`.
- `PostgresCommerceRepository` with full read/write operations for production.
- Repository factory selects Postgres in production or in-memory in development/tests.
- Migration `drizzle/0000_rich_lethal_legion.sql` applied to the `XCommerce-dev` Supabase project.

**Verification at sprint end:** 8 tests across 3 test files; typecheck and build clean.

---

## Sprint 2 -- Razorpay Payment and Recovery (Complete)

- Razorpay server adapter (`src/server/razorpay-client.ts`) with HMAC SHA256 signature verification for both payment confirmation and webhook events. `timingSafeEqual` length-guard is in place to prevent `RangeError` on mismatched buffer sizes.
- `POST /api/v1/deals/:dealId/checkout` creates a Razorpay test order and transitions the deal to `ORDER_CREATED`.
- `POST /api/v1/webhooks/razorpay` validates raw-body HMAC, handles `payment.captured` events, and writes `DUPLICATE_IGNORED` audit events for repeated webhook deliveries (idempotency).
- `POST /api/v1/dev/simulate-webhook` allows local testing and live duplicate-event demonstrations without a deployed webhook URL.

**Verification at sprint end:** 14 tests across 6 test files; typecheck and build clean.

---

## Sprint 3 -- Agentic Selling and Measured Growth (Complete)

- OpenRouter JSON completion client (`src/server/openrouter-client.ts`) with deterministic fallback when the LLM is unavailable.
- Context Curator (`src/server/context-curator.ts`) assembles buyer intent, eligible catalog products, merchant policies, and recent audit events into a structured context packet. Falls back to available inventory when the buyer requests an out-of-vertical category.
- Intent Extractor (`src/server/intent-extractor.ts`) parses a free-text buyer request into a structured `BuyerIntent` via LLM.
- Sales Playbook Engine (`src/server/sales-playbooks.ts`) selects the best playbook (QUALIFY, COMPARE_OPTIONS, RESOLVE_OBJECTION, BUNDLE, RESERVE, or CLOSE) and generates up to 3 policy-checked offer alternatives (Lowest Cost, Best Value, Best Fit).
- Growth Uplift Engine (`src/server/growth-engine.ts`) computes conversion rate, AOV, gross margin, and revenue uplift vs. a seeded control baseline, suitable for live demonstration.
- New API endpoints:
  - `POST /api/v1/deals/recommend` -- end-to-end intent extraction to offer frontier.
  - `GET /api/v1/growth/metrics` -- treatment vs. control group comparison.

**Verification at sprint end:** 22 tests across 8 test files; typecheck and build clean.

---

## Sprint 4 -- UI Components and Razorpay Theme (Complete)

**Components built:**
- `src/components/buyer/BuyerChat.tsx` -- free-text search input with preset demo queries.
- `src/components/buyer/OfferFrontierView.tsx` -- policy-validated offer cards with PASS/FAIL status, pricing, and one-click contract selection.
- `src/components/buyer/CheckoutCard.tsx` -- executable Deal Contract card with live countdown timer, Razorpay Standard Checkout trigger, and payment success confirmation.
- `src/components/merchant/GrowthDashboard.tsx` -- treatment vs. control group metrics with uplift summary.
- `src/components/merchant/DecisionReceiptReplay.tsx` -- append-only audit trail with JSON payload inspection.

**Pages:**
- `src/app/page.tsx` -- main buyer agent tab and merchant growth/replay tab.
- `src/app/merchant/page.tsx` -- dedicated merchant route.

**Theming:**
- Light theme matching Razorpay's brand: solid white cards (`#ffffff`), Razorpay Electric Blue (`#2563eb`), slate black text (`#0f172a`), light gray borders (`#e2e8f0`).
- Razorpay emblem SVG + "Razorpay" wordmark in the header, separated from "X COMMERCE" by a divider.
- The "X" uses the **Unbounded** display font (900 weight) for a strong, distinctive brand mark.
- No emojis, no colored rounded pill badges, no dark mode.

**Verification at sprint end:** 22 tests across 8 test files; typecheck and build clean.

---

## Current State

All planned sprints are complete. The application runs locally, passes all automated tests, and produces a clean production build.

```
pnpm test        -- 22 tests, 8 suites, all passing
pnpm typecheck   -- 0 errors
pnpm build       -- production build succeeds (Next.js 16, Turbopack)
pnpm dev         -- dev server at http://localhost:3000
```

## What Remains (Sprint 5)

- Vercel deployment and environment variable configuration.
- Razorpay Webhook URL registration pointing to the live Vercel URL.
- Optional: Playwright end-to-end tests and GitHub Actions CI.

---

## Important Files

| Area | File(s) |
|---|---|
| Product specification | `docs/X-COMMERCE-PRD.md` |
| Sprint roadmap | `docs/NEXT_SPRINTS.md` |
| Zod schemas | `src/domain/schemas.ts` |
| Commercial policies | `src/domain/policy.ts` |
| Deal state machine | `src/domain/deal-state.ts` |
| Catalog and capability card | `src/domain/catalog.ts`, `src/domain/merchant-capability.ts` |
| Core orchestration | `src/server/commerce-service.ts` |
| LLM gateway | `src/server/openrouter-client.ts` |
| Context Curator | `src/server/context-curator.ts` |
| Intent Extractor | `src/server/intent-extractor.ts` |
| Sales Playbook Engine | `src/server/sales-playbooks.ts` |
| Growth Uplift Engine | `src/server/growth-engine.ts` |
| Razorpay adapter | `src/server/razorpay-client.ts` |
| Postgres repository | `src/server/postgres-commerce-repository.ts` |
| In-memory store | `src/server/memory-store.ts` |
| Database schema | `src/db/schema.ts` |
| Initial migration | `drizzle/0000_rich_lethal_legion.sql` |
| API routes | `src/app/api/v1/` |
| UI components | `src/components/` |
| Tests | `src/**/*.test.ts` |

---

## Credentials and Local Configuration

```bash
cp .env.example .env.local
# then fill in the values listed in .env.example
```

Never commit, paste into chat, or log values from `.env.local`.

Required variables: `DATABASE_URL`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `OPENROUTER_API_KEY`.
