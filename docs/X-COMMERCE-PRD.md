# X Commerce — Product Requirements Document

**Version:** 0.1 (Sprint 0)  
**Status:** Draft  
**Owner:** X Commerce team  
**Track:** Razorpay Buildathon — AI Growth & Agentic Commerce

## 1. Product summary

X Commerce is an agent-native sales desk that converts a buyer agent's request into a verified, merchant-approved **Deal Contract**. The contract locks the products, price, delivery promise, applicable commercial policy, and expiry period. A Razorpay test-mode payment is created only for that contract.

The product gives merchants a safe way to sell to AI buyers without delegating financial authority to an LLM. It uses AI for intent understanding and sales guidance; deterministic services enforce commercial rules, payment state, and fulfillment safety.

> **Pitch:** X Commerce turns AI shopping conversations into executable, policy-protected, payment-bound deal contracts.

## 2. Problem

AI buyers can express complex purchase intent, but merchants lack a trustworthy way to transact with them end-to-end. A generic chat assistant is insufficient because it can hallucinate availability, invent discounts, make untraceable decisions, or mishandle payment retries.

Merchants need a system that can:

- understand an agent's goals and constraints;
- apply useful sales tactics without manipulating the buyer or violating its stated goals;
- create a commercially valid offer within merchant-defined limits;
- complete a Razorpay test-mode payment safely; and
- explain and replay every money-related decision.

## 3. Goals

### Primary goals

1. Demonstrate an end-to-end buyer-agent-to-merchant purchase using Razorpay test mode.
2. Make every offer, payment, and recovery decision explainable, bounded, and auditable.
3. Demonstrate agent-native selling: structured discovery, comparison, objection handling, and utility-improving bundles.
4. Keep LLM context bounded; databases and event logs remain the source of truth.
5. Show one payment or inventory failure handled gracefully and without duplicate fulfillment.
6. Measure whether agent-led selling improves merchant revenue quality: conversion, average order value, and contribution margin.

### Success criteria for the demo

- A buyer agent completes a payment for an approved, unexpired Deal Contract.
- The merchant dashboard displays the complete Decision Receipt for that transaction.
- A deliberately duplicated webhook is safely ignored via idempotency.
- The system can explain why an invalid offer was rejected by policy.
- An evaluator can replay the transaction lifecycle in under one minute.
- The dashboard distinguishes a sales recommendation's predicted incremental value from observed results; it never claims revenue growth without a baseline.

## 4. Non-goals (MVP)

- A live multi-merchant marketplace.
- Real delivery-partner integrations.
- Automated refunds, chargebacks, or payouts.
- Open-ended agent-to-agent negotiation.
- Training a proprietary recommendation or forecasting model.
- Production credential handling or actual-money transactions.

## 5. Target users

### Merchant operator

Wants higher conversion and larger basket value without sacrificing margin, policy compliance, or trust.

### Buyer agent

Acts on behalf of a human principal. It needs structured facts, transparent trade-offs, predictable interfaces, and a way to execute an approved purchase.

### Demo evaluator

Needs to see agentic differentiation, Razorpay payment integration, rigorous engineering controls, and graceful failure recovery.

## 6. Demonstration scenario

**Merchant:** a sustainable gifts store with curated, locally fulfilled products.  
**Buyer request:** “Find a sustainable birthday gift under ₹2,500, deliverable tomorrow, with a gift message.”

### Happy path

1. Buyer sends its intent to X Commerce.
2. The system extracts constraints and retrieves only eligible products and fulfillment facts.
3. The sales playbook selects `COMPARE_OPTIONS` and presents up to three policy-valid choices: lowest cost, best fit, and best value.
4. Buyer selects the best-value option; the Deal Composer creates a priced bundle.
5. The Policy Gate validates inventory, minimum margin, discount eligibility, delivery confidence, and transaction limit.
6. X Commerce issues a short-lived Deal Contract and Razorpay test-mode order tied to `deal_id`.
7. Buyer completes payment.
8. Verified payment transitions the deal to `PAID`, and a single fulfillment record is created.
9. The dashboard displays a Decision Receipt.

### Failure path

1. Razorpay sends the same payment webhook twice (or the demo invokes a duplicate event).
2. The Payment Orchestrator checks the event ID/idempotency key and processes the first event only.
3. The second event is recorded as `DUPLICATE_IGNORED`; no second fulfillment is created.
4. Transaction replay explains the recovery action.

## 7. Product principles

1. **Financial truth is deterministic.** An LLM may propose; it cannot authorize, charge, or fulfill.
2. **Buyer goals dominate persuasion.** Sales tactics reduce uncertainty and decision effort; they do not use misleading urgency, false social proof, or hidden trade-offs.
3. **Evidence precedes assertions.** Product, inventory, pricing, and delivery claims must link to stored facts.
4. **One deal, one truth.** Payment and fulfillment bind to a versioned Deal Contract.
5. **Uncertainty is explicit.** If data is unavailable or ambiguous, the system asks, reserves, reconciles, or escalates—never guesses.
6. **Events are replayable.** Every material state transition is appended to the audit log.

