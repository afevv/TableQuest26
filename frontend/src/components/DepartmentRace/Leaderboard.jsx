import { formatDistance } from "../../../../controller/spaceJourney/milestones"

function Leaderboard({ title, rows, myId, perMember = false }) {
  const valueOf = (row) => (perMember ? row.metersPerMember : row.meters)
  // The leader has a full bar. Everyone else is compared to them.
  const goal = Math.max(...rows.map(valueOf), 1)

  return (
    <div className="card bg-[#262626] mt-10 rounded-3xl">
      <div className="card-body">
        <h2 className="text-3xl font-bold text-white mb-6">{title}</h2>

        <ol className="space-y-4">

          {rows.map((row, index) => {
            const id = row.id ?? row.name
            const isMe = id === myId

            return (
              <li key={id} className={`rounded-2xl p-3 ${isMe ? "bg-[#16a34a]/20" : ""}`}>
                <div className="flex justify-between text-lg font-bold text-white">
                  <span>{index + 1}. {row.name}</span>
                  <span>{formatDistance(valueOf(row))}{perMember && " per member"}</span>
                </div>

                <progress className="progress progress-success w-full" value={valueOf(row)} max={goal} />
                
              </li>
            )

          })}

        </ol>
      </div>
    </div>
  )
}

export default Leaderboard