import type { NextApiRequest, NextApiResponse } from "next";
import dbConnect from "../../../lib/mongodb";
import type { IEmbed } from "../../../models/Embed";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  await dbConnect();
  // Import model AFTER DB connect to avoid hot-reload model overwrite errors
  const EmbedModel = require("../../../models/Embed").default as import("mongoose").Model<IEmbed>;

  if (req.method === "GET") {
    try {
      const embeds = await EmbedModel.find().sort({ createdAt: -1 }).lean();
      res.status(200).json(embeds);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch embeds" });
    }
    return;
  }

  if (req.method === "POST") {
    try {
      const {
        vidSrcUrl,
        ratingKey,
        mediaType,
        title,
        summary,
        year,
        thumb,
      } = req.body;

      if (
        !vidSrcUrl ||
        !ratingKey ||
        !mediaType ||
        !title ||
        !summary ||
        !year ||
        !thumb
      ) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const embed = await EmbedModel.create({
        vidSrcUrl,
        ratingKey,
        mediaType,
        title,
        summary,
        year,
        thumb,
      });

      res.status(201).json(embed);
    } catch (err) {
      res.status(500).json({ error: "Failed to save embed" });
    }
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
}