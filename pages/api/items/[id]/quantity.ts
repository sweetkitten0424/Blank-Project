import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const id = String(req.query.id);
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end("Method Not Allowed");
  }
  const { delta, note } = req.body ?? {};
  const qty = parseInt(String(delta ?? "0"), 10);
  if (!Number.isFinite(qty) || qty === 0) return res.status(400).send("Invalid delta");

  try {
    const item = await prisma.item.update({
      where: { id },
      data: { quantity: { increment: qty } },
    });
    await prisma.movement.create({
      data: {
        itemId: id,
        type: qty &gt; 0 ? "IN" : "OUT",
        quantity: Math.abs(qty),
        note: note ? String(note) : null,
        createdBy: "system",
      },
    });
    return res.json({ item });
  } catch (e: any) {
    return res.status(400).send("Update failed");
  }
}