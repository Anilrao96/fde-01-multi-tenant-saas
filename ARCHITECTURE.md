# Architecture

## Intent

This project models the backend core of a shared SaaS platform where many enterprise customers use the same product instance, but each customer must stay strictly isolated.

The architecture focuses on four concerns:

- tenant isolation
- role-aware access control
- per-tenant analytics
- usage-based billing

## System view

```mermaid
flowchart TD
    A["Client request"] --> B["HTTP server"]
    B --> C["Auth context from headers"]
    C --> D["Policy enforcement"]
    D --> E["Platform domain service"]
    E --> F["Tenant-scoped records"]
    E --> G["Usage events"]
    G --> H["Analytics output"]
    G --> I["Invoice calculation"]
```

## Components

- `src/server.mjs`: HTTP routing, request parsing, and response handling
- `src/lib/platform.mjs`: business rules for tenants, users, records, analytics, and invoices
- `src/lib/store.mjs`: in-memory persistence
- `src/demo.mjs`: end-to-end walkthrough
- `test/platform.test.mjs`: regression checks for isolation and billing behavior

## Request flow

1. The API receives a request.
2. The server extracts `x-user-id` and `x-tenant-id`.
3. The platform resolves the acting user.
4. The platform checks that the user belongs to the tenant or is a `platform_admin`.
5. The requested action runs with tenant-scoped data access.
6. Usage is metered where appropriate.
7. Analytics and billing are derived from those tenant-scoped usage events.

## Sequence example

```mermaid
sequenceDiagram
    participant U as Tenant Admin
    participant S as Server
    participant P as Platform Service
    participant R as Records Store
    participant M as Usage Meter

    U->>S: POST /records
    S->>P: createRecord(auth, payload)
    P->>P: authorizeTenantAccess()
    P->>R: save tenant-scoped record
    P->>M: meter api_call usage
    P-->>S: created record
    S-->>U: 201 response
```

## Row-level security strategy

This MVP uses application-layer row-level security:

- every user has a `tenantId`
- every record has a `tenantId`
- protected read and write operations require tenant context
- the platform rejects cross-tenant access by default

This is the critical rule:

```text
tenant A users can only operate on tenant A data
tenant B users can only operate on tenant B data
only platform_admin can cross tenant boundaries
```

## Why this helps

This design gives enterprise customers confidence that:

- their data is isolated from other customers
- internal roles can be scoped safely
- invoices are traceable back to usage events
- analytics are based only on their own activity

## Billing model

Invoices are derived from a small transparent rate card:

- `api_call`: $0.02 each
- `storage_gb`: $3.00 each
- `analytics_export`: $1.50 each

This keeps the billing logic easy to inspect in code and easy to verify in tests.

## Production upgrade path

A real deployment would usually evolve this architecture like this:

```mermaid
flowchart LR
    A["Current MVP"] --> B["Postgres for durable storage"]
    B --> C["Native Postgres RLS policies"]
    C --> D["External IdP claims"]
    D --> E["Audit logs and tracing"]
    E --> F["Stripe or contract billing service"]
```

## Tradeoffs

- in-memory storage makes the demo easy to run but does not persist data
- application-enforced RLS is simpler to explain but weaker than database-native RLS
- analytics are computed on demand instead of through a warehouse or streaming pipeline
- billing is deterministic and testable, but not yet contract-aware for discounts, credits, tax, or revenue recognition
