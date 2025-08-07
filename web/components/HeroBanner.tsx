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

export default function HeroBanner({ item }: { item?: MediaItem }) {
  if (!item) return null;
  const bg = item.art || item.backdrop || item.thumb;
  const bgUrl = bg
    ? `/api/img?path=${encodeURIComponent(bg)}`
    : "/fallback.jpg";

  return (
    <section
      className="relative h-[420px] md:h-[540px] w-full flex flex-col justify-end mb-[-120px] z-20"
      style={{
        backgroundImage: `url('${bgUrl}')`,
        backgroundSize: "cover",
        backgroundPosition: "center 35%",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-t from-netflix-bg/95 via-netflix-bg/60 to-transparent" />
      <div className="relative z-10 px-8 pb-20">
        <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4 drop-shadow-lg">
          {item.title}
        </h1>
        <p className="max-w-xl text-lg text-white drop-shadow-md mb-4 line-clamp-2">
          {item.summary}
        </p>
        <a
          href={`/watch/${item.ratingKey}`}
          className="inline-block bg-netflix-red text-white text-lg font-bold rounded px-8 py-2 shadow-lg hover:bg-white hover:text-netflix-red transition"
        >
          ▶ Play
        </a>
      </div>
    </section>
  );
}