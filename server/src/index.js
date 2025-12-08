const express = require('express');
const cors = require('cors');
const { db, initDb } = require('./db');
const { generateTC } = require('./tcGenerator');
const { renderTextReceipt } = require('./receiptRenderer');

const app = express();
const PORT = process.env.PORT || 4000;

initDb();

app.use(cors());
app.use(express.json());

function getStoreById(storeId) {
  return db.prepare('SELECT * FROM stores WHERE id = ?').get(storeId);
}

function getRegisterById(registerId) {
  return db.prepare('SELECT * FROM registers WHERE id = ?').get(registerId);
}

function getProductById(productId) {
  return db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(productId);
}

// Stores
app.get('/api/stores', (req, res) => {
  const stores = db.prepare('SELECT * FROM stores ORDER BY code').all();
  res.json(stores);
});

// Registers for a store
app.get('/api/registers', (req, res) => {
  const storeId = Number(req.query.storeId);
  if (!storeId) {
    return res.status(400).json({ error: 'storeId is required' });
  }
  const registers = db
    .prepare('SELECT * FROM registers WHERE store_id = ? ORDER BY code')
    .all(storeId);
  res.json(registers);
});

// Products listing/search
app.get('/api/products', (req, res) => {
  const search = (req.query.search || '').trim();
  let products;
  if (search) {
    const like = `%${search}%`;
    products = db
      .prepare(
        'SELECT * FROM products WHERE (name LIKE ? OR sku LIKE ?) AND active = 1 ORDER BY name'
      )
      .all(like, like);
  } else {
    products = db
      .prepare('SELECT * FROM products WHERE active = 1 ORDER BY name')
      .all();
  }
  res.json(products);
});

// Product lookup by barcode
app.get('/api/products/barcode/:barcode', (req, res) => {
  const barcode = req.params.barcode;
  const product = db
    .prepare('SELECT * FROM products WHERE barcode = ? AND active = 1')
    .get(barcode);

  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  res.json(product);
});

// Inventory overview for a store
app.get('/api/inventory', (req, res) => {
  const storeId = Number(req.query.storeId);
  if (!storeId) {
    return res.status(400).json({ error: 'storeId is required' });
  }

  const rows = db
    .prepare(
      `
      SELECT
        i.store_id,
        i.product_id,
        i.quantity,
        p.sku,
        p.barcode,
        p.name,
        p.category,
        p.price
      FROM inventory i
      JOIN products p ON p.id = i.product_id
      WHERE i.store_id = ?
      ORDER BY p.name
    `
    )
    .all(storeId);

  res.json(rows);
});

// Get receipt template for a store
app.get('/api/stores/:storeId/receipt-template', (req, res) => {
  const storeId = Number(req.params.storeId);
  const store = getStoreById(storeId);
  if (!store) {
    return res.status(404).json({ error: 'Store not found' });
  }

  const template = db
    .prepare('SELECT * FROM receipt_templates WHERE store_id = ?')
    .get(storeId);

  if (!template) {
    return res.json({
      store_id: storeId,
      header: '{{store_name}}\n{{store_address}}\n{{store_phone}}\n',
      footer:
        'Thank you for shopping with us!\nTC#: {{tc_number}}\nDate: {{date}}\nCashier: {{cashier_name}}\n',
      options: JSON.stringify({ show_tax_breakdown: true })
    });
  }

  res.json(template);
});

// Update receipt template for a store
app.put('/api/stores/:storeId/receipt-template', (req, res) => {
  const storeId = Number(req.params.storeId);
  const store = getStoreById(storeId);
  if (!store) {
    return res.status(404).json({ error: 'Store not found' });
  }

  const { header, footer, options } = req.body || {};
  if (header == null || footer == null) {
    return res.status(400).json({ error: 'header and footer are required' });
  }

  const existing = db
    .prepare('SELECT id FROM receipt_templates WHERE store_id = ?')
    .get(storeId);

  if (existing) {
    db.prepare(
      'UPDATE receipt_templates SET header = ?, footer = ?, options = ? WHERE store_id = ?'
    ).run(header, footer, options ? JSON.stringify(options) : null, storeId);
  } else {
    db.prepare(
      'INSERT INTO receipt_templates (store_id, header, footer, options) VALUES (?, ?, ?, ?)'
    ).run(storeId, header, footer, options ? JSON.stringify(options) : null);
  }

  const updated = db
    .prepare('SELECT * FROM receipt_templates WHERE store_id = ?')
    .get(storeId);

  res.json(updated);
});

