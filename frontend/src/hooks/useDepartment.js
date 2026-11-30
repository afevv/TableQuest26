import { DEPARTMENTS } from "../data/departments";
import { useSavedState } from "./useSavedState";

// Empty string shows None and then user shoud choose department.

export function useDepartment() {
  return useSavedState("tablequest-department", "", (saved) =>
    DEPARTMENTS.includes(saved) ? saved : ""
  );
}
