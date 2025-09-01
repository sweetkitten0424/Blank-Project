import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { isValidBarcode, normalizeBarcode } from "@/lib/barcode";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    const items = await prisma.item.findMany({
      orderBy: { createdAt: "desc" },
    });
    return res.json({ items });
  }

  if (req.method === "POST") {
    const { name, sku, barcode, category, location, quantity } = req.body ?? {};
    if (!name || !barcode) return res.status(400).send("Missing name or barcode");
    const clean = normalizeBarcode(String(barcode));
    if (!isValidBarcode(clean)) return res.status(400).send("Invalid barcode");

    try {
      const item = await prisma.item.create({
        data: {
          name: String(name),
          sku: sku ? String(sku) : null,
          barcode: clean,
          category: category ? String(category) : null,
          location: location ? String(location) : null,
          quantity: quantity ? parseInt(String(quantity), 10) : 0,
        },
      });
      return res.json({ item });
    } catch (e: any) {
      return res.status(400).send("Error creating item (possibly duplicate barcode or SKU).");
    }
  }

  res.setHeader("Allow", "GET,POST");
  return res.status(405).end("Method Not Allowed");
}