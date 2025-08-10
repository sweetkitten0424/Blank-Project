import type { NextApiRequest, NextApiResponse } from "next";

type TMDBMetadataResponse = {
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

  const { ratingKey, mediaType } = req.body;
  if (!ratingKey || !mediaType) {
    return res.status(400).json({ error: "Missing ratingKey or mediaType" });
  }

  const TMDB_API_KEY = process.env.TMDB_API_KEY;
  if (!TMDB_API_KEY) {
    return res.status(500).json({ error: "TMDB_API_KEY not set in env" });
  }

  try {
    let url = "";
    if (mediaType === "movie") {
      url = `https://api.themoviedb.org/3/movie/${encodeURIComponent(
        ratingKey
      )}?api_key=${TMDB_API_KEY}&language=en-US`;
    } else if (mediaType === "tv") {
      url = `https://api.themoviedb.org/3/tv/${encodeURIComponent(
        ratingKey
      )}?api_key=${TMDB_API_KEY}&language=en-US`;
    } else {
      return res.status(400).json({ error: "mediaType must be 'movie' or 'tv'" });
    }

    const tmdbRes = await fetch(url);
    if (!tmdbRes.ok) {
      return res
        .status(tmdbRes.status)
        .json({ error: "TMDB request failed", details: await tmdbRes.text() });
    }
    const data = await tmdbRes.json();

    let title = "";
    let year = "";
    if (mediaType === "movie") {
      title = data.title || "";
      year = data.release_date ? data.release_date.slice(0, 4) : "";
    } else {
      title = data.name || "";
      year = data.first_air_date ? data.first_air_date.slice(0, 4) : "";
    }
    const summary = data.overview || "";
    const thumb = data.poster_path
      ? `https://image.tmdb.org/t/p/original${data.poster_path}`
      : "";

    const resp: TMDBMetadataResponse = { title, summary, year, thumb };
    return res.status(200).json(resp);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Unknown error" });
  }
}