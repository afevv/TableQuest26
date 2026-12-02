import RaceRows from "./RaceRows"

function DepartmentRace_MemberLeaderBoard({ teamName, goal, members, userId }) {
    return (
      <div className="card bg-[#262626] w-full shadow-md mt-10 rounded-3xl">
        <div className="card-body">
          <h2 className="card-title text-2xl md:text-3xl lg:text-4xl text-white font-bold mb-8">{teamName || "Your team"}</h2>
          <RaceRows rows={members} goal={goal} highlightId={userId} />
        </div>
      </div>
    )
  }

  export default DepartmentRace_MemberLeaderBoard
