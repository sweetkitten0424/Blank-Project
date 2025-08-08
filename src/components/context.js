import { createContext } from "react";

export const MainAppContext = createContext({
  accessToken: "",
  userProfile: null,
  playlists: [],
  setPlaylists: () => {},
  selectedPlaylistId: "",
  setSelectedPlaylistId: () => {},
});