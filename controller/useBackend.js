import { useEffect, useMemo, useState } from "react";
import { useAuth, useUser } from "@clerk/react";
import { createApi } from "./api";

export function useBackend() {
  const { isSignedIn, getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const api = useMemo(() => createApi(getToken), [getToken]);
  const [config, setConfig] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!isSignedIn || !clerkUser) return;
    api.get("/config").then(setConfig);
    api
      .post("/login", {
        name: clerkUser.fullName || clerkUser.username,
        avatarUrl: clerkUser.imageUrl,
      })
      .then(setUser);
  }, [isSignedIn, clerkUser, api]);

  return { api, config, user, setUser, isLoading: !config || !user };
}
