import { useEffect, useState } from "react";
import { GameConfigContext } from "../hooks/useGameConfig";

// Loads the game config from the database once. Nothing is shown until it arrives.
function GameConfigProvider({ children }) {
  const [config, setConfig] = useState(null);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/config`)
      .then((response) => response.json())
      .then(setConfig);
  }, []);

  if (!config) return null;

  return <GameConfigContext value={config}>{children}</GameConfigContext>;
}

export default GameConfigProvider;
