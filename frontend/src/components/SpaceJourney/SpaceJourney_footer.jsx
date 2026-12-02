import { formatDistance, getLastStop, getNextStop } from "../../../../controller/space/milestones"

function SpaceJourney_footer({ milestones, traveled, teamName }) {
    const lastStop = getLastStop(milestones, traveled)
    const nextStop = getNextStop(milestones, traveled)

    return (
      <section className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="card w-full min-w-0 bg-[#262626] shadow-md rounded-3xl">
          <div className="card-body">
            <h2 className="card-title text-[#D9A86C] text-base md:text-lg lg:text-xl">JUST UNLOCKED</h2>
            <h1 className="text-4xl xl:text-5xl font-bold wrap-anywhere">
              {lastStop ? lastStop.name : "Nothing yet"}
            </h1>
            {lastStop && <p className="text-base md:text-lg lg:text-xl">Reached at {formatDistance(lastStop.distance)}</p>}
            <div className="justify-end card-actions">
            </div>
          </div>
        </div>

        <div className="card w-full min-w-0 bg-[#262626] shadow-md rounded-3xl">
          <div className="card-body">
            <h2 className="card-title text-primary/75 text-base md:text-lg lg:text-xl">DISTANCE TRAVELLED</h2>
            <h1 className="text-4xl xl:text-5xl font-bold wrap-anywhere">{formatDistance(traveled)}</h1>
            <p className="text-base md:text-lg lg:text-xl">
              {nextStop
                ? `Next stop: ${nextStop.name} (${formatDistance(nextStop.distance - traveled)} to go)`
                : "All milestones reached!"}
            </p>
            <div className="justify-end card-actions">
            </div>
          </div>
        </div>

        <div className="card w-full min-w-0 bg-[#262626] shadow-md rounded-3xl">
          <div className="card-body">
            <h2 className="card-title text-primary/75 text-base md:text-lg lg:text-xl">TEAM</h2>
            <h1 className="text-4xl xl:text-5xl font-bold wrap-anywhere">
              {teamName || "No team yet"}
            </h1>
            <p className="text-base md:text-lg lg:text-xl">
              {teamName ? "Racing in the Department Race" : "Choose a department in Settings"}
            </p>
            <div className="justify-end card-actions">
            </div>
          </div>
        </div>

      </section>
    )
  }

  export default SpaceJourney_footer
