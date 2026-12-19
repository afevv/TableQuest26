import { useEffect, useState } from "react"
import { Bar, BarChart, Brush, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import ErrorMessage from "../components/common/ErrorMessage"
import PageHeader from "../components/common/PageHeader"
import PageLayout from "../components/common/PageLayout"
import StatCard from "../components/common/StatCard"
import QuestEditor from "../components/QuestEditor/QuestEditor"
import ChartCard, { cardClass, tooltipStyle } from "../components/Report/ChartCard"
import CreateDepartment from "../components/Report/CreateDepartment"
import downloadReport from "../components/Report/downloadReport"
import Insights from "../components/Report/Insights"
import LiveMonitor from "../components/Report/LiveMonitor"

const QUEST_PATHS = [
  ["exercise", "Exercise quests", "#6366f1"],
  ["social", "Social quests", "#f59e0b"],
]

function Report({ backend }) {
  const { api } = backend
  const [analytics, setAnalytics] = useState(null)
  const [error, setError] = useState("")
  const [resolution, setResolution] = useState("day")
  const [editorPath, setEditorPath] = useState(null)

  // ── Statistics, loaded on open and with the Refresh button ───────────
  async function loadAnalytics() {
    try {
      setAnalytics(await api.get(`/admin/analytics?resolution=${resolution}`))
      setError("")
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  useEffect(() => {
    loadAnalytics()
  }, [api, resolution])

  return (
    <PageLayout backend={backend}>
      <div className="mx-auto max-w-6xl space-y-5">
        <PageHeader
          title="REPORT"
          subtitle="Your decision-making lab: use these numbers to make the office a healthier place to work."
        >
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => downloadReport(analytics)}
              disabled={!analytics}
              className="blue-button px-3 py-1.5 text-sm"
            >
              Download report
            </button>
            <button
              type="button"
              onClick={loadAnalytics}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white/70 hover:border-white/30 hover:text-white"
            >
              Refresh
            </button>
          </div>
        </PageHeader>

        <section>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-white/50">Edit quests</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {QUEST_PATHS.map(([path, label, color]) => (
              <button
                key={path}
                type="button"
                onClick={() => setEditorPath(path)}
                style={{ borderLeftColor: color }}
                className="flex items-center justify-between rounded-2xl border border-l-4 border-white/10 bg-white/[0.04] p-5 text-left hover:bg-white/[0.08]"
              >
                <span>
                  <span className="block text-lg font-bold text-white">{label}</span>
                  <span className="mt-1 block text-sm text-white/55">Add, edit, reorder or hide quests and change levels</span>
                </span>
                <span className="shrink-0 pl-4 text-sm font-bold" style={{ color }}>{"✎ Edit"}</span>
              </button>
            ))}
          </div>
        </section>

        <LiveMonitor api={api} />

        {error ? (
          <section className={cardClass}>
            <ErrorMessage>{error}</ErrorMessage>
            <button
              type="button"
              onClick={loadAnalytics}
              className="blue-button mt-4 px-4 py-2 text-sm"
            >
              Retry
            </button>
          </section>
        ) : !analytics ? (
          <p className="text-white/60">Loading analytics...</p>
        ) : (
          <section className="grid gap-5 lg:grid-cols-2">
            <section className="grid gap-3 sm:grid-cols-2 lg:col-span-2 xl:grid-cols-4">
              {[
                ["Users", analytics.overview.users],
                ["Active this week", `${analytics.report.participationPercent}%`],
                ["Not moving desk (7 days)", analytics.report.notMovingDesk.length],
                ["Meters moved this month", analytics.tableMovements.meters],
              ].map(([label, value]) => (
                <StatCard key={label} label={label} value={value} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4" />
              ))}
            </section>

            <article className={cardClass}>
              <h2 className="text-lg font-bold">Where people get stuck</h2>
              <p className="mt-1 text-sm text-white/50">The quest most users have to do next. A high number can mean it is too hard.</p>
              <ul className="mt-4 space-y-2">
                {analytics.report.stuckQuests.map((item) => (
                  <li key={item.quest} className="flex justify-between rounded-lg bg-white/5 px-4 py-2">
                    <span>{item.quest}</span>
                    <strong>{item.users} users</strong>
                  </li>
                ))}
              </ul>
            </article>

            <ChartCard title="Department race (meters per member)">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.departmentRace.departments} layout="vertical" margin={{ left: 10, right: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" />
                  <XAxis type="number" stroke="#ffffff99" />
                  <YAxis dataKey="name" type="category" width={90} stroke="#ffffff99" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="metersPerMember" isAnimationActive={false} fill="#22c55e" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard wide title={`Table movements this month (${analytics.tableMovements.total})`}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.tableMovements.daily} margin={{ left: 0, right: 12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" />
                  <XAxis dataKey="day" stroke="#ffffff99" />
                  <YAxis allowDecimals={false} stroke="#ffffff99" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="movements" isAnimationActive={false} stroke="#f59e0b" strokeWidth={3} dot={{ r: 4 }} />
                  <Brush dataKey="day" height={18} fill="#242424" stroke="#f59e0b" tickFormatter={(value) => String(value).slice(-5)} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <Insights insights={analytics.insights} resolution={resolution} onResolutionChange={setResolution} />

            <article className={`${cardClass} lg:col-span-2`}>
              <h2 className="text-lg font-bold">Not moving their desk (last 7 days)</h2>
              <p className="mt-1 text-sm text-white/50">These people may need a short intro, or their standing desk could go to someone else.</p>
              <p className="mt-4 text-white/80">
                {analytics.report.notMovingDesk.join(", ") || "Everyone moved their desk this week"}
              </p>
            </article>
          </section>
        )}

        <CreateDepartment backend={backend} onCreated={loadAnalytics} />
      </div>
      {editorPath && <QuestEditor backend={backend} path={editorPath} onClose={() => setEditorPath(null)} />}
    </PageLayout>
  )
}

export default Report
