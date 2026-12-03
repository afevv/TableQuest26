import { useState } from "react";
import AccountSettings from "../components/Settings/AccountSettings";
import AlertSettings from "../components/Settings/AlertSettings";
import DepartmentSettings from "../components/Settings/DepartmentSettings";
import ReminderSettings from "../components/Settings/ReminderSettings";
import TableSimulator from "../components/Settings/TableSimulator";
import WaterSettings from "../components/Settings/WaterSettings";
import Sidebar from "../components/Sidebar";
import { connectPico } from "../../../controller/pico/picoBridge";

// Pico quest outputs: physical quests use Sound 1 + a blue LED pulse; social quests use Sound 2 + an orange pulse.
function Settings({ backend }) {
  const { api, config, user, setUser } = backend;
  const [draft, setDraft] = useState(user.settings);
  // True right after saving, so the button turns grey. Any change makes it blue again.
  const [saved, setSaved] = useState(false);

  function changeSettings(changes) {
    setDraft({ ...draft, ...changes });
    setSaved(false);
  }

  async function saveSettings() {
    const settings = await api.put("/me/settings", draft);
    setUser((current) => ({ ...current, settings }));
    setSaved(true);
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar backend={backend} />
      <section className="min-h-screen min-w-0 flex-1 bg-[#171717] px-8 py-4 text-white">
        <div className="mx-auto max-w-[1000px] space-y-5">
          <h1 className="mt-5 text-white/75 font-bold text-sm md:text-base lg:text-lg xl:text-xl">SETTINGS</h1>
          <TableSimulator backend={backend} />
          {navigator.serial && (
            <button
              type="button"
              onClick={connectPico}
              className="h-11 w-full rounded-xl bg-white/10 text-sm font-bold text-white hover:bg-white/15"
            >
              Connect desk (USB)
            </button>
          )}
          <AlertSettings settings={draft} limits={config.settings} onChange={changeSettings} />
          <WaterSettings settings={draft} limits={config.settings} onChange={changeSettings} />
          <button
            type="button"
            onClick={saveSettings}
            disabled={saved}
            className={
              saved
                ? "h-11 w-full cursor-not-allowed rounded-xl bg-[#525252] text-sm font-bold text-white/70"
                : "h-11 w-full rounded-xl bg-[#2d6fd6] text-sm font-bold text-white shadow-[0_3px_0_#1e4fa3] hover:bg-[#235fb8]"
            }
          >
            {saved ? "Settings saved" : "Save settings"}
          </button>
          <ReminderSettings backend={backend} />
          <DepartmentSettings backend={backend} />
          <AccountSettings />
        </div>
      </section>
    </div>
  );
}

export default Settings;
