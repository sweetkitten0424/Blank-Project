import Link from "next/link";
import { useState } from "react";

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

export default function Poster({ item }: { item: MediaItem }) {
  const [hovered, setHovered] = useState(false);

  const posterUrl = item.thumb
    ? `/api/img?path=${encodeURIComponent(item.thumb)}`
    : "/fallback.jpg";

  return (
    <Link href={`/watch/${item.ratingKey}`}>
      <div
        className={`relative w-[140px] min-w-[140px] h-[210px] bg-netflix-dark rounded-lg overflow-hidden shadow-poster transform transition duration-150 ${
          hovered ? "scale-105 z-20 shadow-2xl" : ""
        }`}
        tabIndex={0}
        aria-label={item.title}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <img
          src={posterUrl}
          alt={item.title}
          className="w-full h-full object-cover object-center"
          loading="lazy"
        />
        {hovered && (
          <div className="absolute inset-0 bg-black bg-opacity-60 flex items-end transition">
            <div className="p-2 text-white text-xs font-semibold truncate w-full">
              {item.title}
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}