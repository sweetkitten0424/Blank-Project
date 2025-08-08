import React, { useEffect, useState, useMemo } from "react";
import Sidebar from "./Sidebar";
import PlayerBar from "./PlayerBar";
import { MainAppContext } from "./context";

export default function MainApp() {
  const [userProfile, setUserProfile] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const accessToken = useMemo(
    () => localStorage.getItem("spotify_access_token"),
    []
  );

  // Fetch user profile on mount
  useEffect(() => {
    if (!accessToken) {
      setError("No access token found. Please log in.");
      setLoading(false);
      return;
    }

    async function fetchProfile() {
      try {
        const res = await fetch("https://api.spotify.com/v1/me", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!res.ok) {
          throw new Error(`Spotify API error: ${res.statusText}`);
        }
        const data = await res.json();
        setUserProfile(data);
        setLoading(false);
      } catch (err) {
        console.error(err);
        setError("Failed to fetch profile. Try logging in again.");
        setLoading(false);
      }
    }

    fetchProfile();
  }, [accessToken]);

  const contextValue = useMemo(() => ({
    accessToken,
    userProfile,
    playlists,
    setPlaylists,
    selectedPlaylistId,
    setSelectedPlaylistId,
  }), [
    accessToken,
    userProfile,
    playlists,
    selectedPlaylistId,
  ]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white text-xl">
        Loading your Spotify profile&hellip;
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-red-400">
        <div className="text-2xl font-bold mb-4">Error</div>
        <div className="mb-2">{error}</div>
        <button
          className="mt-4 px-6 py-2 rounded-full bg-spotify-green text-black font-bold"
          onClick={() => (window.location = "/")}
        >
          Return to Login
        </button>
      </div>
    );
  }

  return (
    <MainAppContext.Provider value={contextValue}>
      <div className="h-screen w-full bg-black flex flex-col">
        {/* Main layout: Sidebar, Main content area */}
        <div className="flex flex-1 overflow-hidden">
          <Sidebar />
          <main className="flex-1 bg-gradient-to-b from-gray-900 to-black p-10 overflow-auto relative">
            {!selectedPlaylistId ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <h2 className="text-3xl font-bold text-white mb-3">
                  Select a playlist to view tracks.
                </h2>
                <p className="text-gray-400">
                  Your playlists will appear in the sidebar.
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-white">
                {/* Placeholder for playlist tracks (future extension) */}
                <h2 className="text-2xl font-bold mb-2">Playlist Selected</h2>
                <p className="text-gray-400">Coming soon: Track list for this playlist.</p>
              </div>
            )}
          </main>
        </div>
        <PlayerBar />
      </div>
    </MainAppContext.Provider>
  );
}