// Create a transaction (checkout)
app.post('/api/transactions', (req, res) => {
  const {
    storeId,
    registerId,
    cashierName,
    items,
    paymentMethod
  } = req.body || {};

  if (!storeId || !registerId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      error: 'storeId, registerId and non-empty items are required'
    });
  }

  if (!paymentMethod) {
    return res.status(400).json({ error: 'paymentMethod is required' });
  }

  const store = getStoreById(storeId);
  if (!store) {
    return res.status(400).json({ error: 'Invalid storeId' });
  }

  const register = getRegisterById(registerId);
  if (!register || register.store_id !== storeId) {
    return res.status(400).json({ error: 'Invalid registerId for store' });
  }

  let subtotal = 0;
  let taxTotal = 0;

  const cartItems = [];

  for (const item of items) {
    const productId = Number(item.productId);
    const quantity = Number(item.quantity);
    if (!productId || !quantity || quantity <= 0) {
      return res.status(400).json({ error: 'Invalid item in items array' });
    }

    const product = getProductById(productId);
    if (!product) {
      return res.status(400).json({ error: `Invalid productId: ${productId}` });
    }

    const unitPrice = product.price;
    const lineTotal = unitPrice * quantity;
    const taxAmount = (lineTotal * product.tax_rate) / 100;

    subtotal += lineTotal;
    taxTotal += taxAmount;

    cartItems.push({
      product,
      quantity,
      unitPrice,
      lineTotal,
      taxAmount
    });
  }

  const total = subtotal + taxTotal;
  const createdAt = new Date().toISOString();

  const insertTransaction = db.prepare(
    `
    INSERT INTO transactions
      (store_id, register_id, cashier_name, subtotal, tax_total, total, payment_method, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `
  );

  const insertItem = db.prepare(
    `
    INSERT INTO transaction_items
      (transaction_id, product_id, quantity, unit_price, line_total, tax_amount)
    VALUES (?, ?, ?, ?, ?, ?)
  `
  );

  const updateInventory = db.prepare(
    `
    UPDATE inventory
    SET quantity = quantity - ?
    WHERE store_id = ? AND product_id = ?
  `
  );

  const txWrapper = db.transaction(() => {
    const info = insertTransaction.run(
      storeId,
      registerId,
      cashierName || '',
      subtotal,
      taxTotal,
      total,
      paymentMethod,
      createdAt
    );
    const transactionId = info.lastInsertRowid;

    const tc = generateTC({
      storeCode: store.code,
      registerCode: register.code,
      transactionId,
      date: new Date(createdAt)
    });

    db.prepare('UPDATE transactions SET tc_number = ? WHERE id = ?').run(
      tc,
      transactionId
    );

    for (const item of cartItems) {
      insertItem.run(
        transactionId,
        item.product.id,
        item.quantity,
        item.unitPrice,
        item.lineTotal,
        item.taxAmount
      );

      updateInventory.run(item.quantity, storeId, item.product.id);
    }

    const receiptText = renderTextReceipt(transactionId);

    const txRow = db
      .prepare('SELECT * FROM transactions WHERE id = ?')
      .get(transactionId);

    const txItems = db
      .prepare(
        `
        SELECT
          ti.*,
          p.name AS product_name,
          p.barcode,
          p.sku
        FROM transaction_items ti
        JOIN products p ON p.id = ti.product_id
        WHERE ti.transaction_id = ?
      `
      )
      .all(transactionId);

    return {
      transaction: txRow,
      items: txItems,
      receiptText
    };
  });

  try {
    const result = txWrapper();
    res.json(result);
  } catch (err) {
    // In a real system you would log this
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});

// Get receipt text for a transaction
app.get('/api/transactions/:id/receipt', (req, res) => {
  const id = Number(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  const txRow = db
    .prepare('SELECT * FROM transactions WHERE id = ?')
    .get(id);

  if (!txRow) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  try {
    const receiptText = renderTextReceipt(id);
    res.json({
      transaction: txRow,
      receiptText
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to render receipt' });
  }
});

// Basic health endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`POS API listening on http://localhost:${PORT}`);
});