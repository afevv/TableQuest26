import MilestoneBar from "../components/SpaceJourney/MilestoneBar"
import MilestoneAdmin from "../components/SpaceJourney/MilestoneAdmin"
import PageHeader from "../components/common/PageHeader"
import PageLayout from "../components/common/PageLayout"
import TeamBadge from "../components/common/TeamBadge"
import galaxyBackground from "../assets/space/galaxy-background.jpg"

function SpaceJourney({ backend }) {
  const { milestones } = backend.config
  const { desk, department } = backend.user

  return (
    <PageLayout
      backend={backend}
      className="bg-cover bg-fixed bg-center p-6"
      style={{ backgroundImage: `url(${galaxyBackground})` }}
    >
      <PageHeader title="SPACE JOURNEY" subtitle="Every 10 cm your desk moves takes it further from Earth">
        <TeamBadge name={department} color="#6366f1" />
      </PageHeader>
      <MilestoneBar milestones={milestones} traveled={desk.traveled} />
      {backend.adminMode && <MilestoneAdmin backend={backend} />}
    </PageLayout>
  )
}

export default SpaceJourney
