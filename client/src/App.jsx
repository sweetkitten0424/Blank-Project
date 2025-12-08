import React, { useEffect, useMemo, useState } from 'react';
import Barcode from 'react-barcode';

const API_BASE = '/api';

function App() {
  const [cashierName, setCashierName] = useState('');
  const [store, setStore] = useState(null);
  const [register, setRegister] = useState(null);

  if (!cashierName) {
    return <LoginScreen onLogin={setCashierName} />;
  }

  if (!store || !register) {
    return (
      <StoreAndRegisterSelector
        cashierName={cashierName}
        onSelected={(s, r) => {
          setStore(s);
          setRegister(r);
        }}
      />
    );
  }

  return (
    <POSPage
      cashierName={cashierName}
      store={store}
      register={register}
      onReset={() => {
        setStore(null);
        setRegister(null);
      }}
    />
  );
}

function LoginScreen({ onLogin }) {
  const [name, setName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onLogin(trimmed);
  };

  return (
    <div className="app-container">
      <div className="panel">
        <h1>POS Login</h1>
        <form onSubmit={handleSubmit} className="form">
          <label>
            Cashier name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
            />
          </label>
          <button type="submit" className="primary">
            Continue
          </button>
        </form>
      </div>
    </div>
  );
}

function StoreAndRegisterSelector({ cashierName, onSelected }) {
  const [stores, setStores] = useState([]);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [registers, setRegisters] = useState([]);
  const [selectedRegisterId, setSelectedRegisterId] = useState('');
  const [loadingStores, setLoadingStores] = useState(true);
  const [loadingRegisters, setLoadingRegisters] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchStores() {
      try {
        setLoadingStores(true);
        const res = await fetch(`${API_BASE}/stores`);
        const data = await res.json();
        setStores(data);
        if (data.length > 0) {
          setSelectedStoreId(String(data[0].id));
        }
      } catch (err) {
        setError('Failed to load stores');
      } finally {
        setLoadingStores(false);
      }
    }
    fetchStores();
  }, []);

  useEffect(() => {
    async function fetchRegisters(storeId) {
      if (!storeId) return;
      try {
        setLoadingRegisters(true);
        const params = new URLSearchParams({ storeId: String(storeId) });
        const res = await fetch(`${API_BASE}/registers?` + params.toString());
        const data = await res.json();
        setRegisters(data);
        if (data.length > 0) {
          setSelectedRegisterId(String(data[0].id));
        }
      } catch (err) {
        setError('Failed to load registers');
      } finally {
        setLoadingRegisters(false);
      }
    }

    if (selectedStoreId) {
      fetchRegisters(selectedStoreId);
    }
  }, [selectedStoreId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const s = stores.find((st) => String(st.id) === String(selectedStoreId));
    const r = registers.find((reg) => String(reg.id) === String(selectedRegisterId));
    if (!s || !r) return;
    onSelected(s, r);
  };

  return (
    <div className="app-container">
      <div className="panel">
        <h1>Select Store &amp; Register</h1>
        <p>Logged in as: <strong>{cashierName}</strong></p>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit} className="form">
          <label>
            Store
            {loadingStores ? (
              <div>Loading stores...</div>
            ) : (
              <select
                value={selectedStoreId}
                onChange={(e) => setSelectedStoreId(e.target.value)}
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} - {s.name}
                  </option>
                ))}
              </select>
            )}
          </label>

          <label>
            Register
            {loadingRegisters ? (
              <div>Loading registers...</div>
            ) : (
              <select
                value={selectedRegisterId}
                onChange={(e) => setSelectedRegisterId(e.target.value)}
              >
                {registers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} - {r.name}
                  </option>
                ))}
              </select>
            )}
          </label>

          <button type="submit" className="primary">
            Continue to POS
          </button>
        </form>
      </div>
    </div>
  );
}

