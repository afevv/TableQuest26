import { useEffect, useRef, useState } from "react"
import {
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import Sidebar from "../components/Sidebar"
import QuestEditor from "../components/QuestEditor/QuestEditor"

const cardClass = "rounded-2xl border border-white/10 bg-white/[0.04] p-5"

function ChartCard({ title, children }) {
  return (
    <article className={`${cardClass} min-w-0 resize`} style={{ resize: "both", overflow: "auto", minHeight: 330, minWidth: 320 }}>
      <h2 className="mb-4 text-lg font-bold text-white">{title}</h2>
      <div className="h-64 min-w-[280px]">{children}</div>
    </article>
  )
}

function errorText(result) {
  return typeof result?.detail === "string" ? result.detail : "Could not load analytics"
}

function AnimatedNumber({ value, decimals = 0, suffix = "" }) {
  const target = Number(value) || 0
  const previous = useRef(target)
  const [display, setDisplay] = useState(target)
  const [isChanging, setIsChanging] = useState(false)
  const [changeDirection, setChangeDirection] = useState(null)

  useEffect(() => {
    const startValue = previous.current
    const startTime = performance.now()
    const duration = 450
    const changed = startValue !== target
    let frame
    let highlight

    if (changed) {
      setIsChanging(true)
      setChangeDirection(target > startValue ? "up" : "down")
      highlight = window.setTimeout(() => setIsChanging(false), duration)
    }

    function animate(time) {
      const progress = Math.min(1, (time - startTime) / duration)
      const eased = 1 - (1 - progress) ** 3
      setDisplay(startValue + (target - startValue) * eased)
      if (progress < 1) frame = requestAnimationFrame(animate)
      else previous.current = target
    }

    frame = requestAnimationFrame(animate)
    return () => {
      cancelAnimationFrame(frame)
      if (highlight) window.clearTimeout(highlight)
    }
  }, [target])

  return (
    <span className={`inline-block rounded px-1 transition-colors duration-300 ${isChanging ? (changeDirection === "up" ? "bg-green-500/25 text-green-300" : "bg-red-500/25 text-red-300") : ""}`}>
      {display.toFixed(decimals)}{suffix}
    </span>
  )
}

function AdminPage({ backend }) {
  const { api, config, setConfig } = backend
  const [analytics, setAnalytics] = useState(null)
  const hasLoadedAnalytics = useRef(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [resolution, setResolution] = useState("day")
  const [insightMode, setInsightMode] = useState("height")
  const [error, setError] = useState("")
  const [name, setName] = useState("")
  const [message, setMessage] = useState("")
  const [editorPath, setEditorPath] = useState(null)
  const [showSimulator, setShowSimulator] = useState(false)
  const [simulator, setSimulator] = useState(null)
  const [simulatorError, setSimulatorError] = useState("")
  const [isSimulatorLoading, setIsSimulatorLoading] = useState(false)
  const [isSimulatorRefreshing, setIsSimulatorRefreshing] = useState(false)
  const simulatorRequestInFlight = useRef(false)
  const hasLoadedSimulator = useRef(false)

  async function loadAnalytics() {
    if (hasLoadedAnalytics.current) setIsRefreshing(true)
    else setIsLoading(true)
    setError("")
    try {
      const result = await api.get(`/admin/analytics?resolution=${resolution}`)
      if (result?.detail || !result?.departmentRace || !result?.collectiveProgress || !result?.tableMovements) {
        setError(errorText(result))
        return
      }
      setAnalytics(result)
      hasLoadedAnalytics.current = true
    } catch (requestError) {
      setError(requestError.message || "Could not load analytics")
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadAnalytics()
    const timer = window.setInterval(loadAnalytics, 5000)
    return () => window.clearInterval(timer)
  }, [api, resolution])

  async function loadSimulator() {
    if (simulatorRequestInFlight.current) return
    simulatorRequestInFlight.current = true
    setIsSimulatorRefreshing(true)
    if (!hasLoadedSimulator.current) setIsSimulatorLoading(true)
    try {
      const result = await api.get("/admin/simulator")
      setSimulator(result.desks ?? [])
      hasLoadedSimulator.current = true
      setSimulatorError("")
    } catch (requestError) {
      setSimulatorError(requestError.message || "Could not load simulator data")
    } finally {
      simulatorRequestInFlight.current = false
      setIsSimulatorLoading(false)
      setIsSimulatorRefreshing(false)
    }
  }

  useEffect(() => {
    if (!showSimulator) {
      setSimulator(null)
      setSimulatorError("")
      hasLoadedSimulator.current = false
      setIsSimulatorLoading(false)
      setIsSimulatorRefreshing(false)
      return undefined
    }
    setIsSimulatorLoading(true)
    loadSimulator()
    const timer = window.setInterval(loadSimulator, 500)
    return () => window.clearInterval(timer)
  }, [api, showSimulator])

  async function createDepartment(event) {
    event.preventDefault()
    setMessage("")
    try {
      const result = await api.post("/admin/departments", { name })
      if (result?.detail) {
        setMessage(errorText(result))
        return
      }
      setConfig((current) => ({ ...current, departments: result.departments }))
      setName("")
      setMessage("Department created")
      await loadAnalytics()
    } catch (requestError) {
      setMessage(requestError.message || "Could not create department")
    }
  }

  const race = analytics?.departmentRace
  const progress = analytics?.collectiveProgress ?? []
  const insights = analytics?.insights ?? { height: [], movements: [], quests: [] }
  const insightTimes = [...new Set(insights.height.map((item) => item.time))]
  const heightDepartments = [...new Set(insights.height.map((item) => item.department))]
  const heightChart = insightTimes.map((time) => {
    const point = { time }
    heightDepartments.forEach((department) => {
      const item = insights.height.find((row) => row.time === time && row.department === department)
      point[department] = item?.averageHeight ?? null
    })
    return point
  })
  const chartColors = ["#22c55e", "#6366f1", "#f59e0b", "#ec4899", "#38bdf8", "#f97316"]

  return (
    <div className="flex min-h-screen">
      <Sidebar backend={backend} />
      <main className="min-h-screen min-w-0 flex-1 bg-[#171717] p-6 text-white">
        <div className="mx-auto max-w-6xl space-y-5">
          <header className="rounded-3xl border border-[#f59e0b]/20 bg-gradient-to-br from-[#2b2417] via-[#201f1d] to-[#1d2430] p-6 shadow-lg">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#f59e0b]">TableQuest - Administrator Mode</p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-black text-white md:text-3xl">Administrator Page</h1>
                <p className="mt-1 text-sm text-white/60">Track movement, progress, and the teams using TableQuest.</p>
              </div>
              <button
                type="button"
                onClick={loadAnalytics}
                disabled={isLoading || isRefreshing}
                className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white/80 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading || isRefreshing ? "Updating..." : "Refresh data"}
              </button>
            </div>
          </header>

          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Live simulator monitor</h2>
                <p className="mt-1 text-sm text-white/55">Optional live desk data from the simulator API. It is separate from physical desk controls.</p>
              </div>
              <div className="flex items-center gap-3">
                <span aria-live="polite" className="h-4 text-xs text-white/40">
                  {isSimulatorRefreshing && !isSimulatorLoading ? "Updating live data..." : "\u00a0"}
                </span>
                <button
                  type="button"
                  onClick={() => setShowSimulator((current) => !current)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold ${showSimulator ? "bg-[#22c55e] text-black hover:bg-[#4ade80]" : "border border-white/15 text-white/80 hover:bg-white/10"}`}
                >
                  {showSimulator ? "Hide live monitor" : "Show live monitor"}
                </button>
              </div>
            </div>
            {showSimulator && (
              <>
                {isSimulatorLoading && <p className="mt-4 text-sm text-white/60">Loading simulator tables...</p>}
                {simulatorError && <p className="mt-4 rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-300">{simulatorError}</p>}
                {!isSimulatorLoading && !simulatorError && simulator?.length === 0 && <p className="mt-4 text-sm text-white/55">No simulator desks found.</p>}
                <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {simulator?.map((desk) => (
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
                        <p className="rounded-lg bg-white/5 px-3 py-2"><span className="block text-[10px] uppercase text-white/40">Height</span><strong><AnimatedNumber value={desk.state?.position_mm} suffix=" mm" /></strong></p>
                        <p className="rounded-lg bg-white/5 px-3 py-2"><span className="block text-[10px] uppercase text-white/40">Speed</span><strong><AnimatedNumber value={desk.state?.speed_mms} suffix=" mm/s" /></strong></p>
                      </div>
                      <p className="mt-3 text-xs text-white/45">Cycles: {desk.usage?.sitStandCounter ?? 0} · Activations: {desk.usage?.activationsCounter ?? 0}</p>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className={`${cardClass} flex flex-wrap items-center justify-between gap-4`}>
            <div>
              <h2 className="text-lg font-bold">Quest management</h2>
              <p className="mt-1 text-sm text-white/55">Edit quests and level settings from one place.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEditorPath("exercise")}
                className="rounded-xl border border-[#6366f1] px-4 py-2.5 text-sm font-bold text-[#a5b4fc] hover:bg-[#6366f1]/15"
              >
                Exercise quests
              </button>
              <button
                type="button"
                onClick={() => setEditorPath("social")}
                className="rounded-xl border border-[#f59e0b] px-4 py-2.5 text-sm font-bold text-[#fbbf24] hover:bg-[#f59e0b]/15"
              >
                Social quests
              </button>
            </div>
          </section>

          {isLoading ? (
            <p className="text-white/60">Loading analytics…</p>
          ) : error ? (
            <section className={cardClass}>
              <p className="text-red-300">{error}</p>
              <button
                type="button"
                onClick={loadAnalytics}
                className="mt-4 rounded-xl bg-[#2d6fd6] px-4 py-2 text-sm font-bold text-white hover:bg-[#235fb8]"
              >
                Retry
              </button>
            </section>
          ) : (
            <section className="grid gap-5 lg:grid-cols-2">
              <section className="grid gap-3 sm:grid-cols-2 lg:col-span-2 xl:grid-cols-4">
                {[
                  ["Users", analytics.overview.users],
                  ["Active this month", analytics.overview.activeUsers],
                  ["Total XP", analytics.overview.totalXp],
                  ["Movement meters", analytics.tableMovements.meters],
                ].map(([label, value]) => (
                  <article key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-white/45">{label}</p>
                    <p className="mt-2 text-2xl font-black text-white">{value}</p>
                  </article>
                ))}
              </section>

              <ChartCard title="Collective progress">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={progress} margin={{ left: 0, right: 12, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" />
                    <XAxis dataKey="path" stroke="#ffffff99" />
                    <YAxis stroke="#ffffff99" />
                    <Tooltip contentStyle={{ background: "#242424", border: "0", borderRadius: 8 }} />
                    <Bar dataKey="totalXp" isAnimationActive={false} fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Department race progress">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={race.departments} layout="vertical" margin={{ left: 10, right: 12 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" />
                    <XAxis type="number" stroke="#ffffff99" />
                    <YAxis dataKey="name" type="category" width={90} stroke="#ffffff99" />
                    <Tooltip contentStyle={{ background: "#242424", border: "0", borderRadius: 8 }} />
                    <Bar dataKey="meters" isAnimationActive={false} fill="#22c55e" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title={`Total table movements (${analytics.tableMovements.total})`}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.tableMovements.daily} margin={{ left: 0, right: 12, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" />
                    <XAxis dataKey="day" stroke="#ffffff99" />
                    <YAxis allowDecimals={false} stroke="#ffffff99" />
                    <Tooltip contentStyle={{ background: "#242424", border: "0", borderRadius: 8 }} />
                    <Line type="monotone" dataKey="movements" isAnimationActive={false} stroke="#f59e0b" strokeWidth={3} dot={{ r: 4 }} />
                    <Brush dataKey="day" height={18} fill="#242424" stroke="#f59e0b" tickFormatter={(value) => String(value).slice(-5)} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>

              <article className={`${cardClass} lg:col-span-2`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">Operational insights</h2>
                    <p className="mt-1 text-sm text-white/50">Simulator history is sampled while the live monitor is open.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[['height', 'Average height'], ['movements', 'Movements'], ['quests', 'Quest activity']].map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setInsightMode(value)}
                        className={`rounded-lg px-3 py-2 text-xs font-bold ${insightMode === value ? "bg-[#f59e0b] text-black" : "border border-white/15 text-white/65 hover:bg-white/10"}`}
                      >
                        {label}
                      </button>
                    ))}
                    <select
                      value={resolution}
                      onChange={(event) => setResolution(event.target.value)}
                      className="rounded-lg border border-white/15 bg-[#171717] px-3 py-2 text-xs font-bold text-white/75 outline-none"
                    >
                      <option value="day">By day</option>
                      <option value="hour">By hour</option>
                    </select>
                  </div>
                </div>
                <div className="mt-4 h-80">
                  {insightMode === "height" && (
                    heightChart.length === 0 ? <p className="pt-10 text-sm text-white/50">No simulator height history yet. Open the live simulator monitor to start collecting it.</p> : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={heightChart} margin={{ left: 0, right: 12, bottom: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" />
                          <XAxis dataKey="time" stroke="#ffffff99" />
                          <YAxis domain={[680, 1320]} unit=" mm" stroke="#ffffff99" />
                          <Tooltip contentStyle={{ background: "#242424", border: "0", borderRadius: 8 }} />
                          {heightDepartments.map((department, index) => (
                            <Line key={department} type="monotone" dataKey={department} name={department} isAnimationActive={false} stroke={chartColors[index % chartColors.length]} strokeWidth={2.5} dot={false} connectNulls />
                          ))}
                          <Brush dataKey="time" height={18} fill="#242424" stroke="#22c55e" tickFormatter={(value) => String(value).slice(-5)} />
                        </LineChart>
                      </ResponsiveContainer>
                    )
                  )}
                  {insightMode === "movements" && (
                    insights.movements.length === 0 ? <p className="pt-10 text-sm text-white/50">No movement history has been recorded in the selected period.</p> : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={insights.movements} margin={{ left: 0, right: 12, bottom: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" />
                          <XAxis dataKey="time" stroke="#ffffff99" />
                          <YAxis yAxisId="left" allowDecimals={false} stroke="#ffffff99" />
                          <YAxis yAxisId="right" orientation="right" unit=" m" stroke="#ffffff99" />
                          <Tooltip contentStyle={{ background: "#242424", border: "0", borderRadius: 8 }} />
                          <Line yAxisId="left" type="monotone" dataKey="movements" isAnimationActive={false} stroke="#f59e0b" strokeWidth={3} dot={false} />
                          <Line yAxisId="right" type="monotone" dataKey="meters" isAnimationActive={false} stroke="#22c55e" strokeWidth={2.5} dot={false} />
                          <Brush dataKey="time" height={18} fill="#242424" stroke="#f59e0b" tickFormatter={(value) => String(value).slice(-5)} />
                        </LineChart>
                      </ResponsiveContainer>
                    )
                  )}
                  {insightMode === "quests" && (
                    insights.quests.length === 0 ? <p className="pt-10 text-sm text-white/50">No completed quests have been recorded in the selected period.</p> : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={insights.quests} margin={{ left: 0, right: 12, bottom: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" />
                          <XAxis dataKey="time" stroke="#ffffff99" />
                          <YAxis allowDecimals={false} stroke="#ffffff99" />
                          <Tooltip contentStyle={{ background: "#242424", border: "0", borderRadius: 8 }} />
                          <Line type="monotone" dataKey="completions" isAnimationActive={false} stroke="#6366f1" strokeWidth={3} dot={false} />
                          <Line type="monotone" dataKey="xp" isAnimationActive={false} stroke="#ec4899" strokeWidth={2.5} dot={false} />
                          <Brush dataKey="time" height={18} fill="#242424" stroke="#6366f1" tickFormatter={(value) => String(value).slice(-5)} />
                        </LineChart>
                      </ResponsiveContainer>
                    )
                  )}
                </div>
              </article>

              <article className={cardClass}>
                <h2 className="text-lg font-bold">Water consumption</h2>
                <p className="mt-3 text-white/60">{analytics.waterConsumption.reason}</p>
              </article>
            </section>
          )}

          <section className={cardClass}>
            <h2 className="text-lg font-bold">Create department</h2>
            <form onSubmit={createDepartment} className="mt-4 flex max-w-xl flex-wrap gap-3">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Department name"
                required
                maxLength={100}
                className="h-11 min-w-60 flex-1 rounded-xl border border-white/15 bg-[#171717] px-4 text-white outline-none focus:border-[#f59e0b]"
              />
              <button type="submit" className="h-11 rounded-xl bg-[#f59e0b] px-5 font-bold text-black hover:bg-[#fbbf24]">
                Add department
              </button>
            </form>
            {message && <p className="mt-3 text-sm text-white/70">{message}</p>}
            <p className="mt-3 text-sm text-white/50">Current: {config?.departments?.join(", ") || "None"}</p>
          </section>
        </div>
        {editorPath && <QuestEditor backend={backend} path={editorPath} onClose={() => setEditorPath(null)} />}
      </main>
    </div>
  )
}

export default AdminPage
