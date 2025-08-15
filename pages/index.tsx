import { Carousel, Button, Card, Badge } from "base44";
import { useData } from "../context/DataContext";
import Image from "next/image";
import Link from "next/link";

const HERO_MOVIES = [
  {
    id: "tt0468569",
    title: "The Dark Knight",
    year: 2008,
    rating: 9,
    duration: "2h 32m",
    description: "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.",
    bgImage: "/bg-dark-knight.jpg"
  },
  {
    id: "tt1375666",
    title: "Inception",
    year: 2010,
    rating: 8.8,
    duration: "2h 28m",
    description: "A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.",
    bgImage: "/bg-inception.jpg"
  }
];

export default function HomePage() {
  const { movies } = useData();

  return (
    <div>
      {/* Hero Carousel */}
      <section className="relative h-[70vh] flex items-center bg-base44-neutral-900 overflow-hidden">
        <Carousel
          className="h-full w-full"
          slides={HERO_MOVIES.map((movie) => ({
            children: (
              <div className="relative h-[70vh] flex items-center">
                <Image
                  src={movie.bgImage}
                  alt={movie.title}
                  layout="fill"
                  objectFit="cover"
                  className="z-0 opacity-60"
                  priority
                />
                <div className="relative z-10 max-w-2xl ml-20">
                  <h1 className="text-5xl font-bold mb-2">{movie.title}</h1>
                  <div className="flex items-center gap-2 text-lg mb-4 text-base44-neutral-200">
                    <span>{movie.year}</span>
                    <span className="mx-1">•</span>
                    <Badge variant="subtle" className="bg-base44-neutral-800">PG-13</Badge>
                    <span className="mx-1">•</span>
                    <span>{movie.duration}</span>
                    <span className="mx-1">•</span>
                    <span className="flex items-center gap-1 text-yellow-400">
                      <svg height="1em" viewBox="0 0 24 24" fill="currentColor" width="1em"><path d="M12 17.27L18.18 21 16.54 13.97 22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                      {movie.rating}
                    </span>
                  </div>
                  <p className="mb-6 text-base44-neutral-100">{movie.description}</p>
                  <div className="flex gap-3">
                    <Button size="lg" variant="primary">Play</Button>
                    <Button size="lg" variant="secondary" iconLeft="InfoCircle">More Info</Button>
                  </div>
                </div>
              </div>
            )
          }))}
          indicators
        />
      </section>

      {/* Trending Now */}
      <section className="max-w-7xl mx-auto mt-12 px-6">
        <h2 className="text-2xl font-bold mb-4">Trending Now</h2>
        <div className="flex gap-6 overflow-x-auto pb-4">
          {movies.slice(0, 5).map(movie => (
            <Card key={movie.id} className="min-w-[220px] max-w-[220px] bg-base44-neutral-900">
              <Image src={movie.poster} alt={movie.title} width={220} height={330} className="rounded-t"/>
              <div className="p-3">
                <h3 className="font-semibold">{movie.title}</h3>
                <div className="flex items-center gap-1 mt-1 text-yellow-400 text-sm">
                  <svg height="1em" viewBox="0 0 24 24" fill="currentColor" width="1em"><path d="M12 17.27L18.18 21 16.54 13.97 22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                  {movie.rating}
                </div>
                <div className="text-xs text-base44-neutral-300">{movie.year} • {movie.genres.join(", ")}</div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Action Movies Section */}
      <section className="max-w-7xl mx-auto mt-12 px-6">
        <h2 className="text-2xl font-bold mb-4">Action Movies</h2>
        <div className="flex gap-6 overflow-x-auto pb-4">
          {movies.filter(m => m.genres.includes("Action")).map(movie => (
            <Card key={movie.id} className="min-w-[220px] max-w-[220px] bg-base44-neutral-900">
              <Image src={movie.poster} alt={movie.title} width={220} height={330} className="rounded-t"/>
              <div className="p-3">
                <h3 className="font-semibold">{movie.title}</h3>
                <div className="flex items-center gap-1 mt-1 text-yellow-400 text-sm">
                  <svg height="1em" viewBox="0 0 24 24" fill="currentColor" width="1em"><path d="M12 17.27L18.18 21 16.54 13.97 22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                  {movie.rating}
                </div>
                <div className="text-xs text-base44-neutral-300">{movie.year} • {movie.genres.join(", ")}</div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Popular Movies Section */}
      <section className="max-w-7xl mx-auto mt-12 px-6">
        <h2 className="text-2xl font-bold mb-4">Popular Movies</h2>
        <div className="flex gap-6 overflow-x-auto pb-4">
          {movies.sort((a, b) => b.rating - a.rating).slice(0, 5).map(movie => (
            <Card key={movie.id} className="min-w-[220px] max-w-[220px] bg-base44-neutral-900">
              <Image src={movie.poster} alt={movie.title} width={220} height={330} className="rounded-t"/>
              <div className="p-3">
                <h3 className="font-semibold">{movie.title}</h3>
                <div className="flex items-center gap-1 mt-1 text-yellow-400 text-sm">
                  <svg height="1em" viewBox="0 0 24 24" fill="currentColor" width="1em"><path d="M12 17.27L18.18 21 16.54 13.97 22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                  {movie.rating}
                </div>
                <div className="text-xs text-base44-neutral-300">{movie.year} • {movie.genres.join(", ")}</div>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}