import React, { useRef, useState } from "react";
import MovieCard from "./MovieCard";

type MediaItem = {
  id: string;
  title: string;
  thumb: string;
  ratingKey: string;
  vidSrcUrl: string;
};

type Props = {
  title: string;
  items: MediaItem[];
};

const SCROLL_AMOUNT = 500;

const Row: React.FC<Props> = ({ title, items }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrolling, setScrolling] = useState(false);

  // Arrow controls
  const handleScroll = (dir: "left" | "right") => {
    if (!containerRef.current) return;
    setScrolling(true);
    const amount = dir === "left" ? -SCROLL_AMOUNT : SCROLL_AMOUNT;
    containerRef.current.scrollBy({ left: amount, behavior: "smooth" });
    setTimeout(() => setScrolling(false), 400);
  };

  // Drag/swipe
  let isDragging = false;
  let startX = 0;
  let scrollLeft = 0;

  const handlePointerDown = (e: React.PointerEvent) => {
    isDragging = true;
    startX = e.pageX;
    if (containerRef.current) scrollLeft = containerRef.current.scrollLeft;
    (document.body as any).style.userSelect = "none";
  };
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !containerRef.current) return;
    const walk = e.pageX - startX;
    containerRef.current.scrollLeft = scrollLeft - walk;
  };
  const handlePointerUp = () => {
    isDragging = false;
    (document.body as any).style.userSelect = "";
  };

  // Touch support (swipe)
  let touchStartX = 0;
  let touchScrollLeft = 0;
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX = e.touches[0].pageX;
    if (containerRef.current) touchScrollLeft = containerRef.current.scrollLeft;
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!containerRef.current) return;
    const walk = e.touches[0].pageX - touchStartX;
    containerRef.current.scrollLeft = touchScrollLeft - walk;
  };

  return (
    <section className="mb-10 w-full">
      <h3 className="text-xl md:text-2xl font-bold text-white mb-2 px-2">{title}</h3>
      <div className="relative group">
        {/* Left Arrow */}
        <button
          aria-label="Scroll Left"
          className="hidden md:flex absolute left-0 top-0 h-full z-10 items-center justify-center px-2 bg-gradient-to-r from-black/80 via-black/40 to-transparent opacity-60 hover:opacity-100 transition pointer-events-auto"
          onClick={() => handleScroll("left")}
          style={{ pointerEvents: scrolling ? "none" : "auto" }}
        >
          <svg width={36} height={36} fill="#fff" viewBox="0 0 24 24">
            <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
          </svg>
        </button>
        {/* Row container */}
        <div
          ref={containerRef}
          className="flex overflow-x-auto scrollbar-hide space-x-4 py-2 px-2 snap-x snap-mandatory"
          style={{ scrollBehavior: "smooth", cursor: "grab" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
        >
          {items.map((item) => (
            <div key={item.id} className="snap-start shrink-0 w-36 md:w-44 xl:w-52">
              <MovieCard {...item} />
            </div>
          ))}
        </div>
        {/* Right Arrow */}
        <button
          aria-label="Scroll Right"
          className="hidden md:flex absolute right-0 top-0 h-full z-10 items-center justify-center px-2 bg-gradient-to-l from-black/80 via-black/40 to-transparent opacity-60 hover:opacity-100 transition pointer-events-auto"
          onClick={() => handleScroll("right")}
          style={{ pointerEvents: scrolling ? "none" : "auto" }}
        >
          <svg width={36} height={36} fill="#fff" viewBox="0 0 24 24">
            <path d="M8.59 16.59L10 18l6-6-6-6-1.41 1.41L13.17 12z" />
          </svg>
        </button>
      </div>
    </section>
  );
};

export default Row;