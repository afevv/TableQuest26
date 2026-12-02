import { useEffect, useState } from "react";

export function useSavedState(key, initialValue, clean = (value) => value) {
  const [value, setValue] = useState(() => {
    const getInitial = () =>
      typeof initialValue === "function" ? initialValue() : initialValue;

    const saved = JSON.parse(localStorage.getItem(key));
    return saved === null ? getInitial() : clean(saved);
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}
