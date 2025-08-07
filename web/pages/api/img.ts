import type { NextApiRequest, NextApiResponse } from "next";
import axios from "axios";

// GET /api/img?path=/library/metadata/12345/thumb
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const plexHost = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, "") || "http://localhost:5000";
  const plexBase = plexHost.replace(/^http(s?):\/\//, "http$1://");
  const plexToken = process.env.PLEX_TOKEN; // not available on client, so only works if proxying via backend

  const { path } = req.query;
  if (!path || typeof path !== "string") {
    res.status(400).end("Missing path");
    return;
  }

  try {
    const imgUrl = `${plexBase}${path}${plexToken ? `?X-Plex-Token=${plexToken}` : ""}`;
    const response = await axios.get(imgUrl, {
      responseType: "arraybuffer",
    });
    res.setHeader("Content-Type", response.headers["content-type"] || "image/jpeg");
    res.status(200).send(Buffer.from(response.data, "binary"));
  } catch (err) {
    res.status(404).end("Image not found");
  }
}