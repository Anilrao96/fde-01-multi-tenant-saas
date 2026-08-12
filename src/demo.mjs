const baseUrl = "http://localhost:3001";

const acmeTenant = await request("GET", "/health");
console.log("Health check:", acmeTenant);

const tenant = await request("POST", "/tenants", {
  name: "Northwind Logistics",
  plan: "enterprise"
});
console.log("Created tenant:", tenant);

const admin = await request("POST", "/users", {
  tenantId: tenant.id,
  email: "ops@northwind.example",
  role: "tenant_admin"
});
console.log("Created admin:", admin);

const viewer = await request("POST", "/users", {
  tenantId: tenant.id,
  email: "finance@northwind.example",
  role: "viewer"
});
console.log("Created viewer:", viewer);

const record = await request(
  "POST",
  "/records",
  {
    tenantId: tenant.id,
    category: "customer_usage",
    payload: { seats: 128, environment: "prod" }
  },
  admin
);
console.log("Created record:", record);

const usage = await request(
  "POST",
  "/usage-events",
  {
    tenantId: tenant.id,
    type: "analytics_export",
    quantity: 2,
    metadata: { format: "csv" }
  },
  admin
);
console.log("Recorded usage:", usage);

const records = await request(
  "GET",
  `/records?tenantId=${tenant.id}`,
  undefined,
  viewer
);
console.log("Tenant-scoped records:", records);

const analytics = await request(
  "GET",
  `/analytics?tenantId=${tenant.id}`,
  undefined,
  viewer
);
console.log("Analytics:", analytics);

const invoice = await request(
  "GET",
  `/billing/invoice?tenantId=${tenant.id}`,
  undefined,
  admin
);
console.log("Invoice:", invoice);

async function request(method, path, body, actor) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(actor
        ? {
            "x-user-id": actor.id,
            "x-tenant-id": actor.tenantId
          }
        : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`${response.status}: ${payload.error}`);
  }
  return payload;
}
