import { formatDistance } from "../../../../controller/spaceJourney/milestones"
import StatCard from "../common/StatCard"

function RaceFooter({ myMeters, ahead }) {
  return (
    <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
      <StatCard label="Your share" value={formatDistance(myMeters)} color="#D9A86C" />
      <StatCard
        label="To overtake"
        value={ahead ? formatDistance(ahead.gap) : "You're in the lead"}
        note={ahead && `per member to pass ${ahead.name}`}
        color="#16a34acc"
      />
    </section>
  )
}

export default RaceFooter
