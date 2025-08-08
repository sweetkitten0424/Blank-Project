import { useEffect, useState } from "react";
import axios from "@utils/api";
import Row from "@components/Row";
import Nav from "@components/Nav";
import HeroBanner from "@components/HeroBanner";
import LoadingSpinner from "@components/LoadingSpinner";

type Section = {
  key: string;
  title: string;
  type: string;
};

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

export default function Home() {
  const [sections, setSections] = useState<Section[]>([]);
  const [movies, setMovies] = useState<MediaItem[]>([]);
  const [shows, setShows] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSections() {
      setLoading(true);
      const { data: secs } = await axios.get<Section[]>("/api/sections");
      setSections(secs);

      const moviesSection = secs.find((s) => s.type === "movie");
      const showsSection = secs.find((s) => s.type === "show");
      if (moviesSection) {
        const { data } = await axios.get<MediaItem[]>(
          `/api/sections/${moviesSection.key}/items`
        );
        setMovies(data.slice(0, 18));
      }
      if (showsSection) {
        const { data } = await axios.get<MediaItem[]>(
          `/api/sections/${showsSection.key}/items`
        );
        setShows(data.slice(0, 18));
      }
      setLoading(false);
    }
    fetchSections();
  }, []);

  return (
    <div className="bg-netflix-bg min-h-screen font-netflix">
      <Nav />
      {loading ? (
        <div className="flex justify-center items-center h-screen">
          <LoadingSpinner />
        </div>
      ) : (
        <>
          <HeroBanner item={(movies[0] || shows[0]) as MediaItem} />
          <main className="mt-[-100px] z-10 relative px-2 md:px-6">
            {movies.length > 0 && (
              <Row title="Movies" items={movies} />
            )}
            {shows.length > 0 && (
              <Row title="TV Shows" items={shows} />
            )}
          </main>
        </>
      )}
    </div>
  );
}