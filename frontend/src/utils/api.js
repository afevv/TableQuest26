// Calls the backend with the Clerk session token, so it knows who the user is.
export async function apiFetch(getToken, path, options = {}) {
  const token = await getToken();
  const response = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  if (!response.ok) throw new Error(`${path} failed with ${response.status}`);
  return response.status === 204 ? null : response.json();
}
