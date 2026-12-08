import { formatDistance } from "../../../../controller/spaceJourney/milestones"
import { MILESTONE_ICONS } from "../../data/milestones"

// The reward for the last stop reached: a science fact next to a big picture of the planet.
function PlanetReward({ stop, nextStop }) {
  if (!stop) {
    return (
      <p className="mt-10 rounded-3xl bg-[#262626] p-6 text-base md:text-lg shadow-md">
        Move your desk to unlock {nextStop ? nextStop.name : "your first stop"} and its space fact.
      </p>
    )
  }

  return (
    <section
      aria-labelledby="planet-reward-title"
      className="mt-10 grid grid-cols-1 items-center gap-8 rounded-3xl bg-[#262626] p-6 shadow-md md:grid-cols-2 md:p-10"
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm font-bold tracking-widest text-[#D9A86C]">JUST UNLOCKED · {formatDistance(stop.distance)}</p>
        <h2 id="planet-reward-title" className="text-4xl xl:text-5xl font-bold">{stop.name}</h2>
        <div className="rounded-2xl border-l-4 border-[#D9A86C] bg-white/5 p-5">
          <p className="text-xs font-bold tracking-widest text-white/60">DID YOU KNOW?</p>
          <p className="mt-2 text-lg md:text-xl leading-relaxed">{stop.fact || "No fact for this stop yet."}</p>
        </div>
        {nextStop && (
          <p className="text-sm md:text-base text-white/70">
            Next fact unlocks at {nextStop.name} ({formatDistance(nextStop.distance)}).
          </p>
        )}
      </div>

      <div className="flex justify-center">
        <div className="grid aspect-square w-full max-w-80 place-items-center rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.12)_0%,rgba(255,255,255,0.03)_60%,transparent_70%)]">
          <img src={MILESTONE_ICONS[stop.id]} alt={stop.name} className="w-3/4 drop-shadow-[0_0_40px_rgba(255,255,255,0.25)]" />
        </div>
      </div>
    </section>
  )
}

export default PlanetReward
