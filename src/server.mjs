import http from "node:http";
import { URL } from "node:url";
import { createPlatform } from "./lib/platform.mjs";

const platform = createPlatform();
const port = Number(process.env.PORT ?? 3001);

bootstrap();

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (request.method === "GET" && url.pathname === "/") {
      return sendJson(response, 200, {
        service: "multi-tenant-saas",
        message: "Service is running",
        docs: {
          health: "/health",
          createTenant: "POST /tenants",
          createUser: "POST /users",
          createRecord: "POST /records",
          listRecords: "GET /records?tenantId=<tenant-id>",
          recordUsage: "POST /usage-events",
          analytics: "GET /analytics?tenantId=<tenant-id>",
          invoice: "GET /billing/invoice?tenantId=<tenant-id>"
        }
      });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return sendJson(response, 200, { ok: true, service: "multi-tenant-saas" });
    }

    if (request.method === "POST" && url.pathname === "/tenants") {
      return sendJson(response, 201, platform.createTenant(await readJson(request)));
    }

    if (request.method === "POST" && url.pathname === "/users") {
      return sendJson(response, 201, platform.createUser(await readJson(request)));
    }

    const auth = {
      userId: request.headers["x-user-id"],
      tenantId: request.headers["x-tenant-id"]
    };

    if (request.method === "POST" && url.pathname === "/records") {
      return sendJson(
        response,
        201,
        platform.createRecord(auth, await readJson(request))
      );
    }

    if (request.method === "GET" && url.pathname === "/records") {
      return sendJson(
        response,
        200,
        platform.listRecords(auth, url.searchParams.get("tenantId"))
      );
    }

    if (request.method === "POST" && url.pathname === "/usage-events") {
      return sendJson(
        response,
        201,
        platform.recordUsage(auth, await readJson(request))
      );
    }

    if (request.method === "GET" && url.pathname === "/analytics") {
      return sendJson(
        response,
        200,
        platform.getAnalytics(auth, url.searchParams.get("tenantId"))
      );
    }

    if (request.method === "GET" && url.pathname === "/billing/invoice") {
      return sendJson(
        response,
        200,
        platform.getInvoice(auth, url.searchParams.get("tenantId"))
      );
    }

    return sendJson(response, 404, { error: "Route not found" });
  } catch (error) {
    return sendJson(response, error.statusCode ?? 500, {
      error: error.message ?? "Unknown error"
    });
  }
});

server.listen(port, () => {
  console.log(`Multi-tenant SaaS service listening on http://localhost:${port}`);
});

function bootstrap() {
  const acme = platform.createTenant({ name: "Acme Health", plan: "enterprise" });
  const globex = platform.createTenant({ name: "Globex Retail", plan: "growth" });

  const acmeAdmin = platform.createUser({
    tenantId: acme.id,
    email: "admin@acme.example",
    role: "tenant_admin"
  });

  const acmeViewer = platform.createUser({
    tenantId: acme.id,
    email: "viewer@acme.example",
    role: "viewer"
  });

  platform.createUser({
    tenantId: globex.id,
    email: "analyst@globex.example",
    role: "analyst"
  });

  platform.createRecord(
    { userId: acmeAdmin.id, tenantId: acme.id },
    {
      tenantId: acme.id,
      category: "deployment",
      payload: { region: "us-east-1", status: "active" }
    }
  );

  platform.recordUsage(
    { userId: acmeAdmin.id, tenantId: acme.id },
    {
      tenantId: acme.id,
      type: "storage_gb",
      quantity: 14
    }
  );

  void acmeViewer;
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    request.on("error", reject);
  });
}

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8"
  });
  response.end(JSON.stringify(body, null, 2));
}
