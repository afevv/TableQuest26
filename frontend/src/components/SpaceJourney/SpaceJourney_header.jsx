import { formatDistance } from "../../../../controller/spaceJourney/milestones"

function SpaceJourney_header({ traveled, nextStop }) {
    return (
      <section className="mt-5 flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-col gap-3">
          <h1 className="text-primary/75 font-bold text-sm md:text-base lg:text-lg xl:text-xl">SPACE JOURNEY</h1>
          <h1 className="mt-2 text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold">Your desk is a spaceship!</h1>
          <p className="mt-2 max-w-2xl text-base md:text-lg lg:text-xl">
            Every 10 cm your table travels pushes it further from Earth. Lower it, raise it, squat to it - the fuel is your movement.
          </p>
        </div>

        <div className="card bg-[#262626] shadow-md rounded-3xl">
          <div className="card-body">
            <h2 className="card-title text-primary/75 text-sm md:text-base">DISTANCE TRAVELLED</h2>
            <p className="text-4xl xl:text-5xl font-bold">{formatDistance(traveled)}</p>
            <p className="text-sm md:text-base">
              {nextStop ? `Next stop: ${nextStop.name} at ${formatDistance(nextStop.distance)}` : "All stops reached!"}
            </p>
          </div>
        </div>
      </section>
    )
  }

  export default SpaceJourney_header
