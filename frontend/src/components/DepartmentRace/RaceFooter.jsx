import { formatDistance } from "../../../../controller/spaceJourney/milestones"

function DepartmentRace_Footer({ teamName, myMeters, ahead }) {
  return (
    <section className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="card w-full bg-[#262626] shadow-md rounded-3xl">
        <div className="card-body">
          <h2 className="card-title text-[#D9A86C] text-base md:text-lg lg:text-xl">YOUR SHARE</h2>
          <h1 className="text-4xl xl:text-5xl font-bold wrap-break">{formatDistance(myMeters)}</h1>
          <p className="text-base md:text-lg lg:text-xl"></p>
          <div className="justify-end card-actions">
          </div>
        </div>
      </div>

      <div className="card w-full bg-[#262626] shadow-md rounded-3xl">
        <div className="card-body">
          <h2 className="card-title text-[#16a34a]/75 text-base md:text-lg lg:text-xl">YOUR TEAM</h2>
          <h1 className="text-2xl xl:text-3xl font-bold text-white wrap-break">{teamName}</h1>
          <p className="text-base md:text-lg lg:text-xl"></p>
          <div className="justify-end card-actions">
          </div>
        </div>
      </div>

      <div className="card w-full bg-[#262626] shadow-md rounded-3xl">
        <div className="card-body">
          <h2 className="card-title text-[#16a34a]/75 text-base md:text-lg lg:text-xl">TO OVERTAKE</h2>
          <h1 className="text-4xl xl:text-5xl font-bold wrap-break">
            {ahead ? formatDistance(ahead.gap) : "You're in the lead"}
          </h1>
          <p className="text-base md:text-lg lg:text-xl">{ahead && `to pass ${ahead.name}`}</p>
          <div className="justify-end card-actions">
          </div>
        </div>
      </div>
    </section>
  )
}

export default DepartmentRace_Footer
