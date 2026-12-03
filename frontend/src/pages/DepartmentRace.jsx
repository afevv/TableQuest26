import { useEffect, useState } from "react"
import { Link } from "react-router"
import DepartmentRace_Header from "../components/DepartmentRace/DepartmentRace_Header"
import DepartmentRace_Toggle from "../components/DepartmentRace/DepartmentRace_Toggle"
import DepartmentRace_Leaderboard from "../components/DepartmentRace/DepartmentRace_Leaderboard"
import DepartmentRace_MemberLeaderBoard from "../components/DepartmentRace/DepartmentRace_MemberLeaderBoard"
import DepartmentRace_Footer from "../components/DepartmentRace/DepartmentRace_Footer"
import Sidebar from "../components/Sidebar"

// Added like a blurred efect so page is covered, while user havent chosen the department in settings
function ChooseDepartmentCard() {
  return (
    <div className="absolute inset-0 grid place-items-center p-6">
      <div role="status" className="max-w-sm rounded-2xl border border-slate-300 bg-white px-6 py-5 text-center text-[#1d2a44] shadow-lg">
        <p className="text-[16px] font-black">Choose a department before taking part in a race</p>
        <Link
          to="/settings"
          className="mt-4 inline-block rounded-xl bg-[#2d6fd6] px-5 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#1e4fa3] hover:bg-[#235fb8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d6fd6]"
        >
          Go to Settings
        </Link>
      </div>
    </div>
  )
}

function DepartmentRace({ backend }) {
  const { api, user } = backend
  const [view, setView] = useState("departments")
  const [race, setRace] = useState(null)
  const department = user.department

  useEffect(() => {
    api.get("/race").then(setRace)
  }, [api])

  if (!race) return <p className="min-h-screen bg-[#171717] p-6 text-white">Loading…</p>

  const myMeters = race.members.find((member) => member.id === user.id)?.meters ?? 0
  const teamIndex = race.departments.findIndex((team) => team.name === department)
  const teamAhead = race.departments[teamIndex - 1]
  const ahead = teamAhead && {
    name: teamAhead.name,
    gap: teamAhead.meters - race.departments[teamIndex].meters,
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar backend={backend} />
      <section className="relative min-h-screen min-w-0 flex-1 p-6 bg-[#171717]">
        <div inert={!department} className={department ? "" : "pointer-events-none select-none blur-sm"}>
          <DepartmentRace_Header goal={race.goalMeters} />

          <DepartmentRace_Toggle value={view} onChange={setView} teamName={department} />
          {view === "departments" ? (
            <DepartmentRace_Leaderboard goal={race.goalMeters} departments={race.departments} teamName={department} />
          ) : (
            <DepartmentRace_MemberLeaderBoard
              teamName={department}
              goal={race.goalMeters}
              members={race.members}
              userId={user.id}
            />
          )}

          <DepartmentRace_Footer teamName={department} myMeters={myMeters} ahead={ahead} />
        </div>

        {!department && <ChooseDepartmentCard />}
      </section>
    </div>
  )
}

export default DepartmentRace
