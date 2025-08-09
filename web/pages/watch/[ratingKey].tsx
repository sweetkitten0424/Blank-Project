import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import api from "../../utils/api";
import LoadingSpinner from "@components/LoadingSpinner";
import Nav from "@components/Nav";
import videojs, { VideoJsPlayer } from "video.js";

type MediaItem = {
  ratingKey: string;
  title: string;
  summary: string;
  thumb: string;
  art?: string;
  backdrop?: string;
  duration?: number;
  type: string;
};

export default function WatchPage() {
  const router = useRouter();
  const { ratingKey } = router.query;
  const [meta, setMeta] = useState<MediaItem | null>(null);
  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const videoNode = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<VideoJsPlayer | null>(null);

  useEffect(() => {
    if (!ratingKey) return;
    async function fetchMeta() {
      setLoading(true);
      const res = await api.get(`/items/${ratingKey}`);
      const data: MediaItem = res.data;
      setMeta(data);

      const resStream = await api.get(`/items/${ratingKey}/stream`);
      const streamData: { url: string } = resStream.data;
      setStreamUrl(streamData.url);

      setLoading(false);
    }
    fetchMeta();
  }, [ratingKey]);

  useEffect(() => {
    if (videoNode.current && streamUrl) {
      if (playerRef.current) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
      playerRef.current = videojs(videoNode.current, {
        controls: true,
        autoplay: true,
        sources: [
          {
            src: streamUrl,
            type: "video/mp4"
          }
        ],
        poster: meta?.thumb ? `/api/img?path=${encodeURIComponent(meta.thumb)}` : "/fallback.jpg"
      });
    }
    return () => {
      if (playerRef.current) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streamUrl]);

  if (loading || !meta) {
    return (
      <div className="bg-netflix-bg min-h-screen flex justify-center items-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="bg-netflix-bg min-h-screen font-netflix">
      <Nav />
      <div className="max-w-4xl mx-auto mt-20 px-4">
        <h1 className="text-2xl md:text-4xl font-bold text-white mb-2">
          {meta.title}
        </h1>
        <p className="text-gray-300 mb-6">{meta.summary}</p>
        <div className="bg-black rounded-lg shadow-xl overflow-hidden">
          {streamUrl ? (
            <video
              ref={videoNode}
              className="video-js vjs-big-play-centered w-full h-[420px] bg-black"
              playsInline
              data-setup="{}"
            />
          ) : (
            <div className="p-10 text-center text-white text-lg">
              No stream available.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}