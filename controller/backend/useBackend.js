import { useEffect, useMemo, useState } from "react";
import { useAuth, useUser } from "@clerk/react";
import { createApi } from "./api";

export function useBackend() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const api = useMemo(() => createApi(getToken), [getToken]);
  const [config, setConfig] = useState(null);
  const [user, setUser] = useState(null);
  const [paths, setPaths] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !clerkUser) return;
    const showError = (requestError) => setError(requestError.message);
    api.get("/config").then(setConfig).catch(showError);
    Promise.all([api.get("/paths/exercise"), api.get("/paths/social")])
      .then(([exercise, social]) => setPaths({ exercise, social }))
      .catch(showError);
    api
      .post("/login", {
        name: clerkUser.fullName || clerkUser.username,
        avatarUrl: clerkUser.imageUrl,
      })
      .then(setUser)
      .catch(showError);
  }, [isLoaded, isSignedIn, clerkUser, api]);

  const hasUser = Boolean(user);

  // check the desk height every 3 seconds so space journey and desk quests see the movement
  useEffect(() => {
    if (!hasUser) return;
    const timer = setInterval(async () => {
      const result = await api.get("/me/desk").catch(() => null);
      if (result?.traveled === undefined) return;
      const positionMm = result.desk.state.position_mm;
      setUser((current) => ({ ...current, desk: { ...current.desk, traveled: result.traveled, positionMm } }));
    }, 3000);
    return () => clearInterval(timer);
  }, [hasUser, api]);

  const adminMode = user?.role === "admin" && user?.adminMode === true;

  // Flips the switch straight away, and back again if the backend did not save it
  async function setAdminMode(newAdminMode) {
    setUser((current) => ({ ...current, adminMode: newAdminMode }));
    try {
      await api.put("/me/admin-mode", { adminMode: newAdminMode });
    } catch {
      setUser((current) => ({ ...current, adminMode: !newAdminMode }));
    }
  }

  async function reloadPath(kind) {
    const path = await api.get(`/paths/${kind}`);
    setPaths((current) => ({ ...current, [kind]: path }));
  }

  async function reloadUser() {
    setUser(await api.get("/me"));
  }

  return {
    api,
    config,
    setConfig,
    user,
    setUser,
    paths,
    reloadPath,
    reloadUser,
    adminMode,
    setAdminMode,
    isLoading: !config || !user || !paths,
    error,
  };
}
