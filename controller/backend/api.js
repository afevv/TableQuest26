const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

export function createApi(getToken) {
  async function request(method, path, body) {
    const token = await getToken();
    let response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      throw new Error(`error reaching the backend at ${API_URL}, error: ${error.message}`);
    }

    if (response.status === 204) return null;

    const result = await response.json();
    if (!response.ok) {
      const detail = typeof result?.detail === "string" ? result.detail : `Request failed (${response.status})`;
      throw new Error(detail);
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
