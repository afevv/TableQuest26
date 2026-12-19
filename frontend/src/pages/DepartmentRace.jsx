import { useEffect, useState } from "react"
import { Link } from "react-router"
import RaceToggle from "../components/DepartmentRace/RaceToggle"
import Leaderboard from "../components/DepartmentRace/Leaderboard"
import RaceFooter from "../components/DepartmentRace/RaceFooter"
import PageHeader from "../components/common/PageHeader"
import PageLayout from "../components/common/PageLayout"
import TeamBadge from "../components/common/TeamBadge"

// Covers the blurred page until the user picks a department in Settings.
function ChooseDepartmentCard() {
  return (
    <div className="absolute inset-0 grid place-items-center p-6">
      <div role="status" className="max-w-sm rounded-2xl border border-slate-300 bg-white px-6 py-5 text-center text-[#1d2a44] shadow-lg">
        <p className="text-[16px] font-black">Choose a department before taking part in a race</p>
        <Link
          to="/settings"
          className="blue-button mt-4 inline-block px-5 py-2.5 text-sm"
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
  const [error, setError] = useState("")
  const department = user.department

  useEffect(() => {
    api.get("/race").then(setRace).catch((requestError) => setError(requestError.message))
  }, [api])

  if (!race) {
    return (
      <p className="min-h-screen bg-[#171717] p-6 text-white">
        {error ? `Could not load the race: ${error}` : "Loading…"}
      </p>
    )
  }

  const myMeters = race.members.find((member) => member.id === user.id)?.meters ?? 0
  const teamIndex = race.departments.findIndex((team) => team.name === department)
  const teamAhead = race.departments[teamIndex - 1]
  const ahead = teamAhead && {
    name: teamAhead.name,
    gap: teamAhead.metersPerMember - race.departments[teamIndex].metersPerMember,
  }

  return (
    <PageLayout backend={backend} className="relative bg-[#171717] p-6">
      <div inert={!department} className={department ? "" : "pointer-events-none select-none blur-sm"}>
        <PageHeader title="DEPARTMENT RACE">
          <TeamBadge name={department} />
        </PageHeader>

        <RaceToggle value={view} onChange={setView} teamName={department} />
        {view === "departments" ? (
          <Leaderboard
            title={race.goalMeters ? `Race to ${race.goalMeters} m` : "Leaderboard"}
            goal={race.goalMeters}
            rows={race.departments}
            myId={department}
            perMember
          />
        ) : (
          <Leaderboard
            title={`${department || "Your team"} leaderboard`}
            goal={race.goalMeters}
            rows={race.members}
            myId={user.id}
          />
        )}

        <RaceFooter myMeters={myMeters} ahead={ahead} />
      </div>

      {!department && <ChooseDepartmentCard />}
    </PageLayout>
  )
}

export default DepartmentRace
