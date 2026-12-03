import { useState } from "react";
import Sidebar from "../components/Sidebar";

function AdminPassword({ backend: { api, setUser } }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function unlock(event) {
    event.preventDefault();
    const result = await api.post("/admin/login", { password });
    if (result.detail) {
      setError("Wrong password");
      return;
    }
    setUser(result);
  }

  return (
    <form onSubmit={unlock} className="max-w-sm space-y-3 rounded-3xl bg-[#262626] p-6">
      <h2 className="text-xl font-bold text-white">Admin password</h2>
      <input
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        className="h-11 w-full rounded-xl bg-white/10 px-3 text-white"
        autoFocus
      />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button
        type="submit"
        className="h-11 w-full rounded-xl bg-[#f59e0b] text-sm font-bold text-black hover:bg-[#d97706]"
      >
        Unlock
      </button>
    </form>
  );
}

function Admin({ backend }) {
  const isAdmin = backend.user.role === "admin";

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <section className="min-h-screen min-w-0 flex-1 bg-[#171717] px-8 py-4 text-white">
        <div className="mx-auto max-w-[1000px] space-y-5">
          <h1 className="mt-5 text-[#f59e0b]/75 font-bold text-sm md:text-base lg:text-lg xl:text-xl">ADMINISTRATOR</h1>
          {isAdmin ? <p className="text-white/70">You are an admin.</p> : <AdminPassword backend={backend} />}
        </div>
      </section>
    </div>
  );
}

export default Admin;
