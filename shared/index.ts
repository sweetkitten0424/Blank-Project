// Shared types between frontend and backend will go here.
export interface PlayerState {
  id: string;
  position: [number, number, number];
  rotation: [number, number, number];
}