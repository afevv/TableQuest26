import { useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/react";
import { apiFetch } from "../utils/api";

// After a Clerk sign-in, registers/loads the user in our backend.
// The backend reads the Clerk id from the token; that id is the user's id everywhere.
export function useCurrentUser() {
  const { isSignedIn, getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!isSignedIn || !clerkUser) return;
    let cancelled = false;
    apiFetch(getToken, "/auth/login", {
      method: "POST",
      body: JSON.stringify({ name: clerkUser.fullName || clerkUser.username }),
    })
      .then((loggedIn) => {
        if (!cancelled) setUser(loggedIn);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, clerkUser, getToken]);

  return isSignedIn ? user : null;
}
