import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID || "YOUR_SPOTIFY_CLIENT_ID";
const redirectUri = import.meta.env.VITE_REDIRECT_URI || "http://localhost:5173/callback";

export default function Callback() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    async function handleOAuthCallback() {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      if (!code) {
        setError("Missing code parameter in callback.");
        setLoading(false);
        return;
      }
      const codeVerifier = localStorage.getItem("spotify_pkce_verifier");
      if (!codeVerifier) {
        setError("Missing PKCE code verifier.");
        setLoading(false);
        return;
      }

      try {
        const body = new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          code_verifier: codeVerifier,
        });

        const response = await fetch("https://accounts.spotify.com/api/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString(),
        });

        if (!response.ok) {
          const text = await response.text();
          throw new Error(`Token exchange failed: ${text}`);
        }

        const data = await response.json();
        localStorage.setItem("spotify_access_token", data.access_token);
        localStorage.setItem("spotify_refresh_token", data.refresh_token || "");
        localStorage.setItem("spotify_token_expires_in", data.expires_in.toString());
        setLoading(false);

        // Clean up verifier
        localStorage.removeItem("spotify_pkce_verifier");
        navigate("/app", { replace: true });
      } catch (err) {
        console.error(err);
        setError("Failed to exchange code for token. See console for details.");
        setLoading(false);
      }
    }

    handleOAuthCallback();
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black text-white text-xl">
        Authenticating with Spotify&hellip;
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-black text-red-400">
        <div className="text-2xl font-bold mb-4">Authentication Error</div>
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

  return null;
}