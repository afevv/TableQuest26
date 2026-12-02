import RaceRows from "./RaceRows"

function DepartmentRace_Leaderboard({ goal, departments, teamName }) {
  const rows = departments.map((department) => ({ ...department, id: department.name }))

  return (
    <div className="card bg-[#262626] w-full shadow-md mt-10 rounded-3xl">
      <div className="card-body">
        <h2 className="card-title text-2xl md:text-3xl lg:text-4xl text-white font-bold mb-8">Race to {goal} m</h2>
        <RaceRows rows={rows} goal={goal} highlightId={teamName} />
      </div>
    </div>
  )
}

export default DepartmentRace_Leaderboard
