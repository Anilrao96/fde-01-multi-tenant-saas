# Examples

This file shows what using the service looks like in practice.

## Example flow

The normal happy path is:

1. Create a tenant.
2. Create a tenant admin.
3. Create a viewer for the same tenant.
4. Create a record as the admin.
5. Record tenant usage.
6. Read tenant analytics.
7. Read the tenant invoice.

## 1. Create a tenant

```powershell
curl -X POST http://localhost:3001/tenants ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Northwind Logistics\",\"plan\":\"enterprise\"}"
```

Expected shape:

```json
{
  "id": "tenant_0009",
  "name": "Northwind Logistics",
  "plan": "enterprise",
  "createdAt": "2026-08-12T12:32:32.749Z"
}
```

## 2. Create a tenant admin

```powershell
curl -X POST http://localhost:3001/users ^
  -H "Content-Type: application/json" ^
  -d "{\"tenantId\":\"tenant_0009\",\"email\":\"ops@northwind.example\",\"role\":\"tenant_admin\"}"
```

## 3. Create a viewer

```powershell
curl -X POST http://localhost:3001/users ^
  -H "Content-Type: application/json" ^
  -d "{\"tenantId\":\"tenant_0009\",\"email\":\"finance@northwind.example\",\"role\":\"viewer\"}"
```

## 4. Create a tenant-scoped record

```powershell
curl -X POST http://localhost:3001/records ^
  -H "Content-Type: application/json" ^
  -H "x-user-id: user_0010" ^
  -H "x-tenant-id: tenant_0009" ^
  -d "{\"tenantId\":\"tenant_0009\",\"category\":\"customer_usage\",\"payload\":{\"seats\":128,\"environment\":\"prod\"}}"
```

Expected shape:

```json
{
  "id": "record_0012",
  "tenantId": "tenant_0009",
  "category": "customer_usage",
  "payload": {
    "seats": 128,
    "environment": "prod"
  },
  "createdBy": "user_0010",
  "createdAt": "2026-08-12T12:32:32.783Z"
}
```

## 5. Record tenant usage

```powershell
curl -X POST http://localhost:3001/usage-events ^
  -H "Content-Type: application/json" ^
  -H "x-user-id: user_0010" ^
  -H "x-tenant-id: tenant_0009" ^
  -d "{\"tenantId\":\"tenant_0009\",\"type\":\"analytics_export\",\"quantity\":2,\"metadata\":{\"format\":\"csv\"}}"
```

## 6. Read analytics

```powershell
curl "http://localhost:3001/analytics?tenantId=tenant_0009" ^
  -H "x-user-id: user_0011" ^
  -H "x-tenant-id: tenant_0009"
```

Expected shape:

```json
{
  "tenantId": "tenant_0009",
  "recordCount": 1,
  "categories": {
    "customer_usage": 1
  },
  "usageByType": {
    "api_call": 2,
    "analytics_export": 2
  },
  "monthlyEstimate": 3.04
}
```

## 7. Read invoice

```powershell
curl "http://localhost:3001/billing/invoice?tenantId=tenant_0009" ^
  -H "x-user-id: user_0010" ^
  -H "x-tenant-id: tenant_0009"
```

Expected shape:

```json
{
  "tenantId": "tenant_0009",
  "currency": "USD",
  "lineItems": [
    {
      "type": "api_call",
      "quantity": 2,
      "unitPrice": 0.02,
      "subtotal": 0.04
    },
    {
      "type": "storage_gb",
      "quantity": 0,
      "unitPrice": 3,
      "subtotal": 0
    },
    {
      "type": "analytics_export",
      "quantity": 2,
      "unitPrice": 1.5,
      "subtotal": 3
    }
  ],
  "total": 3.04
}
```

## Failure example: cross-tenant access

If a Globex user tries to read Acme records, the platform should reject it.

Expected error:

```json
{
  "error": "Cross-tenant access denied"
}
```

This is the most important safety behavior in the whole project.
