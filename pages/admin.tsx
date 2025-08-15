import { useState } from "react";
import { StatCard, Button, Tabs, Table, Modal, Input, Checkbox, Badge, IconButton } from "base44";
import { useData } from "../context/DataContext";
import Image from "next/image";

const columnsMovie = [
  { header: "Poster", accessor: "poster" },
  { header: "Title", accessor: "title" },
  { header: "Year", accessor: "year" },
  { header: "Duration", accessor: "duration" },
  { header: "Rating", accessor: "rating" },
  { header: "Status", accessor: "status" },
  { header: "Created", accessor: "created" },
  { header: "Actions", accessor: "actions" }
];

const columnsShow = [
  { header: "Poster", accessor: "poster" },
  { header: "Title", accessor: "title" },
  { header: "Year", accessor: "year" },
  { header: "Seasons", accessor: "seasons" },
  { header: "Rating", accessor: "rating" },
  { header: "Status", accessor: "status" },
  { header: "Created", accessor: "created" },
  { header: "Actions", accessor: "actions" }
];

export default function AdminPage() {
  const { movies, shows, addMovie } = useData();
  const [tab, setTab] = useState<"Movies" | "TV Shows">("Movies");
  const [modal, setModal] = useState<"movie" | "show" | null>(null);

  // Add Movie Modal state
  const [movieForm, setMovieForm] = useState({
    imdbId: "",
    streamUrl: "",
    featureInHero: false
  });

  const handleAddMovie = () => {
    addMovie({
      id: movieForm.imdbId,
      title: "New Movie",
      year: 2025,
      rating: 7,
      duration: "2h 00m",
      genres: [],
      description: "",
      bgImage: "",
      poster: "/placeholder.jpg",
      status: "active",
      created: new Date().toISOString().slice(0, 10)
    });
    setModal(null);
    setMovieForm({ imdbId: "", streamUrl: "", featureInHero: false });
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold mb-2">Admin Dashboard</h1>
      <p className="text-base44-neutral-300 mb-8">Manage your streaming content</p>
      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
        <StatCard title="Total Movies" icon="Film" value={movies.length} />
        <StatCard title="Total TV Shows" icon="Tv" value={shows.length} />
        <StatCard title="Average Rating" icon="Star" value={((movies.reduce((a, m) => a + m.rating, 0) + shows.reduce((a, s) => a + s.rating, 0)) / (movies.length + shows.length)).toFixed(1)} />
        <StatCard title="Total Content" icon="Calendar" value={movies.length + shows.length} />
      </div>
      {/* Tabs */}
      <div className="flex gap-4 mb-2">
        <Tabs
          value={tab}
          onChange={v => setTab(v as "Movies" | "TV Shows")}
          options={[
            { label: `Movies (${movies.length})`, value: "Movies" },
            { label: `TV Shows (${shows.length})`, value: "TV Shows" }
          ]}
        />
        <div className="ml-auto flex gap-2">
          <Button variant="danger" onClick={() => setModal("movie")}>+ Add Movie</Button>
          <Button variant="danger" onClick={() => setModal("show")}>+ Add TV Show</Button>
        </div>
      </div>
      {/* Table */}
      <div className="mt-2">
        {tab === "Movies" ? (
          <Table
            columns={columnsMovie}
            data={movies.map((movie) => ({
              poster: <Image src={movie.poster || "/placeholder.jpg"} alt={movie.title} width={40} height={60} className="rounded"/>,
              title: <span>{movie.title}<div className="text-xs text-base44-neutral-400">{movie.genres?.join(", ")}</div></span>,
              year: movie.year,
              duration: movie.duration,
              rating: <Badge variant="solid" colorScheme="yellow">{movie.rating}</Badge>,
              status: <Badge variant={movie.status === "active" ? "success" : "neutral"}>{movie.status}</Badge>,
              created: movie.created,
              actions: (
                <div className="flex gap-2">
                  <IconButton icon="Eye" aria-label="View" />
                  <IconButton icon="Edit" aria-label="Edit" />
                  <IconButton icon="Trash" aria-label="Delete" variant="danger" />
                </div>
              )
            }))}
          />
        ) : (
          <Table
            columns={columnsShow}
            data={shows.map((show) => ({
              poster: <Image src={show.poster || "/placeholder.jpg"} alt={show.title} width={40} height={60} className="rounded"/>,
              title: <span>{show.title}<div className="text-xs text-base44-neutral-400">{show.genres?.join(", ")}</div></span>,
              year: show.year,
              seasons: show.seasons,
              rating: <Badge variant="solid" colorScheme="yellow">{show.rating}</Badge>,
              status: <Badge variant={show.status === "completed" ? "neutral" : "success"}>{show.status}</Badge>,
              created: show.created,
              actions: (
                <div className="flex gap-2">
                  <IconButton icon="Eye" aria-label="View" />
                  <IconButton icon="Edit" aria-label="Edit" />
                  <IconButton icon="Trash" aria-label="Delete" variant="danger" />
                </div>
              )
            }))}
          />
        )}
      </div>
      {/* Add Movie Modal */}
      <Modal
        open={modal === "movie"}
        onClose={() => setModal(null)}
        title="Add New Movie"
        className="max-w-lg"
      >
        <div className="flex flex-col gap-4">
          <Input
            label="IMDb ID"
            placeholder="e.g., tt0468569"
            value={movieForm.imdbId}
            onChange={e => setMovieForm(f => ({ ...f, imdbId: e.target.value }))}
            required
          />
          <Input
            label="Stream URL (Embed)"
            placeholder="https://www.youtube.com/embed/VIDEO_ID"
            value={movieForm.streamUrl}
            onChange={e => setMovieForm(f => ({ ...f, streamUrl: e.target.value }))}
            required
          />
          <Checkbox
            checked={movieForm.featureInHero}
            onChange={e => setMovieForm(f => ({ ...f, featureInHero: e.target.checked }))}
          >
            Feature in hero section
          </Checkbox>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => {}}>Fetch Data</Button>
          </div>
        </div>
        <div className="flex gap-2 mt-6 justify-end">
          <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleAddMovie}>Create Movie</Button>
        </div>
      </Modal>
      {/* Add TV Show Modal - stub */}
      <Modal
        open={modal === "show"}
        onClose={() => setModal(null)}
        title="Add New TV Show"
        className="max-w-lg"
      >
        <div className="text-base44-neutral-400">Feature coming soon.</div>
        <div className="flex gap-2 mt-6 justify-end">
          <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}