## 8. Functional requirements

### FR-1: Buyer intent and constraint extraction

The system shall accept a natural-language buyer request and produce a structured `BuyerIntent` containing at least budget, currency, product category, delivery requirement, and optional preferences.

- Unknown required facts are marked `MISSING`; the agent asks at most one high-value clarification at a time.
- The original request is stored, but the model receives a compact structured summary in future calls.

### FR-2: Agent-native sales playbooks

The Sales Strategist shall select exactly one playbook per turn:

- `QUALIFY` — resolve a decision-changing missing constraint.
- `COMPARE_OPTIONS` — present a maximum of three policy-valid alternatives.
- `RESOLVE_OBJECTION` — prove or address a specific buyer constraint.
- `BUNDLE` — add a complementary item only when utility improves and budget/policy still pass.
- `RESERVE` — create a truthful, time-bounded stock/price hold.
- `CLOSE` — present an executable Deal Contract.

Each choice records its input facts, selected playbook, and rationale in the audit trail.

### FR-3: Offer frontier

The system shall generate a compact frontier of valid offers where relevant:

- lowest cost;
- best fit for preferences;
- fastest delivery; and/or
- best overall value.

Each offer must show total price, included items, delivery promise, policy status, and an explanation of the trade-off. No false reference prices or fabricated scarcity may be used.

### FR-3A: Growth loop and intervention measurement

The system shall treat every sales intervention as a measurable hypothesis, rather than assuming that an upsell or discount creates growth.

- Each bundle, cross-sell, reservation, and recovery offer records a `growth_intervention_id`, target segment/intent, expected change, and expected contribution margin.
- The dashboard reports funnel metrics: qualified-intent rate, offer acceptance rate, checkout conversion, average order value (AOV), gross contribution margin, and revenue per qualified session.
- The demo shall support a deterministic holdout/control mode: comparable seeded buyer sessions receive either the base offer or the X Commerce recommendation. The dashboard displays observed uplift versus the control baseline.
- An intervention is blocked when expected margin is negative, a policy fails, or its configured budget/cap is exhausted.
- Growth language in the product must be framed as **measured uplift** or **validated opportunity**, not guaranteed revenue.

### FR-3B: Agent-readable merchant catalog and capability card

The system shall expose an agent-readable catalog endpoint and merchant capability card. The card describes supported currency, checkout capability, product schema, delivery/returns facts, promotion constraints, and required inputs for purchase.

- Product records must contain stable SKU, price, stock state, delivery confidence, evidence/attributes, and catalog version.
- The API must provide structured data first; human-oriented product prose is optional enrichment.
- The merchant can be discovered and evaluated by an AI buyer without scraping the dashboard.

### FR-4: Policy-as-code gate

The system shall enforce deterministic merchant policies before a Deal Contract can be issued.

MVP policies:

- Discount must not cause margin to fall below 15%.
- First-time buyer discount may not exceed 10%.
- Next-day delivery may only be promised with `HIGH` fulfillment confidence.
- Deals above ₹5,000 require a merchant approval state.
- All selected inventory must be available or explicitly reserved.

The gate must return machine-readable pass/fail decisions and human-readable explanations.

### FR-5: Deal Contract

The system shall issue an immutable, versioned Deal Contract after a policy pass. It expires after a configurable period (MVP: 15 minutes).

```json
{
  "deal_id": "deal_x7k29",
  "buyer_intent_id": "intent_92a",
  "catalog_version": "catalog_2026_08_23_01",
  "items": [{"sku": "GIFT-102", "quantity": 1}],
  "total_amount": 219900,
  "currency": "INR",
  "fulfillment_promise": {"date": "2026-08-24", "confidence": "HIGH"},
  "policy_version": "policy_v1",
  "expires_at": "2026-08-23T16:30:00Z",
  "status": "APPROVED"
}
```

Amounts are stored in the smallest currency unit. A changed quantity, price, stock state, or expired contract requires a new deal version.

### FR-6: Razorpay payment orchestration

The system shall create a Razorpay test-mode order only for an `APPROVED` and unexpired contract.

- Store `deal_id` in Razorpay order metadata/notes.
- Persist Razorpay order ID, payment ID, and webhook event ID.
- Use idempotency keys for order creation and event handling.
- Verify payment through trusted backend/webhook data before fulfillment.
- Never treat frontend payment success as final payment confirmation.

### FR-6A: Conversational in-app checkout

