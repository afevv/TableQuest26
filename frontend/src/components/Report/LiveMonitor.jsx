import { useEffect, useState } from "react"
import ErrorMessage from "../common/ErrorMessage"
import { cardClass } from "./ChartCard"

function LiveMonitor({ api }) {
  const [show, setShow] = useState(false)
  const [desks, setDesks] = useState(null)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!show) {
      setDesks(null)
      return undefined
    }

    async function loadDesks() {
      try {
        const result = await api.get("/admin/simulator")
        setDesks(result.desks)
        setError("")
      } catch (requestError) {
        setError(requestError.message)
      }
    }

    loadDesks()
    const timer = setInterval(loadDesks, 1000)
    return () => clearInterval(timer)
  }, [api, show])

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Live simulator monitor</h2>
          <p className="mt-1 text-sm text-white/55">Live desk data from the simulator API.</p>
        </div>
        <button
          type="button"
          onClick={() => setShow((current) => !current)}
          className={`rounded-xl px-4 py-2.5 text-sm font-bold ${show ? "bg-[#22c55e] text-black hover:bg-[#4ade80]" : "border border-white/15 text-white/80 hover:bg-white/10"}`}
        >
          {show ? "Hide live monitor" : "Show live monitor"}
        </button>
      </div>
      {show && (
        <>
          {desks === null && !error && <p className="mt-4 text-sm text-white/60">Loading simulator tables...</p>}
          <ErrorMessage className="mt-4">{error}</ErrorMessage>
          {desks?.length === 0 && <p className="mt-4 text-sm text-white/55">No simulator desks found.</p>}
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {desks?.map((desk) => (
              <article key={desk.deskId} className="rounded-2xl bg-[#171717] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-white">{desk.config?.name ?? desk.deskId}</h3>
                    <p className="mt-1 text-xs text-white/50">{desk.user || "Unassigned"} · {desk.department || "No department"}</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-[10px] font-black uppercase ${desk.state?.status === "Normal" ? "bg-green-500/15 text-green-300" : "bg-red-500/15 text-red-300"}`}>
                    {desk.state?.status ?? "Unknown"}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <p className="rounded-lg bg-white/5 px-3 py-2"><span className="block text-[10px] uppercase text-white/40">Height</span><strong>{desk.state?.position_mm} mm</strong></p>
                  <p className="rounded-lg bg-white/5 px-3 py-2"><span className="block text-[10px] uppercase text-white/40">Speed</span><strong>{desk.state?.speed_mms} mm/s</strong></p>
                </div>
                <p className="mt-3 text-xs text-white/45">Cycles: {desk.usage?.sitStandCounter ?? 0} · Activations: {desk.usage?.activationsCounter ?? 0}</p>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default LiveMonitor
