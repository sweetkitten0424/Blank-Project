"use client";

import { useEffect, useMemo, useState } from "react";
import ScannerInput from "@/components/ScannerInput";
import { normalizeBarcode, isValidBarcode } from "@/lib/barcode";

type Item = {
  id: string;
  name: string;
  sku?: string | null;
  barcode: string;
  category?: string | null;
  location?: string | null;
  quantity: number;
  cost: number;
  price: number;
  supplier?: string | null;
  notes?: string | null;
};

export default function ItemsPage() {
  const [items, setItems] = useState&lt;Item[]&gt;([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  const filtered = useMemo(() =&gt; {
    const q = query.toLowerCase().trim();
    if (!q) return items;
    return items.filter((i) =&gt;
      [i.name, i.sku ?? "", i.barcode, i.category ?? "", i.location ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [items, query]);

  async function fetchItems() {
    setLoading(true);
    const res = await fetch("/api/items");
    const data = await res.json();
    setItems(data.items);
    setLoading(false);
  }

  useEffect(() =&gt; {
    fetchItems();
  }, []);

  async function onScan(code: string) {
    setError("");
    const clean = normalizeBarcode(code);
    if (!isValidBarcode(clean)) {
      setError("Invalid or unsupported barcode.");
      return;
    }
    // try to find item by barcode
    const existing = items.find((i) =&gt; i.barcode === clean || i.barcode === code);
    if (existing) {
      // increment quantity by 1 as default repeated-scan mode
      const res = await fetch(`/api/items/${existing.id}/quantity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta: 1, note: "Scan increment" }),
      });
      if (res.ok) {
        await fetchItems();
      } else {
        setError("Failed to update quantity.");
      }
      return;
    }
    // create new quick item
    const name = prompt("New item scanned. Enter name:");
    if (!name) return;
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, barcode: clean }),
    });
    if (!res.ok) {
      setError("Failed to create item.");
      return;
    }
    await fetchItems();
  }

  return (
    &lt;main className="container py-6"&gt;
      &lt;div className="mb-4 flex items-center justify-between"&gt;
        &lt;h1 className="text-2xl font-semibold"&gt;Items&lt;/h1&gt;
        &lt;a href="/api/export/items" className="rounded bg-gray-800 px-3 py-2 text-white hover:bg-black"&gt;
          Export CSV
        &lt;/a&gt;
      &lt;/div&gt;

      &lt;div className="grid gap-4 md:grid-cols-3"&gt;
        &lt;div className="md:col-span-2"&gt;
          &lt;div className="mb-3 flex gap-2"&gt;
            &lt;input
              value={query}
              onChange={(e) =&gt; setQuery(e.target.value)}
              placeholder="Search items..."
              className="w-full rounded border bg-white px-3 py-2"
            /&gt;
          &lt;/div&gt;

          &lt;div className="overflow-hidden rounded border bg-white"&gt;
            &lt;table className="min-w-full text-sm"&gt;
              &lt;thead className="bg-gray-100 text-left text-xs uppercase text-gray-600"&gt;
                &lt;tr&gt;
                  &lt;th className="p-2"&gt;Name&lt;/th&gt;
                  &lt;th className="p-2"&gt;SKU&lt;/th&gt;
                  &lt;th className="p-2"&gt;Barcode&lt;/th&gt;
                  &lt;th className="p-2"&gt;Qty&lt;/th&gt;
                  &lt;th className="p-2"&gt;Location&lt;/th&gt;
                &lt;/tr&gt;
              &lt;/thead&gt;
              &lt;tbody&gt;
                {loading ? (
                  &lt;tr&gt;&lt;td className="p-3" colSpan={5}&gt;Loading...&lt;/td&gt;&lt;/tr&gt;
                ) : filtered.length === 0 ? (
                  &lt;tr&gt;&lt;td className="p-3" colSpan={5}&gt;No items&lt;/td&gt;&lt;/tr&gt;
                ) : (
                  filtered.map((i) =&gt; (
                    &lt;tr key={i.id} className="border-t"&gt;
                      &lt;td className="p-2"&gt;{i.name}&lt;/td&gt;
                      &lt;td className="p-2"&gt;{i.sku}&lt;/td&gt;
                      &lt;td className="p-2 font-mono"&gt;{i.barcode}&lt;/td&gt;
                      &lt;td className="p-2"&gt;{i.quantity}&lt;/td&gt;
                      &lt;td className="p-2"&gt;{i.location}&lt;/td&gt;
                    &lt;/tr&gt;
                  ))
                )}
              &lt;/tbody&gt;
            &lt;/table&gt;
          &lt;/div&gt;
        &lt;/div&gt;

        &lt;div className="space-y-3"&gt;
          &lt;div className="rounded border bg-white p-3"&gt;
            &lt;h2 className="mb-2 font-medium"&gt;Scan to Add / Increment&lt;/h2&gt;
            &lt;ScannerInput onSubmit={onScan} /&gt;
            {error ? &lt;p className="mt-2 text-sm text-red-600"&gt;{error}&lt;/p&gt; : null}
          &lt;/div&gt;

          &lt;form
            className="rounded border bg-white p-3 space-y-2"
            onSubmit={async (e) =&gt; {
              e.preventDefault();
              const form = e.currentTarget as HTMLFormElement;
              const fd = new FormData(form);
              const payload: any = {};
              fd.forEach((v, k) =&gt; (payload[k] = v));
              const res = await fetch("/api/items", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              if (res.ok) {
                form.reset();
                fetchItems();
              } else {
                alert("Failed to create item");
              }
            }}
          &gt;
            &lt;h2 className="font-medium"&gt;Create Item&lt;/h2&gt;
            &lt;input name="name" required placeholder="Name" className="w-full rounded border px-3 py-2" /&gt;
            &lt;input name="sku" placeholder="SKU" className="w-full rounded border px-3 py-2" /&gt;
            &lt;input name="barcode" required placeholder="Barcode (UPC/EAN)" className="w-full rounded border px-3 py-2" /&gt;
            &lt;input name="category" placeholder="Category" className="w-full rounded border px-3 py-2" /&gt;
            &lt;input name="location" placeholder="Location" className="w-full rounded border px-3 py-2" /&gt;
            &lt;input name="quantity" type="number" defaultValue={0} className="w-full rounded border px-3 py-2" /&gt;
            &lt;button className="w-full rounded bg-brand-600 px-3 py-2 text-white hover:bg-brand-700"&gt;Create&lt;/button&gt;
          &lt;/form&gt;
        &lt;/div&gt;
      &lt;/div&gt;
    &lt;/main&gt;
  );
}