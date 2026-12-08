import { Link } from "react-router"
import { formatDistance } from "../../../../controller/spaceJourney/milestones"
import { getDaysLeft } from "../../../../controller/spaceJourney/fuelGauge"

function FooterCard({ title, children }) {
  return (
    <div className="card w-full min-w-0 bg-[#262626] shadow-md rounded-3xl">
      <div className="card-body">
        <h2 className="card-title text-base md:text-lg lg:text-xl text-primary/75">{title}</h2>
        {children}
      </div>
    </div>
  )
}

function SpaceJourney_footer({ nextStop, traveled, cmPerDay, teamName }) {
  const daysLeft = getDaysLeft(traveled, nextStop, cmPerDay)
  const pace = `${cmPerDay.toLocaleString("en-US", { maximumFractionDigits: 0 })} cm a day`

  return (
    <section className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
      <FooterCard title="FUEL GAUGE">
        <p className="text-3xl xl:text-4xl font-bold wrap-anywhere">
          {nextStop ? `${formatDistance(nextStop.distance - traveled)} to ${nextStop.name}` : "Tank complete"}
        </p>
        <p className="text-base md:text-lg">
          {!nextStop && "You reached every stop!"}
          {nextStop && daysLeft === null && "Move your desk to start filling the tank."}
          {nextStop && daysLeft !== null &&
            `About ${daysLeft} ${daysLeft === 1 ? "day" : "days"} at your current pace of ${pace}.`}
        </p>
      </FooterCard>

      <FooterCard title="CREW">
        <p className="text-3xl xl:text-4xl font-bold wrap-anywhere">{teamName || "No team yet"}</p>
        <p className="text-base md:text-lg">
          {teamName ? "Your department's ship this month. " : "Choose a department in Settings. "}
          <Link to="/department-race" className="font-bold text-primary underline hover:text-primary/75">
            See the race
          </Link>
        </p>
      </FooterCard>
    </section>
  )
}

export default SpaceJourney_footer