After a buyer selects a deal, the buyer interface shall render an in-conversation checkout card containing the locked items, amount, expiry, delivery promise, and a Razorpay test-mode pay action. Returning from checkout must restore the same `deal_id` and surface the verified payment state in the conversation.

### FR-7: Payment state machine

The payment lifecycle shall be explicit:

```text
DRAFT → QUOTED → APPROVED → ORDER_CREATED → PAYMENT_PENDING → PAID → FULFILLED
                       ├── EXPIRED
                       ├── REJECTED
                       └── PAYMENT_UNCERTAIN → RECONCILING → PAID | PAYMENT_FAILED
```

Duplicate events must append an audit record but must not repeat a financial or fulfillment side effect.

### FR-8: Decision Receipt and replay

The merchant dashboard shall display a Decision Receipt with:

- buyer intent and extracted constraints;
- catalog and fulfillment facts used;
- selected sales playbook and offer alternatives;
- policy checks and outcome;
- final Deal Contract version;
- Razorpay order/payment lifecycle; and
- all recovery or approval actions.

The dashboard shall offer a chronological replay view reconstructed from stored events.

### FR-9: Context management

Each LLM call shall receive a bounded `Context Packet`, assembled by the Context Curator, containing only:

- current structured buyer intent;
- relevant eligible products (maximum configured count);
- applicable policies;
- active Deal Contract/payment state; and
- compact summaries of relevant prior decisions.

The event store/database is authoritative. Full conversation history and whole-catalog prompts are prohibited in production flows.

## 9. System architecture

```text
Buyer Agent / Demo Buyer UI
          │
          ▼
       API Gateway
          │
          ├── Intent & Constraint Extractor (LLM)
          ├── Context Curator
          ├── Catalog and Fulfillment Service
          ├── Sales Playbook Engine (LLM-assisted)
          ├── Deal Composer (LLM-assisted)
          ├── Policy Gate (deterministic)
          ├── Deal Contract Service
          ├── Razorpay Adapter and Webhook Handler
          ├── Fulfillment Service (deterministic)
          └── Event Store / Decision Receipt Service
```

### Suggested technology choices

- Next.js for buyer simulation and merchant dashboard.
- TypeScript backend using Fastify or NestJS.
- PostgreSQL for transactional state and event records.
- Shared Zod schemas for API and data validation.
- Razorpay Node SDK in test mode.
- Vitest for unit/integration tests and Playwright for end-to-end tests.

## 10. Data and API contracts

Core types: `BuyerIntent`, `OfferProposal`, `PolicyDecision`, `DealContract`, `PaymentAttempt`, `FulfillmentOrder`, and `AuditEvent`.

Every resource must include a stable ID, creation timestamp, status, and correlation ID. `deal_id` is the primary trace key across logs, database records, Razorpay metadata, and UI.

Suggested API endpoints:

```text
POST /v1/intents
POST /v1/sessions/:sessionId/next
GET  /v1/agent/merchant-capability
GET  /v1/agent/catalog?intentId=:intentId
GET  /v1/deals/:dealId
POST /v1/deals/:dealId/checkout
POST /v1/webhooks/razorpay
GET  /v1/deals/:dealId/receipt
GET  /v1/deals/:dealId/replay
```

## 11. UX requirements

### Buyer interface

- Conversational input plus a structured “requirements understood” card.
- At most three comparable offers.
- Transparent price, delivery, policy, and evidence labels.
- A “Why this?” explanation for each recommendation.
- An in-conversation checkout card only after deal selection, with the locked deal amount, expiry, and Razorpay test-mode payment action.

### Merchant dashboard

- Deal queue with current state and value.
- Policy rule configuration/visibility (static configuration is acceptable in MVP).
- Growth dashboard showing treatment/control sessions, conversion, AOV, contribution margin, and observed uplift.
- Decision Receipt timeline.
- Failure simulation action for duplicate webhook or expired deal.
- Replay view with side effects clearly marked.

## 12. Security and reliability requirements

- Razorpay secrets are environment variables; never expose them in browser code or version control.
- Verify webhook signature before processing production-style webhook payloads.
- Validate every API request with shared schemas.
- Enforce server-side authorization boundaries between AI proposal and payment execution.
- Use database transactions/outbox pattern or equivalent durable handling for payment-to-fulfillment transitions.
- Apply idempotency to order creation, payment event processing, and fulfillment creation.
- Redact personal data from application logs where possible.

## 13. Acceptance criteria

### Happy-path acceptance

- Given a valid buyer request, the system produces structured intent and up to three valid offers.
- Given an AI buyer reads the merchant capability card and catalog endpoint, it can identify purchasable products and required checkout inputs without consuming the human dashboard.
- Given a selected offer, the policy gate shows every applied rule and creates an approved Deal Contract only after all required rules pass.
- Given an approved, unexpired contract, the system creates a Razorpay test-mode order associated with the exact deal amount.
- Given a verified successful payment, exactly one fulfillment record is created.
- Given seeded treatment/control sessions, the growth dashboard calculates observed conversion, AOV, contribution-margin, and revenue-per-qualified-session uplift against its baseline.
- The Decision Receipt exposes the full transaction timeline.

