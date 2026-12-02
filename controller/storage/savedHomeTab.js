const KEY = "tablequest-home-mode";

export function getSavedHomeTab() {
  return localStorage.getItem(KEY) === "social" ? "social" : "exercise";
}

export function saveHomeTab(mode) {
  localStorage.setItem(KEY, mode);
}
