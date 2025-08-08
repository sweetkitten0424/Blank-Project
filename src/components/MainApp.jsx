import React, { useEffect, useState } from "react";

export default function MainApp() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const accessToken = localStorage.getItem("spotify_access_token");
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
        setProfile(data);
        setLoading(false);
      } catch (err) {
        console.error(err);
        setError("Failed to fetch profile. Try logging in again.");
        setLoading(false);
      }
    }

    fetchProfile();
  }, []);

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
    <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white">
      <div className="bg-spotify-gray rounded-2xl shadow-lg p-8 flex flex-col items-center">
        {profile?.images?.[0]?.url && (
          <img
            src={profile.images[0].url}
            alt="Profile"
            className="w-32 h-32 rounded-full mb-6 border-4 border-spotify-green shadow"
          />
        )}
        <h1 className="text-3xl font-bold mb-2">{profile?.display_name || "User"}</h1>
        <div className="text-spotify-green mb-1">{profile?.email}</div>
        <div className="text-gray-400">{profile?.country}</div>
        <div className="mt-8">
          <button
            className="px-8 py-3 rounded-full bg-spotify-green text-black font-bold shadow hover:scale-105 transition"
            onClick={() => {
              localStorage.clear();
              window.location = "/";
            }}
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}