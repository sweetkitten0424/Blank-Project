import { useState } from "react";
import { Card, Input, Select, Button, ToggleButton, Badge } from "base44";
import { useData } from "../context/DataContext";
import Image from "next/image";

const GENRES = [
  "All Genres", "Action", "Sci-Fi", "Crime", "Drama", "Adventure", "Fantasy", "Biography", "Comedy"
];

const TYPES = ["All", "Movies", "TV Shows"];

const SORTS = [
  { label: "Newest First", value: "newest" },
  { label: "Oldest First", value: "oldest" },
  { label: "Highest Rated", value: "rating" }
];

export default function BrowsePage() {
  const { movies, shows } = useData();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("All");
  const [genre, setGenre] = useState("All Genres");
  const [sort, setSort] = useState("newest");
  const [isGrid, setIsGrid] = useState(true);

  let content: (typeof movies[0] | typeof shows[0])[] = type === "Movies" ? movies : type === "TV Shows" ? shows : [...movies, ...shows];

  if (genre !== "All Genres") {
    content = content.filter(item => item.genres && item.genres.includes(genre));
  }
  if (search) {
    content = content.filter(item => item.title.toLowerCase().includes(search.toLowerCase()));
  }
  if (sort === "newest") {
    content = content.sort((a, b) => (b.year || 0) - (a.year || 0));
  } else if (sort === "oldest") {
    content = content.sort((a, b) => (a.year || 0) - (b.year || 0));
  } else if (sort === "rating") {
    content = content.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Filter Bar */}
      <div className="flex flex-wrap gap-4 mb-8 items-center">
        <Input
          size="md"
          placeholder="Search movies, TV shows, actors..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-64"
        />
        <Select value={type} onChange={v => setType(v as string)} options={TYPES.map(t => ({ label: t, value: t }))} />
        <Select value={genre} onChange={v => setGenre(v as string)} options={GENRES.map(g => ({ label: g, value: g }))} />
        <Select value={sort} onChange={v => setSort(v as string)} options={SORTS} />
        <ToggleButton
          checked={isGrid}
          onChange={() => setIsGrid(true)}
          icon="Grid"
          aria-label="Grid View"
        />
        <ToggleButton
          checked={!isGrid}
          onChange={() => setIsGrid(false)}
          icon="List"
          aria-label="List View"
        />
      </div>
      {/* Movie/Show Grid */}
      <div className={isGrid ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6" : "flex flex-col gap-4"}>
        {content.map(item => (
          <Card key={item.id} className="bg-base44-neutral-900">
            <Image src={item.poster || "/placeholder.jpg"} alt={item.title} width={220} height={330} className="rounded-t"/>
            <div className="p-3">
              <h3 className="font-semibold">{item.title}</h3>
              <div className="flex items-center gap-1 mt-1 text-yellow-400 text-sm">
                <svg height="1em" viewBox="0 0 24 24" fill="currentColor" width="1em"><path d="M12 17.27L18.18 21 16.54 13.97 22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                {item.rating}
              </div>
              <div className="text-xs text-base44-neutral-300">{item.year} • {item.genres ? item.genres.join(", ") : ""}</div>
            </div>
          </Card>
        ))}
      </div>
      <div className="mt-8 text-base44-neutral-400">{content.length} results found</div>
    </div>
  );
}