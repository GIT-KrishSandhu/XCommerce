# X Commerce

X Commerce is an agentic sales desk built on top of Razorpay. It converts a free-text buyer request into a policy-validated, executable Deal Contract and then processes a real Razorpay test payment against that locked contract. Every commercial decision is recorded in an immutable audit trail. Revenue improvement is measured against a seeded control baseline rather than claimed without evidence.

This project was built for the Razorpay Buildathon (Project Track).

---

## What the Application Does

A buyer types a natural-language purchase intent (for example, "Find a sustainable birthday gift under Rs 2,500 deliverable tomorrow"). The system:

1. Extracts structured intent from the free-text request using an LLM via OpenRouter.
2. Assembles a context packet containing eligible catalog products and merchant policies.
3. Selects a sales playbook (Compare Options, Bundle, Resolve Objection, etc.) and generates up to three policy-checked offer alternatives.
4. Presents the offer frontier to the buyer. Each offer displays its PASS/FAIL policy status before the buyer can select it.
5. On selection, a Deal Contract is locked with a fixed price, items, fulfillment terms, and a 30-minute expiry.
6. A Razorpay Standard Checkout order is created against the locked contract.
7. On payment capture, the deal state machine transitions through `PAYMENT_PENDING -> PAID -> FULFILLED`. A duplicate webhook delivered by Razorpay is recognized by its idempotency key and produces a `DUPLICATE_IGNORED` audit event instead of a double fulfillment.
8. A merchant dashboard shows treatment vs. control group metrics (conversion rate, AOV, gross margin, revenue uplift) computed from the current session.

The LLM can propose offers, but it cannot authorize money, inventory, or fulfillment. The policy engine is a deterministic gate that runs before any contract is created.

---

## Architecture

### High-Level Component Map

```mermaid
graph TD
    subgraph Browser
        A[Buyer Agent Assistant UI]
        B[Merchant Growth Dashboard UI]
        C[Decision Receipt Replay UI]
    end

    subgraph Next.js API Routes
        D[POST /api/v1/deals/recommend]
        E[POST /api/v1/deals/quote]
        F[POST /api/v1/deals/:dealId/checkout]
        G[POST /api/v1/webhooks/razorpay]
        H[GET  /api/v1/growth/metrics]
        I[GET  /api/v1/deals/:dealId/receipt]
        J[POST /api/v1/dev/simulate-webhook]
    end

    subgraph Server Layer
        K[Intent Extractor]
        L[Context Curator]
        M[Sales Playbook Engine]
        N[Commerce Service]
        O[Policy Engine]
        P[Deal State Machine]
        Q[Razorpay Client]
        R[Growth Uplift Engine]
        S[OpenRouter LLM Client]
    end

    subgraph Storage
        T[Postgres via Supabase]
        U[In-Memory Store - dev/test]
    end

    subgraph External Services
        V[OpenRouter.ai -- LLM Gateway]
        W[Razorpay -- Payment Gateway]
    end

    A --> D
    A --> E
    A --> F
    B --> H
    C --> I
    D --> K --> S --> V
    D --> L
    D --> M --> O
    E --> N --> O --> P
    F --> Q --> W
    G --> Q
    H --> R
    N --> T
    N --> U
    R --> T
```

### Deal State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> QUOTED : quote created, policy passes
    QUOTED --> APPROVED : merchant approval or auto-approve within limit
    APPROVED --> ORDER_CREATED : Razorpay order created
    ORDER_CREATED --> PAYMENT_PENDING : checkout opened
    PAYMENT_PENDING --> PAID : payment.captured webhook received
    PAID --> FULFILLED : fulfillment confirmed
    QUOTED --> EXPIRED : TTL elapsed
    APPROVED --> REJECTED : merchant manual rejection
    PAYMENT_PENDING --> PAYMENT_UNCERTAIN : webhook delayed
    PAYMENT_UNCERTAIN --> RECONCILING : reconciliation triggered
    PAYMENT_PENDING --> PAYMENT_FAILED : payment.failed webhook
    FULFILLED --> [*]
