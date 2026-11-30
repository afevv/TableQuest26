import { useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/react";

// After a Clerk sign-in, registers/loads the user in our backend.
// The backend reads the Clerk id from the token; that id is the user's id everywhere.
export function useCurrentUser() {
  const { isSignedIn, getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!isSignedIn || !clerkUser) return;
    let cancelled = false;
    (async () => {
      const token = await getToken();
      const res = await fetch(`${import.meta.env.VITE_API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: clerkUser.fullName || clerkUser.username }),
      });
      if (!cancelled && res.ok) setUser(await res.json());
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, clerkUser, getToken]);

  return isSignedIn ? user : null;
}