function POSPage({ cashierName, store, register, onReset }) {
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cartItems, setCartItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [submitting, setSubmitting] = useState(false);
  const [transactionResult, setTransactionResult] = useState(null);
  const [error, setError] = useState('');
  const [inventorySnapshot, setInventorySnapshot] = useState([]);

  useEffect(() => {
    async function loadInventory() {
      try {
        const params = new URLSearchParams({ storeId: String(store.id) });
        const res = await fetch(`${API_BASE}/inventory?` + params.toString());
        const data = await res.json();
        setInventorySnapshot(data);
      } catch (err) {
        // non-critical
      }
    }
    loadInventory();
  }, [store.id]);

  const totals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    for (const item of cartItems) {
      subtotal += item.unitPrice * item.quantity;
      tax += item.taxAmountPerUnit * item.quantity;
    }
    const total = subtotal + tax;
    return {
      subtotal,
      tax,
      total
    };
  }, [cartItems]);

  const handleAddProductToCart = (product) => {
    setCartItems((current) => {
      const existing = current.find((ci) => ci.productId === product.id);
      const taxPerUnit = (product.price * product.tax_rate) / 100;
      if (existing) {
        return current.map((ci) =>
          ci.productId === product.id
            ? { ...ci, quantity: ci.quantity + 1 }
            : ci
        );
      }
      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          unitPrice: product.price,
          quantity: 1,
          taxAmountPerUnit: taxPerUnit,
          sku: product.sku,
          barcode: product.barcode
        }
      ];
    });
  };

  const findInventoryQuantity = (productId) => {
    const row = inventorySnapshot.find((i) => i.product_id === productId);
    return row ? row.quantity : null;
  };

  const handleScan = async (e) => {
    e.preventDefault();
    const input = barcodeInput.trim();
    if (!input) return;

    setError('');
    setBarcodeInput('');

    try {
      const res = await fetch(`${API_BASE}/products/barcode/${encodeURIComponent(input)}`);
      if (res.status === 404) {
        // fallback: search by name or SKU
        const params = new URLSearchParams({ search: input });
        const searchRes = await fetch(`${API_BASE}/products?` + params.toString());
        const results = await searchRes.json();
        if (!Array.isArray(results) || results.length === 0) {
          setError('No matching product found');
          return;
        }
        handleAddProductToCart(results[0]);
        return;
      }

      const product = await res.json();
      handleAddProductToCart(product);
    } catch (err) {
      setError('Failed to look up product');
    }
  };

  const updateQuantity = (productId, delta) => {
    setCartItems((current) => {
      return current
        .map((ci) =>
          ci.productId === productId
            ? { ...ci, quantity: Math.max(0, ci.quantity + delta) }
            : ci
        )
        .filter((ci) => ci.quantity > 0);
    });
  };

  const removeItem = (productId) => {
    setCartItems((current) => current.filter((ci) => ci.productId !== productId));
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      setError('Cart is empty');
      return;
    }
    setSubmitting(true);
    setError('');
    setTransactionResult(null);

    try {
      const payload = {
        storeId: store.id,
        registerId: register.id,
        cashierName,
        paymentMethod,
        items: cartItems.map((ci) => ({
          productId: ci.productId,
          quantity: ci.quantity
        }))
      };

      const res = await fetch(`${API_BASE}/transactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setError(errBody.error || 'Failed to complete transaction');
        return;
      }

      const data = await res.json();
      setTransactionResult(data);
      setCartItems([]);
    } catch (err) {
      setError('Failed to complete transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewSale = () => {
    setTransactionResult(null);
    setCartItems([]);
    setError('');
  };

  return (
    <div className="app-container pos-layout">
      <header className="pos-header">
        <div>
          <h1>POS</h1>
          <div className="pos-header-meta">
            <span>
              Store: {store.code} - {store.name}
            </span>
            <span>
              Register: {register.code} - {register.name}
            </span>
          </div>
        </div>
        <div className="pos-header-right">
          <div>Cashier: <strong>{cashierName}</strong></div>
          <button onClick={onReset}>Change store/register</button>
        </div>
      </header>

      <main className="pos-main">
        <section className="pos-left">
          <form onSubmit={handleScan} className="scan-form">
            <label>
              Scan barcode / type SKU or name
              <input
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Scan barcode here..."
                autoFocus
              />
            </label>
            <button type="submit">Add Item</button>
          </form>

          {error && <div className="error">{error}</div>}

          <div className="cart">
            <h2>Cart</h2>
            {cartItems.length === 0 ? (
              <div className="empty">No items in cart</div>
            ) : (
              <table className="cart-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Tax</th>
                    <th>Total</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {cartItems.map((item) => {
                    const lineSubtotal = item.unitPrice * item.quantity;
                    const lineTax = item.taxAmountPerUnit * item.quantity;
                    const lineTotal = lineSubtotal + lineTax;
                    const invQty = findInventoryQuantity(item.productId);
                    return (
                      <tr key={item.productId}>
                        <td>
                          <div>{item.name}</div>
                          <div className="subtext">
                            SKU: {item.sku} | Barcode: {item.barcode || '—'}
                          </div>
                          {invQty != null && (
                            <div className="subtext">In stock: {invQty}</div>
                          )}
                        </td>
                        <td className="qty-cell">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, -1)}
                          >
                            -
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, 1)}
                          >
                            +
                          </button>
                        </td>
                        <td>{item.unitPrice.toFixed(2)}</td>
                        <td>{lineTax.toFixed(2)}</td>
                        <td>{lineTotal.toFixed(2)}</td>
                        <td>
                          <button
                            type="button"
                            className="link-button"
                            onClick={() => removeItem(item.productId)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section className="pos-right">
          <div className="totals-panel">
            <h2>Totals</h2>
            <div className="totals-row">
              <span>Subtotal</span>
              <span>{totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="totals-row">
              <span>Tax</span>
              <span>{totals.tax.toFixed(2)}</span>
            </div>
            <div className="totals-row total">
              <span>Total</span>
              <span>{totals.total.toFixed(2)}</span>
            </div>

            <label>
              Payment method
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </label>

            <button
              type="button"
              className="primary"
              disabled={submitting || cartItems.length === 0}
              onClick={handleCheckout}
            >
              {submitting ? 'Processing...' : 'Checkout'}
            </button>

            {transactionResult && (
              <button type="button" onClick={handleNewSale}>
                New Sale
              </button>
            )}
          </div>

          {transactionResult && (
            <ReceiptPanel
              transaction={transactionResult.transaction}
              receiptText={transactionResult.receiptText}
            />
          )}
        </section>
      </main>
    </div>
  );
}

function ReceiptPanel({ transaction, receiptText }) {
  return (
    <div className="receipt-panel">
      <h2>Receipt</h2>
      <div className="receipt-box">
        <pre>{receiptText}</pre>
        {transaction.tc_number && (
          <div className="barcode-wrapper">
            <Barcode
              value={transaction.tc_number}
              format="CODE128"
              displayValue
              fontSize={12}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;