import AppTour from "../components/Help/AppTour";
import Faq from "../components/Help/Faq";
import GettingStarted from "../components/Help/GettingStarted";
import Team from "../components/Help/Team";
import PageHeader from "../components/common/PageHeader";
import PageLayout from "../components/common/PageLayout";
import helpMascot from "../assets/illustrations/mascot-help.svg";

function Help({ backend }) {
  return (
    <PageLayout backend={backend} className="bg-[#171717] px-8 py-4">
      <div className="mx-auto max-w-[1200px] space-y-5 pb-10">
        <PageHeader title="HELP" subtitle="How to set up TableQuest and what each tab does">
          <img src={helpMascot} alt="" className="hidden w-24 lg:block" />
        </PageHeader>
        <GettingStarted />
        <AppTour />
        <Faq />
        <Team />
      </div>
    </PageLayout>
  );
}

export default Help;
