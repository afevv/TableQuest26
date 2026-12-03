import MilestoneBar from "../components/SpaceJourney/MilestoneBar"
import MilestoneAdmin from "../components/SpaceJourney/MilestoneAdmin"
import SpaceJourney_header from "../components/SpaceJourney/SpaceJourney_header"
import SpaceJourney_footer from "../components/SpaceJourney/SpaceJourney_footer"
import Sidebar from "../components/Sidebar"

function SpaceJourney({ backend }) {
  const { milestones } = backend.config
  const { traveled } = backend.user.desk
  const department = backend.user.department

  return (
    <div className="flex min-h-screen">
      <Sidebar backend={backend} />
      <section className="min-h-screen min-w-0 flex-1 bg-[#171717] p-6 text-white">
        <SpaceJourney_header />
        <MilestoneBar milestones={milestones} traveled={traveled} />
        {backend.adminMode && <MilestoneAdmin backend={backend} />}
        <SpaceJourney_footer milestones={milestones} traveled={traveled} teamName={department} />
      </section>
    </div>
  )
}

export default SpaceJourney
