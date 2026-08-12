import { createStore, nextId } from "./store.mjs";

const RATE_CARD = {
  api_call: 0.02,
  storage_gb: 3,
  analytics_export: 1.5
};

function assert(condition, message, statusCode = 400) {
  if (!condition) {
    const error = new Error(message);
    error.statusCode = statusCode;
    throw error;
  }
}

function requireTenant(tenant) {
  assert(tenant, "Tenant not found", 404);
}

function requireUser(user) {
  assert(user, "User not found", 404);
}

export function createPlatform() {
  const store = createStore();

  function createTenant(input) {
    assert(input?.name, "Tenant name is required");
    const tenant = {
      id: nextId(store, "tenant"),
      name: input.name,
      plan: input.plan ?? "growth",
      createdAt: new Date().toISOString()
    };
    store.tenants.push(tenant);
    return tenant;
  }

  function createUser(input) {
    assert(input?.email, "User email is required");
    assert(input?.tenantId, "Tenant id is required");
    assert(input?.role, "User role is required");
    const tenant = store.tenants.find((item) => item.id === input.tenantId);
    requireTenant(tenant);
    const user = {
      id: nextId(store, "user"),
      tenantId: input.tenantId,
      email: input.email,
      role: input.role,
      createdAt: new Date().toISOString()
    };
    store.users.push(user);
    return user;
  }

  function resolveActor(auth) {
    const user = store.users.find((item) => item.id === auth?.userId);
    requireUser(user);
    if (user.role !== "platform_admin") {
      assert(
        user.tenantId === auth?.tenantId,
        "Actor tenant does not match request tenant",
        403
      );
    }
    return user;
  }

  function authorizeTenantAccess(auth, tenantId, allowedRoles = []) {
    const actor = resolveActor(auth);
    if (actor.role === "platform_admin") {
      return actor;
    }
    assert(actor.tenantId === tenantId, "Cross-tenant access denied", 403);
    if (allowedRoles.length > 0) {
      assert(
        allowedRoles.includes(actor.role),
        `Role ${actor.role} is not permitted`,
        403
      );
    }
    return actor;
  }

  function meterUsage(tenantId, type, quantity = 1, metadata = {}) {
    assert(RATE_CARD[type] !== undefined, `Unsupported usage type: ${type}`);
    const event = {
      id: nextId(store, "usage"),
      tenantId,
      type,
      quantity,
      metadata,
      occurredAt: new Date().toISOString()
    };
    store.usageEvents.push(event);
    return event;
  }

  function createRecord(auth, input) {
    assert(input?.tenantId, "Tenant id is required");
    assert(input?.category, "Record category is required");
    const actor = authorizeTenantAccess(auth, input.tenantId, [
      "tenant_admin",
      "analyst"
    ]);
    const record = {
      id: nextId(store, "record"),
      tenantId: input.tenantId,
      category: input.category,
      payload: input.payload ?? {},
      createdBy: actor.id,
      createdAt: new Date().toISOString()
    };
    store.records.push(record);
    meterUsage(input.tenantId, "api_call", 1, { endpoint: "POST /records" });
    return record;
  }

  function listRecords(auth, tenantId) {
    authorizeTenantAccess(auth, tenantId, [
      "tenant_admin",
      "analyst",
      "viewer"
    ]);
    meterUsage(tenantId, "api_call", 1, { endpoint: "GET /records" });
    return store.records.filter((item) => item.tenantId === tenantId);
  }

  function recordUsage(auth, input) {
    assert(input?.tenantId, "Tenant id is required");
    assert(input?.type, "Usage type is required");
    authorizeTenantAccess(auth, input.tenantId, ["tenant_admin", "analyst"]);
    return meterUsage(
      input.tenantId,
      input.type,
      Number(input.quantity ?? 1),
      input.metadata ?? {}
    );
  }

  function getAnalytics(auth, tenantId) {
    authorizeTenantAccess(auth, tenantId, [
      "tenant_admin",
      "analyst",
      "viewer"
    ]);
    const records = store.records.filter((item) => item.tenantId === tenantId);
    const usageEvents = store.usageEvents.filter(
      (item) => item.tenantId === tenantId
    );
    const usageByType = usageEvents.reduce((accumulator, event) => {
      accumulator[event.type] = (accumulator[event.type] ?? 0) + event.quantity;
      return accumulator;
    }, {});
    return {
      tenantId,
      recordCount: records.length,
      categories: records.reduce((accumulator, record) => {
        accumulator[record.category] = (accumulator[record.category] ?? 0) + 1;
        return accumulator;
      }, {}),
      usageByType,
      monthlyEstimate: calculateInvoice(tenantId).total
    };
  }

  function calculateInvoice(tenantId) {
    const lineItems = Object.entries(RATE_CARD).map(([type, unitPrice]) => {
      const quantity = store.usageEvents
        .filter((item) => item.tenantId === tenantId && item.type === type)
        .reduce((sum, item) => sum + item.quantity, 0);
      return {
        type,
        quantity,
        unitPrice,
        subtotal: Number((quantity * unitPrice).toFixed(2))
      };
    });
    const total = Number(
      lineItems.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2)
    );
    return {
      tenantId,
      currency: "USD",
      lineItems,
      total
    };
  }

  function getInvoice(auth, tenantId) {
    authorizeTenantAccess(auth, tenantId, ["tenant_admin", "analyst"]);
    return calculateInvoice(tenantId);
  }

  return {
    createTenant,
    createUser,
    createRecord,
    listRecords,
    recordUsage,
    getAnalytics,
    getInvoice,
    resolveActor,
    authorizeTenantAccess,
    store
  };
}
