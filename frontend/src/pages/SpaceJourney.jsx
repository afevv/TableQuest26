import MilestoneBar from "../components/SpaceJourney/MilestoneBar"
import SpaceJourney_header from "../components/SpaceJourney/SpaceJourney_header"
import SpaceJourney_footer from "../components/SpaceJourney/SpaceJourney_footer"
import Sidebar from "../components/Sidebar"
import { useDepartment } from "../hooks/useDepartment"

function SpaceJourney() {

  // This variable is hardcoded right now, for visual representation
  // When connecting db to this app, map this!
  // Each unit is 1m so 1 = 1m, but 0.1 is 10cm
  
  const traveled = 0.8
  const [department] = useDepartment()

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <section className="min-h-screen min-w-0 flex-1 bg-[#171717] p-6 text-white">
        <SpaceJourney_header />
        <MilestoneBar traveled={traveled} />
        <SpaceJourney_footer traveled={traveled} teamName={department} />
      </section>
    </div>
  )
}

export default SpaceJourney
