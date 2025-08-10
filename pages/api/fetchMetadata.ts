import type { NextApiRequest, NextApiResponse } from "next";

type PlexMetadataResponse = {
  title: string;
  summary: string;
  year: string;
  thumb: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { ratingKey } = req.body;
  if (!ratingKey) {
    return res.status(400).json({ error: "Missing ratingKey" });
  }

  const PLEX_TOKEN = process.env.PLEX_TOKEN;
  if (!PLEX_TOKEN) {
    return res.status(500).json({ error: "PLEX_TOKEN not set in env" });
  }

  try {
    const plexRes = await fetch(
      `https://plex.tv/library/metadata/${encodeURIComponent(
        ratingKey
      )}?X-Plex-Token=${encodeURIComponent(PLEX_TOKEN)}&includeExtras=1`,
      {
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!plexRes.ok) {
      return res.status(plexRes.status).json({ error: "Plex.tv request failed" });
    }

    const data = await plexRes.json();

    // The structure: { MediaContainer: { Metadata: [ { ... } ] } }
    const meta = data?.MediaContainer?.Metadata?.[0];
    if (!meta) {
      return res.status(404).json({ error: "Metadata not found for ratingKey" });
    }

    const title = meta.title || "";
    const summary = meta.summary || "";
    const year = meta.year ? meta.year.toString() : "";
    const thumb = meta.thumb
      ? `https://plex.tv${meta.thumb}?X-Plex-Token=${PLEX_TOKEN}`
      : "";

    const resp: PlexMetadataResponse = { title, summary, year, thumb };
    return res.status(200).json(resp);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Unknown error" });
  }
}