import { useState } from "react"
import { Brush, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { cardClass, tooltipStyle } from "./ChartCard"

const MODES = [
  ["movements", "Movements"],
  ["quests", "Quest activity"],
]

function Insights({ insights, resolution, onResolutionChange }) {
  const [mode, setMode] = useState("movements")
  const rows = insights[mode]

  return (
    <article className={`${cardClass} lg:col-span-2`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Last 7 days</h2>
          <p className="mt-1 text-sm text-white/50">When people move their desks and do quests.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {MODES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={`rounded-lg px-3 py-2 text-xs font-bold ${mode === value ? "bg-[#f59e0b] text-black" : "border border-white/15 text-white/65 hover:bg-white/10"}`}
            >
              {label}
            </button>
          ))}
          <select
            value={resolution}
            onChange={(event) => onResolutionChange(event.target.value)}
            className="rounded-lg border border-white/15 bg-[#171717] px-3 py-2 text-xs font-bold text-white/75 outline-none"
          >
            <option value="day">By day</option>
            <option value="hour">By hour</option>
          </select>
        </div>
      </div>
      <div className="mt-4 h-80">
        {rows.length === 0 ? (
          <p className="pt-10 text-sm text-white/50">Nothing recorded in the last 7 days.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ left: 0, right: 12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" />
              <XAxis dataKey="time" stroke="#ffffff99" />
              <YAxis yAxisId="left" allowDecimals={false} stroke="#ffffff99" />
              <YAxis yAxisId="right" orientation="right" unit={mode === "movements" ? " m" : " XP"} stroke="#ffffff99" />
              <Tooltip contentStyle={tooltipStyle} />
              {mode === "movements" ? (
                <>
                  <Line yAxisId="left" type="monotone" dataKey="movements" isAnimationActive={false} stroke="#f59e0b" strokeWidth={3} dot={false} />
                  <Line yAxisId="right" type="monotone" dataKey="meters" isAnimationActive={false} stroke="#22c55e" strokeWidth={2.5} dot={false} />
                </>
              ) : (
                <>
                  <Line yAxisId="left" type="monotone" dataKey="completions" isAnimationActive={false} stroke="#6366f1" strokeWidth={3} dot={false} />
                  <Line yAxisId="right" type="monotone" dataKey="xp" isAnimationActive={false} stroke="#ec4899" strokeWidth={2.5} dot={false} />
                </>
              )}
              <Brush dataKey="time" height={18} fill="#242424" stroke="#f59e0b" tickFormatter={(value) => String(value).slice(-5)} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </article>
  )
}

export default Insights
