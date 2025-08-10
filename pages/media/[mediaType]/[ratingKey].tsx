import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

type Metadata = {
  title: string;
  summary: string;
  year: string;
  thumb: string;
};

export default function MediaDetailPage() {
  const router = useRouter();
  const { ratingKey, mediaType } = router.query as {
    ratingKey?: string;
    mediaType?: "movie" | "tv";
  };
  const [meta, setMeta] = useState<Metadata | null>(null);
  const [loading, setLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Try to find the vidSrcUrl from localStorage/_embeds
  function getVidSrcUrl(): string | undefined {
    if (typeof window === "undefined" || !ratingKey || !mediaType) return;
    let embeds: any[] = [];
    try {
      const raw = window.localStorage.getItem("embeds");
      if (raw) embeds = JSON.parse(raw);
      else if ((window as any)._embeds) embeds = (window as any)._embeds;
    } catch {}
    return embeds.find(e => e.ratingKey == ratingKey && e.mediaType == mediaType)?.vidSrcUrl;
  }

  const vidSrcUrl = typeof window !== "undefined" ? getVidSrcUrl() : undefined;

  useEffect(() => {
    if (!ratingKey || !mediaType) return;
    setLoading(true);
    fetch(`/api/fetchMetadata`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ratingKey, mediaType }),
    })
      .then((res) => res.json())
      .then((data) => setMeta(data))
      .finally(() => setLoading(false));
  }, [ratingKey, mediaType]);

  return (
    <div className="w-full">
      <div className="relative w-full h-[46vw] max-h-[60vh] min-h-[360px] flex items-end rounded-xl overflow-hidden shadow-netflix mb-8">
        {/* Background image */}
        {meta && (
          <img
            src={meta.thumb}
            alt={meta.title}
            className="absolute inset-0 w-full h-full object-cover object-top z-0"
            style={{ filter: "brightness(0.7)" }}
            loading="eager"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent z-10" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-transparent z-10" />
        {/* Content */}
        <div className="relative z-20 p-8 md:p-16 flex flex-col max-w-xl">
          {loading ? (
            <div className="text-xl text-white font-bold">Loading...</div>
          ) : meta ? (
            <>
              <h1 className="text-3xl md:text-5xl font-extrabold mb-3 drop-shadow-lg">{meta.title}</h1>
              <div className="flex gap-4 items-center mb-2">
                <span className="text-gray-400 font-bold">{meta.year}</span>
              </div>
              <p className="text-gray-300 font-medium mb-6 line-clamp-4">{meta.summary}</p>
              <button
                className="flex items-center gap-2 bg-white text-black font-semibold px-8 py-3 rounded hover:bg-gray-100 shadow-lg transition mb-2"
                onClick={() => {
                  if (iframeRef.current)
                    iframeRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
              >
                <svg width={24} height={24} fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Play
              </button>
              <Link href="/" className="ml-2 text-gray-400 underline hover:text-netflix font-semibold">
                ← Back to Browse
              </Link>
            </>
          ) : (
            <div className="text-red-500 font-bold">Not found.</div>
          )}
        </div>
      </div>

      {vidSrcUrl && (
        <div className="flex justify-center my-10">
          <iframe
            ref={iframeRef}
            src={vidSrcUrl}
            className="w-full max-w-2xl h-[360px] md:h-[480px] rounded shadow-lg border-2 border-[#222]"
            allowFullScreen
            loading="lazy"
            style={{ background: "#0f0f0f" }}
          />
        </div>
      )}
      {!vidSrcUrl && (
        <div className="text-center text-gray-400 my-12">
          Could not find embed. <Link href="/embed-manager" className="text-netflix underline">Add it?</Link>
        </div>
      )}
    </div>
  );
}