import AppTour from "../components/Help/AppTour";
import Faq from "../components/Help/Faq";
import GettingStarted from "../components/Help/GettingStarted";
import HelpHeader from "../components/Help/HelpHeader";
import Team from "../components/Help/Team";
import Sidebar from "../components/Sidebar";

function Help({ backend }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar backend={backend} />
      <section className="min-h-screen min-w-0 flex-1 bg-[#171717] px-8 py-4 text-white">
        <div className="mx-auto max-w-[1200px] space-y-5 pb-10">
          <HelpHeader />
          <GettingStarted />
          <AppTour />
          <Faq />
          <Team />
        </div>
      </section>
    </div>
  );
}

export default Help;
