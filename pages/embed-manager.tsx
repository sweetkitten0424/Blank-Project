import React, { useState, useEffect } from "react";

type Embed = {
  _id?: string;
  vidSrcUrl: string;
  ratingKey: string;
  mediaType: "movie" | "tv";
  title: string;
  summary: string;
  year: string;
  thumb: string;
  createdAt?: string;
};

export default function EmbedManager() {
  const [vidSrcUrl, setVidSrcUrl] = useState("");
  const [ratingKey, setRatingKey] = useState("");
  const [mediaType, setMediaType] = useState<"movie" | "tv">("movie");
  const [embeds, setEmbeds] = useState<Embed[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load embeds from DB on mount
  useEffect(() => {
    fetch("/api/embeds")
      .then((res) => res.json())
      .then((data) => setEmbeds(data))
      .catch(() => setEmbeds([]));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!vidSrcUrl.startsWith("https://vidsrc.xyz")) {
      setError("Please enter a valid vidsrc.xyz URL.");
      setLoading(false);
      return;
    }
    if (!ratingKey) {
      setError("Please enter a TMDB ID (ratingKey).");
      setLoading(false);
      return;
    }
    if (!mediaType) {
      setError("Please select a media type.");
      setLoading(false);
      return;
    }

    try {
      // Step 1: Fetch metadata from TMDB
      const metaRes = await fetch("/api/fetchMetadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ratingKey, mediaType }),
      });
      if (!metaRes.ok) {
        throw new Error("Failed to fetch metadata. Check your ratingKey and media type.");
      }
      const meta = await metaRes.json();
      // Step 2: Save to MongoDB
      const embedPayload = {
        vidSrcUrl,
        ratingKey,
        mediaType,
        title: meta.title,
        summary: meta.summary,
        year: meta.year?.toString() || "",
        thumb: meta.thumb,
      };
      const saveRes = await fetch("/api/embeds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(embedPayload),
      });
      if (!saveRes.ok) {
        throw new Error("Failed to save embed to database.");
      }
      const saved = await saveRes.json();
      setEmbeds([saved, ...embeds]);
      setVidSrcUrl("");
      setRatingKey("");
    } catch (err: any) {
      setError(err.message || "Unknown error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-3xl md:text-4xl font-extrabold mb-8 text-[#e50914] tracking-tight drop-shadow-lg pt-2">
        Embed Manager
      </h1>
      <form
        onSubmit={handleSubmit}
        className="bg-[#222] rounded-lg p-6 mb-9 flex flex-col gap-4 max-w-xl shadow-2xl mx-auto"
      >
        <label className="flex flex-col gap-2 font-semibold">
          vidsrc.xyz URL:
          <input
            className="rounded bg-[#181818] px-4 py-2 text-white placeholder-gray-400 border border-[#333] focus:outline-none focus:ring-2 focus:ring-[#e50914] transition"
            type="url"
            required
            placeholder="https://vidsrc.xyz/embed/movie/12345"
            value={vidSrcUrl}
            onChange={e => setVidSrcUrl(e.target.value)}
          />
        </label>

        <label className="flex flex-col gap-2 font-semibold">
          TMDB ID:
          <input
            className="rounded bg-[#181818] px-4 py-2 text-white placeholder-gray-400 border border-[#333] focus:outline-none focus:ring-2 focus:ring-[#e50914] transition"
            type="text"
            required
            placeholder="e.g. 603 (for The Matrix)"
            value={ratingKey}
            onChange={e => setRatingKey(e.target.value)}
          />
        </label>

        <label className="flex flex-col gap-2 font-semibold">
          Media Type:
          <select
            className="rounded bg-[#181818] px-4 py-2 text-white border border-[#333] focus:outline-none focus:ring-2 focus:ring-[#e50914] transition"
            value={mediaType}
            onChange={e => setMediaType(e.target.value as "movie" | "tv")}
          >
            <option value="movie">Movie</option>
            <option value="tv">TV Show</option>
          </select>
        </label>

        <button
          type="submit"
          className="bg-[#e50914] hover:bg-[#b0060f] text-white font-bold rounded py-3 mt-2 transition duration-200 shadow-lg active:scale-95"
          disabled={loading}
        >
          {loading ? "Adding..." : "Add Embed"}
        </button>
        {error && (
          <p className="text-red-500 font-medium mt-2">{error}</p>
        )}
        <p className="mt-2 text-gray-400 text-xs">
          TMDB API key must be set in <span className="font-mono">.env.local</span> as <span className="font-mono">TMDB_API_KEY</span>.<br/>
          MongoDB URI must be set in <span className="font-mono">.env.local</span> as <span className="font-mono">MONGODB_URI</span>.
        </p>
      </form>

      {embeds.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-6 text-[#e50914]">
            Added Embeds
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-8">
            {embeds.map((embed, idx) => (
              <div
                key={embed._id || embed.ratingKey + "-" + idx + "-" + embed.mediaType}
                className="bg-[#181818] rounded-xl overflow-hidden shadow-xl flex flex-col group transition duration-300 hover:scale-[1.04] hover:shadow-2xl cursor-pointer"
                tabIndex={0}
                aria-label={embed.title}
              >
                <div className="relative">
                  <img
                    src={embed.thumb}
                    alt={embed.title}
                    className="w-full h-64 object-cover object-top transition-opacity duration-300 group-hover:opacity-90"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      className="bg-[#e50914] rounded-full p-4 flex items-center group-hover:bg-[#b0060f] transition"
                      onClick={() => {
                        const el = document.getElementById(`iframe-${idx}`);
                        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                      }}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="white"
                        className="w-8 h-8"
                      >
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="text-lg font-semibold mb-1 truncate">{embed.title}</h3>
                  <p className="text-gray-400 mb-2">{embed.year}</p>
                  <p className="text-gray-300 text-sm flex-1 mb-2 line-clamp-3">{embed.summary}</p>
                </div>
                <div className="bg-black px-4 pb-4">
                  <iframe
                    id={`iframe-${idx}`}
                    src={embed.vidSrcUrl}
                    className="w-full h-56 rounded border border-[#222]"
                    allowFullScreen
                    loading="lazy"
                    style={{ background: "#0f0f0f" }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}