"use client";

import { useEffect, useState } from "react";
import ScannerInput from "@/components/ScannerInput";
import { normalizeBarcode, isValidBarcode } from "@/lib/barcode";

type Movement = {
  id: string;
  itemId: string;
  type: "IN" | "OUT";
  quantity: number;
  note?: string | null;
  createdAt: string;
  createdBy: string;
  item: { name: string; barcode: string };
};

export default function MovementsPage() {
  const [recent, setRecent] = useState&lt;Movement[]&gt;([]);
  const [mode, setMode] = useState&lt;"IN" | "OUT"&gt;("IN");
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  async function fetchRecent() {
    const res = await fetch("/api/movements?limit=20");
    const data = await res.json();
    setRecent(data.movements);
  }

  useEffect(() =&gt; {
    fetchRecent();
  }, []);

  async function onScan(code: string) {
    setError("");
    const clean = normalizeBarcode(code);
    if (!isValidBarcode(clean)) {
      setError("Invalid or unsupported barcode.");
      return;
    }
    const res = await fetch("/api/movements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode: clean, type: mode, quantity: qty, note }),
    });
    if (!res.ok) {
      const txt = await res.text();
      setError(txt || "Failed to record movement.");
      return;
    }
    setNote("");
    setQty(1);
    fetchRecent();
  }

  return (
    &lt;main className="container py-6"&gt;
      &lt;h1 className="mb-4 text-2xl font-semibold"&gt;Inventory Movements&lt;/h1&gt;

      &lt;div className="grid gap-4 md:grid-cols-3"&gt;
        &lt;div className="space-y-3"&gt;
          &lt;div className="rounded border bg-white p-3 space-y-2"&gt;
            &lt;div className="flex items-center gap-2"&gt;
              &lt;label className="text-sm text-gray-700"&gt;Mode&lt;/label&gt;
              &lt;select
                value={mode}
                onChange={(e) =&gt; setMode(e.target.value as any)}
                className="rounded border px-2 py-1"
              &gt;
                &lt;option value="IN"&gt;Stock In&lt;/option&gt;
                &lt;option value="OUT"&gt;Stock Out&lt;/option&gt;
              &lt;/select&gt;
            &lt;/div&gt;
            &lt;div className="flex items-center gap-2"&gt;
              &lt;label className="text-sm text-gray-700"&gt;Quantity&lt;/label&gt;
              &lt;input
                type="number"
                value={qty}
                onChange={(e) =&gt; setQty(parseInt(e.target.value || "1", 10))}
                className="w-24 rounded border px-2 py-1"
              /&gt;
            &lt;/div&gt;
            &lt;input
              value={note}
              onChange={(e) =&gt; setNote(e.target.value)}
              placeholder="Note (optional)"
              className="w-full rounded border px-3 py-2"
            /&gt;
            &lt;ScannerInput onSubmit={onScan} label="Scan barcode" /&gt;
            {error ? &lt;p className="text-sm text-red-600"&gt;{error}&lt;/p&gt; : null}
          &lt;/div&gt;
        &lt;/div&gt;

        &lt;div className="md:col-span-2"&gt;
          &lt;div className="overflow-hidden rounded border bg-white"&gt;
            &lt;table className="min-w-full text-sm"&gt;
              &lt;thead className="bg-gray-100 text-left text-xs uppercase text-gray-600"&gt;
                &lt;tr&gt;
                  &lt;th className="p-2"&gt;When&lt;/th&gt;
                  &lt;th className="p-2"&gt;Item&lt;/th&gt;
                  &lt;th className="p-2"&gt;Barcode&lt;/th&gt;
                  &lt;th className="p-2"&gt;Type&lt;/th&gt;
                  &lt;th className="p-2"&gt;Qty&lt;/th&gt;
                  &lt;th className="p-2"&gt;Note&lt;/th&gt;
                &lt;/tr&gt;
              &lt;/thead&gt;
              &lt;tbody&gt;
                {recent.length === 0 ? (
                  &lt;tr&gt;&lt;td className="p-3" colSpan={6}&gt;No movements&lt;/td&gt;&lt;/tr&gt;
                ) : (
                  recent.map((m) =&gt; (
                    &lt;tr key={m.id} className="border-t"&gt;
                      &lt;td className="p-2"&gt;{new Date(m.createdAt).toLocaleString()}&lt;/td&gt;
                      &lt;td className="p-2"&gt;{m.item.name}&lt;/td&gt;
                      &lt;td className="p-2 font-mono"&gt;{m.item.barcode}&lt;/td&gt;
                      &lt;td className="p-2"&gt;{m.type}&lt;/td&gt;
                      &lt;td className="p-2"&gt;{m.quantity}&lt;/td&gt;
                      &lt;td className="p-2"&gt;{m.note}&lt;/td&gt;
                    &lt;/tr&gt;
                  ))
                )}
              &lt;/tbody&gt;
            &lt;/table&gt;
          &lt;/div&gt;
        &lt;/div&gt;
      &lt;/div&gt;
    &lt;/main&gt;
  );
}