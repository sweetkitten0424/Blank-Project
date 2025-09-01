"use client";

import { useState } from "react";

export default function ImportExportPage() {
  const [text, setText] = useState("");

  async function uploadCSV() {
    const res = await fetch("/api/import/items", {
      method: "POST",
      headers: { "Content-Type": "text/csv" },
      body: text,
    });
    if (res.ok) {
      alert("Import complete");
    } else {
      alert("Import failed");
    }
  }

  return (
    &lt;main className="container py-6"&gt;
      &lt;h1 className="mb-4 text-2xl font-semibold"&gt;Import / Export&lt;/h1&gt;

      &lt;div className="grid gap-4 md:grid-cols-2"&gt;
        &lt;div className="rounded border bg-white p-3 space-y-2"&gt;
          &lt;h2 className="font-medium"&gt;Export&lt;/h2&gt;
          &lt;a href="/api/export/items" className="rounded bg-gray-800 px-3 py-2 text-white hover:bg-black"&gt;Export Items CSV&lt;/a&gt;
        &lt;/div&gt;

        &lt;div className="rounded border bg-white p-3 space-y-2"&gt;
          &lt;h2 className="font-medium"&gt;Import Items (CSV)&lt;/h2&gt;
          &lt;p className="text-sm text-gray-600"&gt;Columns: name, sku, barcode, category, location, quantity, cost, price, supplier, notes&lt;/p&gt;
          &lt;textarea
            value={text}
            onChange={(e) =&gt; setText(e.target.value)}
            rows={12}
            className="w-full rounded border p-2 font-mono"
            placeholder="Paste CSV here and click Import"
          /&gt;
          &lt;button onClick={uploadCSV} className="rounded bg-brand-600 px-3 py-2 text-white hover:bg-brand-700"&gt;Import&lt;/button&gt;
        &lt;/div&gt;
      &lt;/div&gt;
    &lt;/main&gt;
  );
}