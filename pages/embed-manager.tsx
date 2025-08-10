import React, { useState } from "react";

type Embed = {
  vidSrcUrl: string;
  ratingKey: string;
  title: string;
  summary: string;
  year: string;
  thumb: string;
};

export default function EmbedManager() {
  const [vidSrcUrl, setVidSrcUrl] = useState("");
  const [ratingKey, setRatingKey] = useState("");
  const [embeds, setEmbeds] = useState&lt;Embed[]&gt;([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      setError("Please enter a Plex ratingKey.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/fetchMetadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ratingKey }),
      });
      if (!res.ok) {
        throw new Error("Failed to fetch metadata. Check your ratingKey.");
      }
      const data = await res.json();
      setEmbeds([
        ...embeds,
        {
          vidSrcUrl,
          ratingKey,
          title: data.title,
          summary: data.summary,
          year: data.year?.toString() || "",
          thumb: data.thumb,
        },
      ]);
      setVidSrcUrl("");
      setRatingKey("");
    } catch (err: any) {
      setError(err.message || "Unknown error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    &lt;main className="min-h-screen bg-[#141414] text-white px-4 py-10"&gt;
      &lt;h1 className="text-4xl font-extrabold mb-8 text-[#e50914] tracking-tight"&gt;
        Embed Manager
      &lt;/h1&gt;

      &lt;form
        onSubmit={handleSubmit}
        className="bg-[#222] rounded-lg p-6 mb-8 flex flex-col gap-4 max-w-xl shadow-lg"
      &gt;
        &lt;label className="flex flex-col gap-2 font-semibold"&gt;
          vidsrc.xyz URL:
          &lt;input
            className="rounded bg-[#181818] px-4 py-2 text-white placeholder-gray-400 border border-[#333] focus:outline-none focus:ring-2 focus:ring-[#e50914]"
            type="url"
            required
            placeholder="https://vidsrc.xyz/embed/movie/12345"
            value={vidSrcUrl}
            onChange={e =&gt; setVidSrcUrl(e.target.value)}
          /&gt;
        &lt;/label&gt;

        &lt;label className="flex flex-col gap-2 font-semibold"&gt;
          Plex RatingKey:
          &lt;input
            className="rounded bg-[#181818] px-4 py-2 text-white placeholder-gray-400 border border-[#333] focus:outline-none focus:ring-2 focus:ring-[#e50914]"
            type="text"
            required
            placeholder="e.g. 12345"
            value={ratingKey}
            onChange={e =&gt; setRatingKey(e.target.value)}
          /&gt;
        &lt;/label&gt;

        &lt;button
          type="submit"
          className="bg-[#e50914] hover:bg-[#b0060f] text-white font-bold rounded py-3 mt-2 transition duration-200"
          disabled={loading}
        &gt;
          {loading ? "Adding..." : "Add Embed"}
        &lt;/button&gt;
        {error && (
          &lt;p className="text-red-500 font-medium mt-2"&gt;{error}&lt;/p&gt;
        )}
        &lt;p className="mt-2 text-gray-400 text-xs"&gt;
          Plex token must be set in <span className="font-mono">.env.local</span> as <span className="font-mono">PLEX_TOKEN</span>.
        &lt;/p&gt;
      &lt;/form&gt;

      {embeds.length &gt; 0 &amp;&amp; (
        &lt;section&gt;
          &lt;h2 className="text-2xl font-bold mb-4 text-[#e50914]"&gt;Added Embeds&lt;/h2&gt;
          &lt;div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8"&gt;
            {embeds.map((embed, idx) =&gt; (
              &lt;div
                key={embed.ratingKey + "-" + idx}
                className="bg-[#181818] rounded-xl overflow-hidden shadow-lg flex flex-col transition duration-200 hover:scale-105"
              &gt;
                &lt;div className="relative"&gt;
                  &lt;img
                    src={embed.thumb}
                    alt={embed.title}
                    className="w-full h-64 object-cover"
                  /&gt;
                  &lt;div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-60 opacity-0 hover:opacity-100 transition-opacity"&gt;
                    &lt;button
                      className="bg-[#e50914] rounded-full p-4 flex items-center group hover:bg-[#b0060f] transition"
                      onClick={() =&gt; {
                        const el = document.getElementById(`iframe-${idx}`);
                        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                      }}
                    &gt;
                      &lt;svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="white"
                        className="w-8 h-8"
                      &gt;
                        &lt;path d="M8 5v14l11-7z" /&gt;
                      &lt;/svg&gt;
                    &lt;/button&gt;
                  &lt;/div&gt;
                &lt;/div&gt;
                &lt;div className="p-4 flex-1 flex flex-col"&gt;
                  &lt;h3 className="text-lg font-semibold mb-1"&gt;
                    {embed.title}
                  &lt;/h3&gt;
                  &lt;p className="text-gray-400 mb-2"&gt;{embed.year}&lt;/p&gt;
                  &lt;p className="text-gray-300 text-sm flex-1 mb-2 line-clamp-3"&gt;{embed.summary}&lt;/p&gt;
                &lt;/div&gt;
                &lt;div className="bg-black px-4 pb-4"&gt;
                  &lt;iframe
                    id={`iframe-${idx}`}
                    src={embed.vidSrcUrl}
                    className="w-full h-56 rounded"
                    allowFullScreen
                  /&gt;
                &lt;/div&gt;
              &lt;/div&gt;
            ))}
          &lt;/div&gt;
        &lt;/section&gt;
      )}
    &lt;/main&gt;
  );
}