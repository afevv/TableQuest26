const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

export function createApi(getToken) {
  async function request(method, path, body) {
    const token = await getToken();
    if (!token) {
      throw new Error("Invalid or missing session token");
    }

    let response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      throw new Error(`Can't reach the backend at ${API_URL} (${error.message})`);
    }

    if (response.status === 204) return null;

    // Some server errors return HTML instead of JSON..
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      if (typeof result?.detail === "string") throw new Error(result.detail);
      // FastAPI uses 422 for invalid request fields.
      if (response.status === 422) throw new Error("Some fields are missing or not valid");
      throw new Error(`Request failed (${response.status})`);
    }
    return result;
  }

  return {
    get: (path) => request("GET", path),
    post: (path, body) => request("POST", path, body),
    put: (path, body) => request("PUT", path, body),
    delete: (path) => request("DELETE", path),
  };
}
