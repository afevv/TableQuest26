import MilestoneBar from "../components/SpaceJourney/MilestoneBar"
import MilestoneAdmin from "../components/SpaceJourney/MilestoneAdmin"
import PlanetReward from "../components/SpaceJourney/PlanetReward"
import SpaceJourney_header from "../components/SpaceJourney/SpaceJourney_header"
import SpaceJourney_footer from "../components/SpaceJourney/SpaceJourney_footer"
import Sidebar from "../components/Sidebar"
import { getLastStop, getNextStop } from "../../../controller/spaceJourney/milestones"
import { getCmPerDay } from "../../../controller/spaceJourney/fuelGauge"

function SpaceJourney({ backend }) {
  const { milestones } = backend.config
  const { desk, department, createdAt } = backend.user
  const { traveled } = desk
  const lastStop = getLastStop(milestones, traveled)
  const nextStop = getNextStop(milestones, traveled)

  return (
    <div className="flex min-h-screen">
      <Sidebar backend={backend} />
      <section className="min-h-screen min-w-0 flex-1 bg-[#171717] p-6 text-white">
        <SpaceJourney_header traveled={traveled} nextStop={nextStop} />
        <MilestoneBar milestones={milestones} traveled={traveled} />
        {backend.adminMode && <MilestoneAdmin backend={backend} />}
        <SpaceJourney_footer
          nextStop={nextStop}
          traveled={traveled}
          cmPerDay={getCmPerDay(traveled, createdAt)}
          teamName={department}
        />
        <PlanetReward stop={lastStop} nextStop={nextStop} />
      </section>
    </div>
  )
}

export default SpaceJourney
