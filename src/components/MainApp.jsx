import React, { useEffect, useState, useMemo, useCallback } from "react";
import Sidebar from "./Sidebar";
import PlayerBar from "./PlayerBar";
import { MainAppContext } from "./context";

export default function MainApp() {
  const [userProfile, setUserProfile] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tracks, setTracks] = useState([]);
  const [tracksLoading, setTracksLoading] = useState(false);
  const [tracksError, setTracksError] = useState("");

  // Web Playback SDK state
  const [player, setPlayer] = useState(null);
  const [deviceId, setDeviceId] = useState("");
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPaused, setIsPaused] = useState(true);
  const [position, setPosition] = useState(0);
  const [playerReady, setPlayerReady] = useState(false);

  const accessToken = useMemo(
    () => localStorage.getItem("spotify_access_token"),
    []
  );

  // Dynamically load the Spotify Web Playback SDK script (only once)
  useEffect(() => {
    if (!window.Spotify) {
      const script = document.createElement("script");
      script.src = "https://sdk.scdn.co/spotify-player.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  // Initialize Spotify Web Playback SDK
  useEffect(() => {
    if (!accessToken) return;

    // Wait for the global Spotify object to be ready
    const interval = setInterval(() => {
      if (window.Spotify && window.Spotify.Player && !player) {
        clearInterval(interval);
        const spotifyPlayer = new window.Spotify.Player({
          name: "Spotify Clone Player",
          getOAuthToken: cb => cb(accessToken),
          volume: 0.7,
        });
        setPlayer(spotifyPlayer);

        spotifyPlayer.addListener("ready", ({ device_id }) => {
          setDeviceId(device_id);
          setPlayerReady(true);

          // Transfer playback to our device
          fetch("https://api.spotify.com/v1/me/player", {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ device_ids: [device_id], play: false }),
          }).catch((e) => {
            // not fatal for UI
            console.error("Failed to transfer playback:", e);
          });
        });

        spotifyPlayer.addListener("not_ready", ({ device_id }) => {
          if (deviceId === device_id) setPlayerReady(false);
        });

        spotifyPlayer.addListener("player_state_changed", (state) => {
          if (!state) return;
          setIsPaused(state.paused);
          setPosition(state.position);

          if (state.track_window && state.track_window.current_track) {
            setCurrentTrack(state.track_window.current_track);
          } else {
            setCurrentTrack(null);
          }
        });

        spotifyPlayer.addListener("initialization_error", ({ message }) => {
          setError("Player initialization error: " + message);
        });
        spotifyPlayer.addListener("authentication_error", ({ message }) => {
          setError("Player authentication error: " + message);
        });
        spotifyPlayer.addListener("account_error", ({ message }) => {
          setError("Player account error: " + message);
        });

        spotifyPlayer.connect().catch((e) => {
          setError("Could not connect to Spotify Player. " + e.message);
        });
      }
    }, 400);

    return () => clearInterval(interval);
    // eslint-disable-next-line
  }, [accessToken, player]);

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

  // Fetch tracks when selectedPlaylistId changes
  useEffect(() => {
    if (!selectedPlaylistId) {
      setTracks([]);
      setTracksError("");
      setTracksLoading(false);
      return;
    }
    async function fetchTracks() {
      setTracksLoading(true);
      setTracksError("");
      try {
        const res = await fetch(
          `https://api.spotify.com/v1/playlists/${selectedPlaylistId}/tracks?limit=100`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );
        if (!res.ok) {
          throw new Error("Failed to fetch playlist tracks");
        }
        const data = await res.json();
        setTracks(data.items || []);
        setTracksLoading(false);
      } catch (err) {
        setTracksError("Could not load playlist tracks.");
        setTracks([]);
        setTracksLoading(false);
      }
    }
    fetchTracks();
  }, [selectedPlaylistId, accessToken]);

  // Play track on row click
  const handleTrackPlay = useCallback(
    async (trackUri) => {
      if (!deviceId || !accessToken) return;
      try {
        await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ uris: [trackUri] }),
        });
      } catch (e) {
        // No need to surface in UI, playback may not be available for all accounts
        // but log for debug.
        // eslint-disable-next-line
        console.error(e);
      }
    },
    [deviceId, accessToken]
  );

  const contextValue = useMemo(
    () => ({
      accessToken,
      userProfile,
      playlists,
      setPlaylists,
      selectedPlaylistId,
      setSelectedPlaylistId,
      player,
      setPlayer,
      deviceId,
      setDeviceId,
      currentTrack,
      setCurrentTrack,
      isPaused,
      setIsPaused,
      position,
      setPosition,
      playerReady,
      setPlayerReady,
    }),
    [
      accessToken,
      userProfile,
      playlists,
      selectedPlaylistId,
      player,
      deviceId,
      currentTrack,
      isPaused,
      position,
      playerReady,
    ]
  );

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
              <div className="flex flex-col items-center w-full text-white">
                <h2 className="text-2xl font-bold mb-5 text-left w-full max-w-3xl">
                  Playlist Tracks
                </h2>
                {tracksLoading && (
                  <div className="w-full text-center text-gray-400 py-8 animate-pulse">
                    Loading tracks...
                  </div>
                )}
                {tracksError && (
                  <div className="w-full text-center text-red-400 py-8">
                    {tracksError}
                  </div>
                )}
                {!tracksLoading && !tracksError && (
                  <div className="w-full max-w-3xl">
                    {tracks.length === 0 ? (
                      <div className="text-gray-500 py-4 text-center">
                        No tracks in this playlist.
                      </div>
                    ) : (
                      <div className="overflow-y-auto max-h-[60vh]">
                        <table className="min-w-full text-left">
                          <thead>
                            <tr className="border-b border-gray-700 sticky top-0 bg-gray-900">
                              <th className="px-2 py-2 text-gray-400 font-semibold w-8">#</th>
                              <th className="px-2 py-2 text-gray-400 font-semibold">Title</th>
                              <th className="px-2 py-2 text-gray-400 font-semibold">Artist</th>
                              <th className="px-2 py-2 text-gray-400 font-semibold">Album</th>
                            </tr>
                          </thead>
                          <tbody>
                            {tracks.map((item, idx) => {
                              const track = item.track;
                              if (!track) return null;
                              return (
                                <tr
                                  key={track.id || idx}
                                  className="border-b border-gray-800 hover:bg-gray-800 transition cursor-pointer"
                                  onClick={() => handleTrackPlay(track.uri)}
                                >
                                  <td className="px-2 py-3 text-gray-400 text-sm">{idx + 1}</td>
                                  <td className="px-2 py-3 flex items-center gap-3">
                                    {track.album?.images?.[2]?.url ? (
                                      <img
                                        src={track.album.images[2].url}
                                        alt=""
                                        className="w-10 h-10 rounded shadow"
                                      />
                                    ) : (
                                      <div className="w-10 h-10 bg-gray-700 rounded" />
                                    )}
                                    <span className="font-semibold truncate">{track.name}</span>
                                  </td>
                                  <td className="px-2 py-3 text-gray-300 text-sm">
                                    {track.artists.map((artist) => artist.name).join(", ")}
                                  </td>
                                  <td className="px-2 py-3 text-gray-400 text-sm truncate max-w-xs">
                                    {track.album?.name}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
        {playerReady && <PlayerBar />}
      </div>
    </MainAppContext.Provider>
  );
}