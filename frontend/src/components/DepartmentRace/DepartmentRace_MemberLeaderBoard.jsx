function DepartmentRace_MemberLeaderBoard({ teamName }) {
    return (
      <div className="card bg-[#262626] w-full shadow-md mt-10 rounded-3xl">
        <div className="card-body">
          <h2 className="card-title text-2xl md:text-3xl lg:text-4xl text-white font-bold mb-8">{teamName || "Your team"}</h2>
        </div>
      </div>
    )
  }
  
  export default DepartmentRace_MemberLeaderBoard