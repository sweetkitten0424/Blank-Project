import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const items = await prisma.item.findMany({
    orderBy: { name: "asc" },
  });

  const header = ["name","sku","barcode","category","location","quantity","cost","price","supplier","notes"];
  const lines = [header.join(",")];
  for (const i of items) {
    const row = [
      i.name,
      i.sku ?? "",
      i.barcode,
      i.category ?? "",
      i.location ?? "",
      String(i.quantity),
      String(i.cost),
      String(i.price),
      i.supplier ?? "",
      (i.notes ?? "").replace(/\\n/g, " "),
    ].map((v) =&gt; `"${String(v).replace(/"/g, '""')}"`);
    lines.push(row.join(","));
  }

  const csv = lines.join("\\n");
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=items.csv");
  res.send(csv);
}