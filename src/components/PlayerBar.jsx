import React, { useContext, useCallback, useMemo } from "react";
import { FaPlay, FaPause, FaStepForward, FaStepBackward } from "react-icons/fa";
import { MainAppContext } from "./context";

function msToTime(ms) {
  if (!ms && ms !== 0) return "--:--";
  const min = Math.floor(ms / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  return `${min}:${sec < 10 ? "0" : ""}${sec}`;
}

export default function PlayerBar() {
  const {
    player,
    currentTrack,
    isPaused,
    position,
    deviceId,
    playerReady,
  } = useContext(MainAppContext);

  const handlePlayPause = useCallback(() => {
    if (!player) return;
    player.togglePlay();
  }, [player]);

  const handleNext = useCallback(() => {
    if (!player) return;
    player.nextTrack();
  }, [player]);

  const handlePrev = useCallback(() => {
    if (!player) return;
    player.previousTrack();
  }, [player]);

  const progressPercent = useMemo(() => {
    if (!currentTrack || !currentTrack.duration_ms) return 0;
    return Math.min(100, (position / currentTrack.duration_ms) * 100);
  }, [position, currentTrack]);

  if (!playerReady) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 h-20 bg-gray-900 border-t border-gray-800 flex items-center px-8 z-30">
      <div className="flex-1 flex items-center gap-4 min-w-0">
        {currentTrack?.album?.images?.[2]?.url ? (
          <img
            src={currentTrack.album.images[2].url}
            alt="Album Art"
            className="w-12 h-12 rounded shadow mr-4"
          />
        ) : (
          <div className="w-12 h-12 bg-gray-700 rounded shadow mr-4" />
        )}
        <div className="flex flex-col min-w-0">
          <span className="text-white font-semibold text-sm truncate max-w-xs">
            {currentTrack?.name || "No track playing"}
          </span>
          <span className="text-gray-400 text-xs truncate max-w-xs">
            {currentTrack?.artists?.map((a) => a.name).join(", ") || ""}
          </span>
        </div>
      </div>
      <div className="flex flex-col items-center gap-1 w-2/5">
        <div className="flex items-center gap-6">
          <button
            className="text-white hover:text-spotify-green transition"
            onClick={handlePrev}
            aria-label="Previous"
          >
            <FaStepBackward size={22} />
          </button>
          <button
            className="p-2 text-black bg-spotify-green rounded-full hover:scale-110 transition flex items-center justify-center"
            onClick={handlePlayPause}
            aria-label={isPaused ? "Play" : "Pause"}
          >
            {isPaused ? <FaPlay size={22} /> : <FaPause size={22} />}
          </button>
          <button
            className="text-white hover:text-spotify-green transition"
            onClick={handleNext}
            aria-label="Next"
          >
            <FaStepForward size={22} />
          </button>
        </div>
        <div className="flex items-center w-full gap-2">
          <span className="text-xs text-gray-400 w-10 text-right">
            {msToTime(position)}
          </span>
          <div className="flex-1 h-1 bg-gray-700 rounded overflow-hidden">
            <div
              className="h-1 bg-spotify-green transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-xs text-gray-400 w-10 text-left">
            {msToTime(currentTrack?.duration_ms)}
          </span>
        </div>
      </div>
      <div className="flex-1" />
    </div>
  );
}