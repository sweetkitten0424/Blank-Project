import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import SpotifyLogin from "./components/SpotifyLogin";

// Placeholder components for Callback and MainApp
function Callback() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white">
      <h2 className="text-2xl font-bold mb-4">Callback</h2>
      <p>Handling Spotify authentication...</p>
    </div>
  );
}

function MainApp() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white">
      <h2 className="text-2xl font-bold mb-4">Spotify Clone Main App</h2>
      <p>Welcome to your Spotify Clone!</p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SpotifyLogin />} />
        <Route path="/callback" element={<Callback />} />
        <Route path="/app" element={<MainApp />} />
      </Routes>
    </BrowserRouter>
  );
}