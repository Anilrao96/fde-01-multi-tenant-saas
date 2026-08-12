# FDE Project 01: Multi-Tenant SaaS Platform

This repository is a runnable backend MVP for a multi-tenant SaaS platform.

It shows how one product can safely serve many customers at once while still keeping each customer's data isolated, measurable, and billable.

## What this project is

Imagine you sell a platform to several enterprise customers:

- Acme Health
- Globex Retail
- Northwind Logistics

They all use the same application, but they must not see each other's data.

This project models that exact problem:

- each customer is a `tenant`
- each user belongs to one tenant
- every record is tagged with a tenant
- reads and writes are checked against tenant-aware access rules
- usage is tracked per tenant for analytics and billing

This is one of the most common foundations behind enterprise SaaS products.

## Why this matters

This project helps demonstrate the kind of work an FDE is expected to handle in real customer deployments:

- protecting customer data from cross-tenant leakage
- mapping business roles to technical permissions
- giving each customer their own analytics and invoice view
- creating a clean upgrade path to production systems like Postgres RLS, Stripe, and observability tooling

In other words, it is not just "an API." It is the start of a platform that can be sold to multiple customers without breaking enterprise trust.

## What it helps with

If a customer asks:

- "Can our admins create records but our viewers only read them?"
- "Can we see our own product usage separately from other customers?"
- "Can you generate billing from what we consumed?"
- "How do you stop one customer from seeing another customer's data?"

This repository gives a concrete answer to all four.

## What is implemented

- tenant creation
- user creation with roles
- tenant-scoped record creation
- tenant-scoped record listing
- usage event metering
- per-tenant analytics aggregation
- usage-based invoice calculation
- browser-visible root route at `GET /`
- health endpoint at `GET /health`

## Roles in this demo

- `tenant_admin`: can create records, record usage, and view invoices
- `analyst`: can create records, record usage, and view analytics
- `viewer`: can read records and analytics
- `platform_admin`: reserved internal role that can cross tenant boundaries

## Visual overview

```mermaid
flowchart LR
    A["Tenant user sends request"] --> B["HTTP API"]
    B --> C["Auth context from x-user-id + x-tenant-id"]
    C --> D["Tenant access policy check"]
    D --> E["Tenant-scoped domain logic"]
    E --> F["Records store"]
    E --> G["Usage meter"]
    G --> H["Analytics"]
    G --> I["Billing invoice"]
```

## Tenant isolation example

```mermaid
flowchart TD
    A["Acme admin requests Acme records"] --> B["Allowed"]
    C["Globex viewer requests Acme records"] --> D["Rejected: Cross-tenant access denied"]
```

## Example customer story

Northwind Logistics signs up as a tenant.

1. A Northwind admin is created.
2. That admin writes a `customer_usage` record.
3. The platform records usage for analytics exports.
4. A Northwind viewer reads only Northwind's records and analytics.
5. The admin can retrieve a Northwind-only invoice.

That means one customer gets:

- isolated operational data
- isolated reporting
- isolated metering
- isolated billing

without needing a completely separate application deployment.

## Quick start

Start the server:

```powershell
node src/server.mjs
```

Run the live demo in a second terminal:

```powershell
node src/demo.mjs
```

Run tests:

```powershell
node --test
```

The server listens on `http://localhost:3001`.

You can also open:

- `http://localhost:3001/`
- `http://localhost:3001/health`

## API routes

- `GET /`
- `GET /health`
- `POST /tenants`
- `POST /users`
- `POST /records`
- `GET /records?tenantId=<tenant-id>`
- `POST /usage-events`
- `GET /analytics?tenantId=<tenant-id>`
- `GET /billing/invoice?tenantId=<tenant-id>`

Headers used for protected routes:

- `x-user-id`
- `x-tenant-id`

## Example outputs

After running `node src/demo.mjs`, you should see:

- a created tenant
- a created admin and viewer
- a tenant-scoped record
- usage events
- analytics totals
- an invoice with line items and total

For ready-to-use request examples, see [EXAMPLES.md](</C:/FDE Projects/fde-01-multi-tenant-saas/EXAMPLES.md>).

For deeper technical design notes, see [ARCHITECTURE.md](</C:/FDE Projects/fde-01-multi-tenant-saas/ARCHITECTURE.md>).

## Repository structure

- [src/server.mjs](</C:/FDE Projects/fde-01-multi-tenant-saas/src/server.mjs>): HTTP server and route handlers
- [src/lib/platform.mjs](</C:/FDE Projects/fde-01-multi-tenant-saas/src/lib/platform.mjs>): tenant policy, analytics, and billing logic
- [src/lib/store.mjs](</C:/FDE Projects/fde-01-multi-tenant-saas/src/lib/store.mjs>): in-memory data store
- [src/demo.mjs](</C:/FDE Projects/fde-01-multi-tenant-saas/src/demo.mjs>): live walkthrough script
- [test/platform.test.mjs](</C:/FDE Projects/fde-01-multi-tenant-saas/test/platform.test.mjs>): core regression tests

## What a production version would add

- Postgres with native row-level security
- external identity provider integration
- Stripe or contract-backed billing catalogs
- audit logs
- tenant-level quotas
- dashboards and admin UI
- distributed tracing and structured logging

## Why this is a strong FDE portfolio project

It proves you can think beyond CRUD and into enterprise constraints:

- data isolation
- authorization
- customer analytics
- billable usage
- production upgrade seams

That is exactly the kind of framing that makes a project useful in an FDE interview.