### Failure-path acceptance

- Given an expired contract, checkout creation is rejected with a clear recovery action.
- Given a duplicated webhook event, the second invocation produces no additional fulfillment or state-changing payment side effect.
- Given a rejected policy rule, the system displays the failing rule and required remediation.

### Quality acceptance

- Policy engine unit tests cover pass/fail boundary cases.
- API contract tests validate the Deal Contract and webhook payload handling.
- A Playwright end-to-end test covers happy path and duplicate-webhook path.
- CI blocks merge/deploy when linting, type checking, or tests fail.

## 14. Delivery plan

### Sprint 0 — Discovery and validation

- Approve this PRD and wireframes.
- Create schema definitions and state transition diagram.
- Set up repository, environment strategy, CI, and test fixtures.
- Run short technical spikes for Razorpay test order creation and webhook verification.

### Sprint 1 — Safe transactional core

- Catalog fixture and fulfillment-confidence model.
- Deal Contract persistence and policy gate.
- Event log and state machine.
- Dashboard skeleton.
- Agent-readable merchant capability card and catalog endpoint.

### Sprint 2 — Payment and recovery

- Razorpay test-mode order/checkout integration.
- Webhook verification and idempotency.
- Fulfillment creation and duplicate-webhook demo.
- Integration tests.

### Sprint 3 — Agent-native selling

- Intent extraction and Context Packets.
- Playbook selection and offer frontier.
- Evidence-based explanations and bundle logic.
- Buyer experience.
- Growth-intervention ledger and seeded treatment/control measurement dashboard.

### Sprint 4 — Audit and demo hardening

- Decision Receipt and replay.
- Failure simulation controls.
- End-to-end test coverage, load-free demo rehearsal, deployment, and pitch polish.

## 15. Prioritized backlog

| Priority | Story | Definition of done |
|---|---|---|
| P0 | As a merchant, I can define discount, margin, delivery, and approval rules. | Policy results are deterministic and tested. |
| P0 | As a buyer agent, I can receive a validated Deal Contract. | Contract is versioned, expiring, and policy-backed. |
| P0 | As a buyer agent, I can read merchant products and transaction capabilities. | Versioned catalog and capability card are exposed through structured endpoints. |
| P0 | As a buyer, I can pay a selected deal with Razorpay test mode. | Backend creates linked order and verifies result. |
| P0 | As a merchant, I am protected from duplicate payment events. | Duplicate event never creates a second fulfillment. |
| P0 | As an evaluator, I can see why each money action occurred. | Decision Receipt is complete and readable. |
| P1 | As a buyer agent, I can compare transparent trade-offs. | Maximum three valid options with evidence. |
| P1 | As a merchant, I can offer a compliant bundle. | Bundle improves stated utility and passes policies. |
| P1 | As a merchant, I can measure the result of agent-led selling. | Dashboard compares seeded treatment and control funnel outcomes without overstating causality. |
| P1 | As an evaluator, I can replay a deal. | Timeline rebuilds from audit events. |
| P2 | As a merchant, I can approve high-value deals manually. | Approval action gates order creation. |
| P2 | As a buyer agent, I receive state-aware follow-up. | Expiring reservation/reconciliation event is machine readable. |

## 16. Risks and mitigations

| Risk | Mitigation |
|---|---|
| LLM proposes invalid claims or prices | Treat all output as a draft; policy and catalog services validate every field. |
| Razorpay integration takes longer than expected | Implement test-mode order creation early in Sprint 0; retain a mock adapter for local tests. |
| Scope expands into a marketplace | Preserve one merchant, one vertical, one buyer journey for the MVP. |
| Long context causes cost or inconsistency | Use Context Packets and event summaries; retrieve facts by IDs. |
| Demo payment/webhook is unreliable | Maintain a deterministic webhook fixture and an explicit duplicate-event simulator. |
| Sales tactics look manipulative | Only use truthful evidence, explicit buyer constraints, and transparent options. |

## 17. Open decisions

1. Confirm the merchant vertical: sustainable gifts is recommended for the demo.
2. LLM Provider/Gateway: OpenRouter.ai selected for accessing free-tier models (e.g. `google/gemini-2.0-flash-lite-preview-02-05:free`).
3. Decide whether merchant policies are editable in the dashboard or seeded configuration for MVP.
4. Confirm whether a Razorpay-hosted checkout UI or a simplified payment simulation is preferred after test order creation.
5. Define the deployment target and environment separation: local, preview, demo/production.
