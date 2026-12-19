# OVA Perfume: CRM API (v1)

Base URL: `https://ovaperfume.com/api/v1`

## Authentication

Every request needs the secret key, in either header:

```
x-api-key: <KEY>
Authorization: Bearer <KEY>
```

- Wrong or missing key: `401 {"error":"Invalid API key"}`.
- Keep the key on your server only. Never put it in a browser page or a public repo.
- To rotate the key, ask the store owner; the old one stops working at once.

Responses are JSON (UTF-8). Dates are ISO 8601 (UTC). Amounts are whole Egyptian pounds (EGP).

## Orders

### `GET /orders`

Orders, **oldest first**, so a CRM can sync forward without gaps.

| Query | Meaning |
|---|---|
| `since` | Only orders created at or after this time, e.g. `2026-12-01T00:00:00Z` |
| `status` | `new`, `confirmed`, `shipped`, `delivered` or `cancelled` |
| `limit` | 1 to 500, default 100 |
| `offset` | For paging, default 0 |

```json
{
  "count": 1, "limit": 100, "offset": 0,
  "orders": [{
    "id": "OVA-10234",
    "created": "2026-12-18T20:11:03.000Z",
    "status": "new",
    "paid": false,
    "customer": { "name": "...", "phone": "01xxxxxxxxx", "address": "...", "area": "...", "city": "...", "notes": "" },
    "items": [{ "id": 17, "name": "...", "ml": 200, "qty": 2, "price": 1200, "box": true }],
    "totals": { "...": "amounts incl. delivery; totals.total is what the customer pays" },
    "payment": { "method": "cod", "from": "", "amount": "", "hasProof": false },
    "extras": { "gift": false, "note": "" },
    "coupon": null
  }]
}
```

`payment.method` is `cod` (cash on delivery), `instapay` or `wallet`. In `items`, `box: true` means the bottle is sold with its box, and `set: true` marks a gift set (its `ml` is then the number of pieces). Delivery is a flat 80 EGP.

Tip for syncing: keep the `created` of the last order you received and ask for `since=<that>`; skip any order id you already have.

### `GET /order?id=<order id>`

One order, same shape as above. `404` if it does not exist.

### `POST /order-status`

```json
{ "id": "OVA-10234", "status": "confirmed", "paid": true }
```

`status` is one of `new`, `confirmed`, `shipped`, `delivered`, `cancelled`. `paid` is optional. Cancelling an order puts its bottles back in stock; un-cancelling takes them again.

## Products and stock

### `GET /products`

Every product with its sizes: `id, name, brand, gender, origin, active, sizes[{ml, price, stock, sale, active}]`.
For gift sets the `ml` value is the number of pieces.

### `GET /stock`

Flat list, one row per product size: `id, name, ml, stock, price, active`.
Only rows with `active: true` are on sale.

### `POST /stock`

Set the stock of one size:

```json
{ "id": 17, "ml": 200, "stock": 25 }
```

## Customers

### `GET /customers`

Grouped by phone number: `phone, name, city, orders, spent, last` (cancelled orders are not counted in `spent`). Up to 1,000, most recent first.

## Errors

| Code | Meaning |
|---|---|
| 401 | Missing or wrong key |
| 404 | Unknown route or order |
| 503 | The API is not switched on yet |

## Quick test

```
curl -H "x-api-key: <KEY>" "https://ovaperfume.com/api/v1/orders?limit=5"
```

Customer names, phones and addresses are personal data: store and use them only as your agreement with the store allows.
