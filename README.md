# Multi-Store POS + Inventory (Node.js, Express, React, SQLite)

This is a minimal but functional POS + Inventory system with:

- Node.js + Express backend
- SQLite database
- React + Vite frontend
- Multi-store support (stores, registers)
- POS checkout with tax calculation
- Inventory tracking per store
- TC# generation for each transaction
- Receipt text rendering with customizable templates
- TC# barcode display on the receipt (CODE128)

## Structure

- `server/` – Express API + SQLite
- `client/` – React POS frontend (Vite)

## Getting started

### Backend

```bash
cd server
npm install
npm run dev
# API will run on http://localhost:4000
```

On first run it will:

- Create `server/data/pos.sqlite`
- Create schema
- Seed:
  - Store `001 - Demo Superstore`
  - Register `R1 - Front Register 1`
  - Some sample products
  - A default receipt template

### Frontend

```bash
cd client
npm install
npm run dev
# Vite dev server on http://localhost:5173
# It proxies /api to http://localhost:4000
```

Open `http://localhost:5173`:

1. Enter a cashier name (e.g. `Alice`).
2. Select store/register (defaults to the seeded ones).
3. In the POS screen:
   - Scan/sample barcode like `100000000001` or type and press Enter.
   - Adjust quantities.
   - Choose payment method and click **Checkout**.
4. A receipt is rendered with:
   - Store header/footer from the template.
   - Computed totals.
   - TC# in Walmart-style format.
   - TC# barcode (CODE128) for scanning on returns or lookups.

### Receipt customization

You can customize the store receipt template via the API:

- `GET /api/stores/:storeId/receipt-template`
- `PUT /api/stores/:storeId/receipt-template`

Payload example:

```json
{
  "header": "{{store_name}}\\n{{store_address}}\\nSupport: {{store_phone}}\\n",
  "footer": "Thanks for shopping!\\nTC#: {{tc_number}}\\nDate: {{date}}\\nCashier: {{cashier_name}}\\n",
  "options": {
    "show_tax_breakdown": true
  }
}
```

Supported placeholders in header/footer:

- `{{store_name}}`
- `{{store_address}}`
- `{{store_phone}}`
- `{{tc_number}}`
- `{{total}}`
- `{{subtotal}}`
- `{{tax_total}}`
- `{{date}}`
- `{{cashier_name}}`
- `{{store_code}}`
- `{{register_code}}`

### Notes

- This is a starting point, not a full Walmart production clone:
  - Authentication, roles, refunds, and reporting are intentionally minimal/missing.
  - Payments are simulated (`cash`, `card`, `other`).
- TC# format: `YYYYMMDD-STORECODE-REGCODE-HHMM-SEQ`, where `SEQ` is the transaction ID.

You can extend this with:

- User accounts and roles (cashier, manager, admin)
- Returns/refunds by TC#
- More detailed inventory operations (receiving, PO, shrinkage)
- Hardware integrations (ESC/POS printers, dedicated barcode scanners)