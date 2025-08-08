import React, { useContext, useEffect, useState } from "react";
import { MainAppContext } from "./context";
import { FaSpotify } from "react-icons/fa";

export default function Sidebar() {
  const {
    accessToken,
    userProfile,
    playlists,
    setPlaylists,
    selectedPlaylistId,
    setSelectedPlaylistId,
  } = useContext(MainAppContext);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchPlaylists() {
      try {
        setLoading(true);
        setError("");
        const res = await fetch("https://api.spotify.com/v1/me/playlists?limit=50", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (!res.ok) {
          throw new Error("Failed to fetch playlists");
        }
        const data = await res.json();
        setPlaylists(data.items || []);
        setLoading(false);
      } catch (err) {
        setError("Could not load playlists.");
        setLoading(false);
      }
    }
    if (accessToken) fetchPlaylists();
  }, [accessToken, setPlaylists]);

  return (
    <div className="flex flex-col h-full w-60 bg-black text-white border-r border-gray-800">
      {/* Top - User Info */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-gray-800">
        <FaSpotify className="text-3xl text-spotify-green" />
        <div>
          <div className="font-bold">{userProfile?.display_name || "User"}</div>
          <div className="text-xs text-gray-400">{userProfile?.email}</div>
        </div>
      </div>
      {/* Playlists */}
      <div className="flex-1 overflow-y-auto mt-2 px-2">
        <div className="text-gray-300 font-semibold px-4 mb-2 mt-2 text-xs tracking-widest">
          PLAYLISTS
        </div>
        {loading && (
          <div className="text-gray-400 px-4 py-2 text-sm animate-pulse">
            Loading playlists...
          </div>
        )}
        {error && (
          <div className="text-red-400 px-4 py-2 text-sm">{error}</div>
        )}
        {!loading && !error && playlists.length === 0 && (
          <div className="text-gray-500 px-4 py-2 text-sm">No playlists found.</div>
        )}
        <ul>
          {playlists.map((playlist) => (
            <li
              key={playlist.id}
              className={`px-4 py-2 rounded cursor-pointer mt-1
                ${
                  selectedPlaylistId === playlist.id
                    ? "bg-spotify-green text-black font-bold"
                    : "hover:bg-gray-800"
                }`}
              onClick={() => setSelectedPlaylistId(playlist.id)}
            >
              <span className="truncate block">{playlist.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}