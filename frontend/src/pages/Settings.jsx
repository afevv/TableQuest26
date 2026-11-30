import AccountSettings from "../components/Settings/AccountSettings";
import AlertSettings from "../components/Settings/AlertSettings";
import DepartmentSettings from "../components/Settings/DepartmentSettings";
import ReminderSettings from "../components/Settings/ReminderSettings";
import TableSimulator from "../components/Settings/TableSimulator";
import WaterSettings from "../components/Settings/WaterSettings";
import Sidebar from "../components/Sidebar";

// Pico quest outputs: physical quests use Sound 1 + a blue LED pulse; social quests use Sound 2 + an orange pulse.
function Settings({ questInterval, setQuestInterval }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <section className="min-h-screen min-w-0 flex-1 bg-[#171717] px-8 py-4 text-white">
        <div className="mx-auto max-w-[1000px] space-y-5">
          <h1 className="mt-5 text-white/75 font-bold text-sm md:text-base lg:text-lg xl:text-xl">SETTINGS</h1>
          <TableSimulator />
          <AlertSettings questInterval={questInterval} setQuestInterval={setQuestInterval} />
          <WaterSettings />
          <ReminderSettings />
          <DepartmentSettings />
          <AccountSettings />
        </div>
      </section>
    </div>
  );
}

export default Settings;
