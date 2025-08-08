import React from "react";
import { FaPlay, FaPause, FaStepForward, FaStepBackward } from "react-icons/fa";

export default function PlayerBar() {
  // Placeholder static info for now
  return (
    <div className="fixed bottom-0 left-0 right-0 h-20 bg-gray-900 border-t border-gray-800 flex items-center px-8 z-30">
      <div className="flex-1 flex items-center gap-4">
        <div className="w-12 h-12 bg-gray-700 rounded shadow mr-4"></div>
        <div className="flex flex-col">
          <span className="text-white font-semibold text-sm">
            Song Title (placeholder)
          </span>
          <span className="text-gray-400 text-xs">
            Artist Name (placeholder)
          </span>
        </div>
      </div>
      <div className="flex items-center gap-6">
        <button className="text-white hover:text-spotify-green transition">
          <FaStepBackward size={22} />
        </button>
        <button className="p-2 text-black bg-spotify-green rounded-full hover:scale-110 transition">
          <FaPlay size={22} />
        </button>
        <button className="text-white hover:text-spotify-green transition">
          <FaStepForward size={22} />
        </button>
      </div>
    </div>
  );
}