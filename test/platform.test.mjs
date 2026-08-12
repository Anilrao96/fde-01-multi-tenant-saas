import test from "node:test";
import assert from "node:assert/strict";
import { createPlatform } from "../src/lib/platform.mjs";

test("tenant records are isolated by policy and query scope", () => {
  const platform = createPlatform();
  const alpha = platform.createTenant({ name: "Alpha" });
  const beta = platform.createTenant({ name: "Beta" });

  const alphaAdmin = platform.createUser({
    tenantId: alpha.id,
    email: "admin@alpha.test",
    role: "tenant_admin"
  });

  const betaViewer = platform.createUser({
    tenantId: beta.id,
    email: "viewer@beta.test",
    role: "viewer"
  });

  platform.createRecord(
    { userId: alphaAdmin.id, tenantId: alpha.id },
    {
      tenantId: alpha.id,
      category: "deployments",
      payload: { count: 3 }
    }
  );

  assert.throws(
    () =>
      platform.listRecords(
        { userId: betaViewer.id, tenantId: beta.id },
        alpha.id
      ),
    /Cross-tenant access denied/
  );
});

test("usage-based invoice totals are calculated per tenant", () => {
  const platform = createPlatform();
  const tenant = platform.createTenant({ name: "Gamma" });
  const admin = platform.createUser({
    tenantId: tenant.id,
    email: "admin@gamma.test",
    role: "tenant_admin"
  });

  platform.createRecord(
    { userId: admin.id, tenantId: tenant.id },
    {
      tenantId: tenant.id,
      category: "seats",
      payload: { seats: 12 }
    }
  );

  platform.recordUsage(
    { userId: admin.id, tenantId: tenant.id },
    {
      tenantId: tenant.id,
      type: "storage_gb",
      quantity: 5
    }
  );

  platform.recordUsage(
    { userId: admin.id, tenantId: tenant.id },
    {
      tenantId: tenant.id,
      type: "analytics_export",
      quantity: 2
    }
  );

  const invoice = platform.getInvoice(
    { userId: admin.id, tenantId: tenant.id },
    tenant.id
  );

  assert.equal(invoice.total, 18.02);
});
