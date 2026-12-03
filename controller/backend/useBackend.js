import { useEffect, useMemo, useState } from "react";
import { useAuth, useUser } from "@clerk/react";
import { createApi } from "./api";

export function useBackend() {
  const { isSignedIn, getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const api = useMemo(() => createApi(getToken), [getToken]);
  const [config, setConfig] = useState(null);
  const [user, setUser] = useState(null);
  const [paths, setPaths] = useState(null);

  useEffect(() => {
    if (!isSignedIn || !clerkUser) return;
    api.get("/config").then(setConfig);
    Promise.all([api.get("/paths/exercise"), api.get("/paths/social")]).then(
      ([exercise, social]) => setPaths({ exercise, social })
    );
    api
      .post("/login", {
        name: clerkUser.fullName || clerkUser.username,
        avatarUrl: clerkUser.imageUrl,
      })
      .then(setUser);
  }, [isSignedIn, clerkUser, api]);

  const adminMode = user?.role === "admin" && user?.adminMode === true;

  function setAdminMode(newAdminMode) {
    setUser((current) => ({ ...current, adminMode: newAdminMode }));
    api.put("/me/admin-mode", { adminMode: newAdminMode });
  }

  return {
    api,
    config,
    setConfig,
    user,
    setUser,
    paths,
    adminMode,
    setAdminMode,
    isLoading: !config || !user || !paths,
  };
}
