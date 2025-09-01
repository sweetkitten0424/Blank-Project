import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { parse } from "csv-parse/sync";
import { isValidBarcode, normalizeBarcode } from "@/lib/barcode";

export const config = {
  api: {
    bodyParser: false,
  },
};

async function readBody(req: NextApiRequest) {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end("Method Not Allowed");
  }

  const body = await readBody(req);
  const records = parse(body, {
    columns: true,
    skip_empty_lines: true,
    bom: true,
    trim: true,
  }) as any[];

  let created = 0;
  let updated = 0;

  for (const r of records) {
    const name = r.name?.toString() ?? "";
    const barcodeRaw = r.barcode?.toString() ?? "";
    if (!name || !barcodeRaw) continue;
    const clean = normalizeBarcode(barcodeRaw);
    if (!isValidBarcode(clean)) continue;

    const data = {
      name,
      sku: r.sku?.toString() || null,
      barcode: clean,
      category: r.category?.toString() || null,
      location: r.location?.toString() || null,
      quantity: r.quantity ? parseInt(String(r.quantity), 10) : 0,
      cost: r.cost ? Number(r.cost) : 0,
      price: r.price ? Number(r.price) : 0,
      supplier: r.supplier?.toString() || null,
      notes: r.notes?.toString() || null,
    };

    const existing = await prisma.item.findUnique({ where: { barcode: clean } });
    if (existing) {
      await prisma.item.update({ where: { barcode: clean }, data });
      updated++;
    } else {
      await prisma.item.create({ data });
      created++;
    }
  }

  res.json({ created, updated });
}