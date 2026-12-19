import { useEffect, useRef, useState } from "react"
import rocket from "../../assets/space/rocket.svg"
import { formatDistance, getNextStop } from "../../../../controller/spaceJourney/milestones"
import { MILESTONE_ICONS } from "../../data/milestoneIcons"

function Planet({ id, name }) {
  return <img src={MILESTONE_ICONS[id]} alt={name} className="w-12 h-12" />
}

function MilestoneBar({ milestones, traveled }) {
  const nextStop = getNextStop(milestones, traveled)
  const percent = nextStop ? (traveled / nextStop.distance) * 100 : 100

  // when the desk moves, show "+10 cm" for a few seconds
  const [lastMove, setLastMove] = useState(null)
  const previous = useRef(traveled)
  useEffect(() => {
    const moved = traveled - previous.current
    previous.current = traveled
    if (moved <= 0) return
    setLastMove(moved)
    const timer = setTimeout(() => setLastMove(null), 4000)
    return () => clearTimeout(timer)
  }, [traveled])

  return (
    <>
      <div className="card border border-white/10 bg-black/40 backdrop-blur-sm w-full shadow-md mt-10 rounded-3xl">
        <div className="card-body">
          <h2 className="card-title text-2xl md:text-3xl text-white font-bold">Progress</h2>
          <p className="text-3xl font-bold text-white">
            {formatDistance(traveled)} travelled
            {lastMove && <span className="ml-3 text-xl text-green-400">+{formatDistance(lastMove)}</span>}
          </p>

          <div className="flex items-center gap-6">
            <div className="relative flex-1 py-6">
              <progress
                className="progress progress-primary h-4 w-full"
                value={nextStop ? traveled : 1}
                max={nextStop ? nextStop.distance : 1}
              />
              {/* the rocket sits at the end of the blue part */}
              <img
                src={rocket}
                alt=""
                className="absolute top-1/2 w-12 h-12 -translate-x-1/2 -translate-y-1/2 rotate-90"
                style={{ left: `${percent}%` }}
              />
            </div>
            {nextStop && <Planet {...nextStop} />}
          </div>

          <p className="text-white/70">
            {nextStop
              ? `Next stop: ${nextStop.name} at ${formatDistance(nextStop.distance)}`
              : "All stops reached!"}
          </p>
        </div>
      </div>

      <div className="card border border-white/10 bg-black/40 backdrop-blur-sm w-full shadow-md mt-6 rounded-3xl">
        <div className="card-body">
          <h2 className="card-title text-2xl md:text-3xl text-white font-bold mb-4">Goals</h2>

          <div className="overflow-x-auto">
            <ol
              className="grid min-w-[640px]"
              style={{ gridTemplateColumns: `repeat(${milestones.length}, minmax(0, 1fr))` }}
            >
              {milestones.map((m) => {
                const reached = traveled >= m.distance
                return (
                  <li
                    key={m.id}
                    className={`flex flex-col items-center gap-3 text-center ${reached ? "" : "opacity-50"}`}
                  >
                    <Planet {...m} />
                    <span className="font-bold text-white text-sm md:text-base lg:text-lg">{formatDistance(m.distance)}</span>
                    <span className="text-sm md:text-base lg:text-lg text-white">{m.name}</span>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </div>
    </>
  )
}

export default MilestoneBar
