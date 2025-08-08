import { createContext } from "react";

export const MainAppContext = createContext({
  accessToken: "",
  userProfile: null,
  playlists: [],
  setPlaylists: () => {},
  selectedPlaylistId: "",
  setSelectedPlaylistId: () => {},
  // Playback state
  player: null,
  setPlayer: () => {},
  deviceId: "",
  setDeviceId: () => {},
  currentTrack: null,
  setCurrentTrack: () => {},
  isPaused: true,
  setIsPaused: () => {},
  position: 0,
  setPosition: () => {},
  playerReady: false,
  setPlayerReady: () => {},
});