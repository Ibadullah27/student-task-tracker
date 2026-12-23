// The backend address comes from frontend/.env
const API_URL = import.meta.env.VITE_API_URL;

// Sends a request to the backend and returns its JSON.
// Throws an error with a friendly message if anything goes wrong.
export async function sendRequest(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`; // proves who we are

  let response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch fails like this when the server cannot be reached
    throw new Error("Could not reach the server. Please try again in a moment.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.message || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}
