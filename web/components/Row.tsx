import Poster from "./Poster";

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

export default function Row({
  title,
  items,
}: {
  title: string;
  items: MediaItem[];
}) {
  return (
    <section className="mb-10">
      <h2 className="text-white text-xl md:text-2xl font-bold mb-3 ml-2">
        {title}
      </h2>
      <div className="flex overflow-x-auto py-2 px-1 space-x-4 scrollbar-thin scrollbar-thumb-netflix-red">
        {items.map((item) => (
          <Poster key={item.ratingKey} item={item} />
        ))}
      </div>
    </section>
  );
}