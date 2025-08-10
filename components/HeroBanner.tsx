import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

type HeroItem = {
  id: string;
  title: string;
  thumb: string;
  ratingKey: string;
  vidSrcUrl: string;
};

type Props = {
  items: HeroItem[];
};

const intervalMs = 5000;

const HeroBanner: React.FC<Props> = ({ items }) => {
  const [active, setActive] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    intervalRef.current = setInterval(() => {
      setActive(prev => (prev + 1) % items.length);
    }, intervalMs);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [paused, items.length]);

  if (items.length === 0) return null;
  const current = items[active];

  return (
    <section
      className="relative w-full h-[56vw] max-h-[70vh] min-h-[360px] flex items-end rounded-xl overflow-hidden shadow-netflix mb-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{
        background: `linear-gradient(90deg, #141414 0%, rgba(20,20,20,0.7) 60%, transparent 100%)`
      }}
    >
      {/* Background image */}
      <img
        src={current.thumb}
        alt={current.title}
        className="absolute inset-0 w-full h-full object-cover object-top z-0 transition-opacity duration-700"
        style={{ filter: "brightness(0.7)" }}
        loading="eager"
      />
      {/* Gradient overlays */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-transparent pointer-events-none z-10" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-transparent pointer-events-none z-10" />

      {/* Content */}
      <div className="relative z-20 p-8 md:p-16 flex flex-col max-w-xl">
        <h2 className="text-3xl md:text-5xl font-extrabold mb-6 drop-shadow-lg">{current.title}</h2>
        <div className="flex gap-4 mb-6">
          <Link
            href={`/movie/${current.ratingKey}`}
            className="flex items-center gap-2 bg-white text-black font-semibold px-6 py-3 rounded hover:bg-gray-100 shadow-lg transition"
          >
            <svg width={24} height={24} fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
            Play
          </Link>
          <a
            href="#"
            className="flex items-center gap-2 bg-gray-400/80 text-white font-semibold px-6 py-3 rounded hover:bg-gray-300/80 hover:text-black shadow-lg transition"
            tabIndex={-1}
            aria-disabled
          >
            <svg width={24} height={24} fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx={12} cy={12} r={10} stroke="currentColor" />
              <line x1={12} y1={8} x2={12} y2={12} stroke="currentColor" />
              <circle cx={12} cy={16} r={1} fill="currentColor" />
            </svg>
            More Info
          </a>
        </div>
        <div className="flex gap-2 mt-auto">
          {items.map((_, idx) => (
            <button
              key={idx}
              className={`w-3 h-3 rounded-full transition-all duration-300 border-2 border-white ${
                idx === active
                  ? "bg-netflix"
                  : "bg-white/40 hover:bg-netflix"
              }`}
              onClick={() => setActive(idx)}
              aria-label={`Show ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;