```

### Request Flow for a Buyer Search

```mermaid
sequenceDiagram
    participant Buyer as Buyer UI
    participant API as Next.js API
    participant LLM as OpenRouter LLM
    participant Policy as Policy Engine
    participant DB as Supabase Postgres

    Buyer->>API: POST /api/v1/deals/recommend { rawRequest }
    API->>LLM: Extract structured BuyerIntent from free text
    LLM-->>API: { category, budgetAmount, deliveryDate, sustainableOnly }
    API->>Policy: Filter catalog by budget + category
    API->>LLM: Select playbook + rationale from offer frontier
    LLM-->>API: { selectedPlaybook, rationale }
    API->>Policy: Evaluate each offer against merchant policies
    Policy-->>API: PASS / FAIL per offer with explanation
    API->>DB: Persist BuyerIntent + AuditEvent
    API-->>Buyer: { intent, recommendation { playbook, rationale, offerFrontier } }

    Buyer->>API: POST /api/v1/deals/quote { offerId, items, discountPercent }
    API->>Policy: Re-evaluate policies (authoritative check)
    Policy-->>API: Decision record
    API->>DB: Write DealContract + PolicyDecision + AuditEvent
    API-->>Buyer: { deal } -- locked contract with 30-min expiry

    Buyer->>API: POST /api/v1/deals/:dealId/checkout
    API->>DB: Transition deal to ORDER_CREATED
    API->>Razorpay: Create order (amount, currency, receipt)
    Razorpay-->>API: { orderId }
    API-->>Buyer: { providerOrderId, razorpayKeyId, totalAmount }
    Buyer->>Razorpay: Open Standard Checkout modal
    Razorpay-->>API: POST /api/v1/webhooks/razorpay (payment.captured)
    API->>API: Verify HMAC-SHA256 signature
    API->>DB: Check idempotency key -- write PAID or DUPLICATE_IGNORED
    API->>DB: Transition deal PAID -> FULFILLED
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript (strict mode) |
| Validation | Zod |
| ORM | Drizzle ORM |
| Database | PostgreSQL via Supabase |
| LLM Gateway | OpenRouter.ai (free-tier `google/gemini-2.0-flash-lite-preview-02-05:free`) |
| Payment Gateway | Razorpay Standard Checkout (test mode) |
| Styling | Vanilla CSS with Inter + Unbounded Google Fonts |
| Testing | Vitest |
| Package Manager | pnpm |
| Target Deployment | Vercel |

---

## Project Structure

```
src/
  app/
    api/v1/
      deals/
        quote/route.ts             -- create a Deal Contract from a selected offer
        recommend/route.ts         -- end-to-end intent extraction to offer frontier
        [dealId]/checkout/route.ts -- create Razorpay order for a deal
        [dealId]/receipt/route.ts  -- fetch audit trail for a deal
      dev/
        simulate-webhook/route.ts  -- local webhook simulation for testing
      growth/
        metrics/route.ts           -- treatment vs. control group metrics
      intents/route.ts             -- create a raw buyer intent
      webhooks/
        razorpay/route.ts          -- HMAC-verified Razorpay webhook handler
    globals.css
    layout.tsx
    page.tsx                       -- main application (buyer + merchant tabs)
    merchant/page.tsx              -- dedicated merchant route

  components/
    buyer/
      BuyerChat.tsx                -- free-text search input
      OfferFrontierView.tsx        -- policy-validated offer cards
      CheckoutCard.tsx             -- executable contract + Razorpay checkout trigger
    merchant/
      GrowthDashboard.tsx          -- treatment vs. control metrics
      DecisionReceiptReplay.tsx    -- append-only audit event log

  domain/
    catalog.ts                     -- seeded sustainable-gifts catalog
    deal-state.ts                  -- deal state machine and transition guards
    merchant-capability.ts         -- Merchant Capability Card for AI buyers
    policy.ts                      -- deterministic merchant policy engine
    schemas.ts                     -- Zod schemas for all domain types

  server/
    commerce-container.ts          -- repository factory (Postgres or in-memory)
    commerce-repository.ts         -- repository interface
    commerce-service.ts            -- core orchestration service
    context-curator.ts             -- assembles LLM context packets
    growth-engine.ts               -- revenue uplift computation
    intent-extractor.ts            -- LLM-based intent parsing
    llm-config.ts                  -- OpenRouter configuration
    memory-store.ts                -- in-memory store for dev and tests
    openrouter-client.ts           -- OpenRouter JSON completion client
    postgres-commerce-repository.ts -- Postgres repository implementation
    razorpay-client.ts             -- Razorpay order creation + HMAC verification
    sales-playbooks.ts             -- playbook selection + offer frontier generator

  db/
    schema.ts                      -- Drizzle table definitions

drizzle/
  0000_rich_lethal_legion.sql      -- initial migration

docs/
  X-COMMERCE-PRD.md                -- full product requirements document
  NEXT_SPRINTS.md                  -- sprint roadmap and resumption guide
```

---

## Running Locally

### Prerequisites

- Node.js 18 or later
- pnpm 8 or later (`npm install -g pnpm`)
- A Supabase project with a PostgreSQL connection string
- A Razorpay account with test-mode keys
- An OpenRouter account with an API key

### Step 1 -- Clone and Install

```bash
git clone <your-repo-url>
cd razorpay-buildathon
pnpm install
```

### Step 2 -- Configure Environment Variables

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in the following values:

```env
# PostgreSQL connection string from your Supabase project settings
DATABASE_URL=postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres

# Razorpay test-mode keys from the Razorpay Dashboard
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...

# OpenRouter API key from openrouter.ai/keys
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_MODEL=google/gemini-2.0-flash-lite-preview-02-05:free
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1

# Local development URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Never commit `.env.local`. It is listed in `.gitignore`.

### Step 3 -- Apply the Database Migration

```bash
pnpm drizzle-kit push
```

This applies the Drizzle schema to your Supabase database. Run this once on a fresh database. If the tables already exist from a previous run, this is a no-op.

### Step 4 -- Run the Development Server

```bash
pnpm dev
```

Open `http://localhost:3000` in your browser.

