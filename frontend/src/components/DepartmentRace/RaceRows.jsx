import { formatDistance } from "../../../../controller/spaceJourney/milestones"

function RaceRows({ rows, goal, highlightId }) {
  return (
    <ol className="space-y-4">
      {rows.map((row, index) => {
        const isMine = row.id === highlightId
        return (
          <li
            key={row.id}
            className={`grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-2xl p-3 ${
              isMine ? "bg-[#16a34a]/20" : ""
            }`}
          >
            <span className="text-lg font-bold text-white/60">{index + 1}</span>
            <span className="truncate text-lg font-bold text-white">{row.name}</span>
            <span className="text-lg font-bold text-white">{formatDistance(row.meters)}</span>
            <div className="col-span-3 h-3 rounded-full bg-[#171717]">
              <div
                className="h-full rounded-full bg-[#16a34a]"
                style={{ width: `${Math.min(row.meters / goal, 1) * 100}%` }}
              />
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export default RaceRows
