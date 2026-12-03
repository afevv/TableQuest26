import { useState } from "react";

function AdminPasswordPopup({ backend: { api, setUser }, onClose }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function activate(event) {
    event.preventDefault();
    const result = await api.post("/admin/login", { password });
    if (result.detail) {
      setError("Wrong password");
      return;
    }
    setUser(result);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 p-4">
      <form
        role="dialog"
        aria-labelledby="admin-popup-title"
        onSubmit={activate}
        className="w-full max-w-sm space-y-4 rounded-3xl bg-[#262626] p-6 text-white shadow-xl"
      >
        <h2 id="admin-popup-title" className="text-xl font-bold">Admin password</h2>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-label="Admin password"
          className="h-11 w-full rounded-xl bg-white/10 px-3 text-white outline-none focus:ring-2 focus:ring-[#f59e0b]"
          autoFocus
        />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl px-4 text-sm font-bold text-white/70 hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-11 rounded-xl bg-[#f59e0b] px-4 text-sm font-bold text-black hover:bg-[#d97706]"
          >
            Activate admin mode
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminPasswordPopup;
