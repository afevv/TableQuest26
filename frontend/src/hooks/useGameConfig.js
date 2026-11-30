import { createContext, useContext } from "react";

// Numbers shared with the backend (levels, settings). They come from the database through GET /config.
export const GameConfigContext = createContext(null);

export const useGameConfig = () => useContext(GameConfigContext);