The Buyer Agent Assistant tab is the main demo entry point. The Merchant Growth and Replay tab shows the treatment/control metrics and audit trail.

### Step 5 -- Test Locally Without a Deployed Webhook URL

Razorpay webhook delivery requires a public HTTPS URL. For local testing, the application includes a simulation endpoint:

```bash
curl -X POST http://localhost:3000/api/v1/dev/simulate-webhook \
  -H "Content-Type: application/json" \
  -d '{"dealId": "<deal-id>", "event": "payment.captured"}'
```

The Buyer UI also exposes a "Demo Graceful Failure: Send Duplicate Webhook" button after a payment is completed, which calls this endpoint twice to demonstrate idempotency handling.

### Running Tests

```bash
pnpm test        # run all Vitest unit tests (22 tests, 8 suites)
pnpm typecheck   # TypeScript strict check (0 errors expected)
pnpm lint        # ESLint
pnpm build       # production build verification
```

---

## Merchant Policies (Deterministic Rules)

The policy engine runs server-side and is not subject to LLM override. All five rules must pass for a Deal Contract to be issued:

| Rule | Threshold |
|---|---|
| Minimum gross margin after discount | 15% |
| Maximum first-time buyer discount | 10% |
| Next-day delivery confidence required | HIGH |
| Autonomous transaction limit | Rs 5,000 |
| Inventory availability | In stock or reserved |

---

## API Reference

| Method | Path | Description |
|---|---|---|
| GET | /api/health | Health check |
| GET | /api/v1/agent/merchant-capability | Merchant Capability Card for AI buyers |
| GET | /api/v1/agent/catalog | Seeded product catalog |
| POST | /api/v1/intents | Create a structured buyer intent |
| POST | /api/v1/deals/recommend | Extract intent and generate offer frontier |
| POST | /api/v1/deals/quote | Create an approved Deal Contract |
| GET | /api/v1/deals/:dealId/receipt | Fetch the audit trail for a deal |
| POST | /api/v1/deals/:dealId/checkout | Create a Razorpay order for a deal |
| POST | /api/v1/webhooks/razorpay | HMAC-verified Razorpay event handler |
| GET | /api/v1/growth/metrics | Treatment vs. control group revenue metrics |
| POST | /api/v1/dev/simulate-webhook | Simulate a Razorpay webhook for local testing |

---

## Security Notes

- Webhook signatures are verified using HMAC-SHA256 with a `timingSafeEqual` comparison. A length guard prevents `RangeError` on mismatched buffer sizes before the comparison runs.
- Webhook idempotency keys are stored in the audit log. A repeated event produces a `DUPLICATE_IGNORED` record instead of a second fulfillment.
- The autonomous deal approval limit is Rs 5,000. Deals above this amount transition to a `REJECTED` state and require explicit merchant approval, which is not yet wired to a UI.
- All secrets are server-only. No Razorpay key secret or webhook secret is exposed to the browser.
- The `DATABASE_URL` is only read on the server and is never included in the Next.js client bundle.

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes (production) | PostgreSQL connection string. If absent, the app uses an in-memory store (dev/test only). |
| `RAZORPAY_KEY_ID` | Yes | Public Razorpay key. Safe to send to the browser for Standard Checkout. |
| `RAZORPAY_KEY_SECRET` | Yes | Private Razorpay key. Server-only. |
| `RAZORPAY_WEBHOOK_SECRET` | Yes | Webhook HMAC signing secret from the Razorpay Dashboard. |
| `OPENROUTER_API_KEY` | Yes | OpenRouter API key. Server-only. |
| `OPENROUTER_MODEL` | No | Model identifier. Defaults to `google/gemini-2.0-flash-lite-preview-02-05:free`. |
| `OPENROUTER_BASE_URL` | No | OpenRouter base URL. Defaults to `https://openrouter.ai/api/v1`. |
| `NEXT_PUBLIC_APP_URL` | No | Public app URL used for webhook registration. Defaults to `http://localhost:3000`. |

---

## Catalog (Demo Products)

| SKU | Product | Price | Fulfillment Confidence |
|---|---|---|---|
| GIFT-102 | Hand-poured Soy Candle Gift Set | Rs 1,899 | HIGH |
| GIFT-203 | Artisan Tea and Bamboo Tumbler Bundle | Rs 2,299 | HIGH |
| GIFT-307 | Upcycled Desk Planter Kit | Rs 1,499 | MEDIUM |

The GIFT-307 planter kit has MEDIUM delivery confidence and will fail the next-day delivery policy check, which is intentional for demonstrating FAIL states in the offer frontier.
