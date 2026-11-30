import { useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { apiFetch } from "../utils/api";

// The user's department, saved in the backend. Empty string means None.
export function useDepartment() {
  const { isSignedIn, getToken } = useAuth();
  const [department, setLocalDepartment] = useState("");

  useEffect(() => {
    if (!isSignedIn) return;
    let cancelled = false;
    apiFetch(getToken, "/users/me")
      .then((user) => {
        if (!cancelled) setLocalDepartment(user.department ?? "");
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, getToken]);

  function setDepartment(value) {
    setLocalDepartment(value);
    apiFetch(getToken, "/users/me/department", {
      method: "PUT",
      body: JSON.stringify({ department: value || null }),
    }).catch(() => {});
  }

  return [department, setDepartment];
}
