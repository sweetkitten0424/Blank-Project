import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { normalizeBarcode, isValidBarcode } from "@/lib/barcode";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    const limit = parseInt(String(req.query.limit ?? "50"), 10);
    const movements = await prisma.movement.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { item: { select: { name: true, barcode: true } } },
    });
    return res.json({ movements });
  }

  if (req.method === "POST") {
    const { barcode, type, quantity, note } = req.body ?? {};
    if (!barcode || !type || !quantity) return res.status(400).send("Missing fields");
    const clean = normalizeBarcode(String(barcode));
    if (!isValidBarcode(clean)) return res.status(400).send("Invalid barcode");
    const qty = parseInt(String(quantity), 10);
    if (!Number.isFinite(qty) || qty &lt;= 0) return res.status(400).send("Invalid quantity");
    if (type !== "IN" && type !== "OUT") return res.status(400).send("Invalid type");

    const item = await prisma.item.findUnique({ where: { barcode: clean } });
    if (!item) return res.status(404).send("Item not found for barcode");

    const delta = type === "IN" ? qty : -qty;

    const updated = await prisma.$transaction(async (tx) =&gt; {
      const updatedItem = await tx.item.update({
        where: { id: item.id },
        data: { quantity: { increment: delta } },
      });
      await tx.movement.create({
        data: {
          itemId: item.id,
          type,
          quantity: qty,
          note: note ? String(note) : null,
          createdBy: "system",
        },
      });
      return updatedItem;
    });

    return res.json({ item: updated });
  }

  res.setHeader("Allow", "GET,POST");
  return res.status(405).end("Method Not Allowed");
}