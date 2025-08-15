import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import moviesData from "../data/movies.json";
import showsData from "../data/shows.json";

export type Movie = typeof moviesData[number];
export type Show = typeof showsData[number];

type DataContextType = {
  movies: Movie[];
  shows: Show[];
  addMovie: (movie: Movie) => void;
};

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [movies, setMovies] = useState<Movie[]>(moviesData as Movie[]);
  const [shows] = useState<Show[]>(showsData as Show[]);

  const addMovie = (movie: Movie) => setMovies((prev) => [...prev, movie]);

  return (
    <DataContext.Provider value={{ movies, shows, addMovie }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within a DataProvider");
  return ctx;
}