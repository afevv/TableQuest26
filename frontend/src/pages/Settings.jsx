import { useState } from "react";
import AccountSettings from "../components/Settings/AccountSettings";
import AlertSettings from "../components/Settings/AlertSettings";
import DepartmentSettings from "../components/Settings/DepartmentSettings";
import DeskConnection from "../components/Settings/DeskConnection";
import ReminderSettings from "../components/Settings/ReminderSettings";
import TableSimulator from "../components/Settings/TableSimulator";
import WaterSettings from "../components/Settings/WaterSettings";
import PageHeader from "../components/common/PageHeader";
import ErrorMessage from "../components/common/ErrorMessage";
import PageLayout from "../components/common/PageLayout";

// A group of settings that opens and closes when you click its title.
function Category({ title, open = false, children }) {
  return (
    <details open={open} className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm font-bold uppercase tracking-wider text-white/70 hover:bg-white/10">
        {title}
        <span className="transition-transform group-open:rotate-180">▼</span>
      </summary>
      <div className="mt-3 space-y-5">{children}</div>
    </details>
  );
}

function Settings({ backend }) {
  const { api, config, user, setUser } = backend;
  const [draft, setDraft] = useState(user.settings);
  // True right after saving, so the button turns grey. Any change makes it blue again.
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  function changeSettings(changes) {
    setDraft({ ...draft, ...changes });
    setSaved(false);
  }

  async function saveSettings() {
    try {
      const settings = await api.put("/me/settings", draft);
      setUser((current) => ({ ...current, settings }));
      setSaved(true);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <PageLayout backend={backend} className="bg-[#171717] px-8 py-4">
      <div className="mx-auto max-w-[1000px] space-y-5">
        <PageHeader title="SETTINGS" />
        <Category title="Desk" open>
          <TableSimulator backend={backend} />
          <DeskConnection />
        </Category>
        <Category title="Alerts and water">
          <AlertSettings settings={draft} limits={config.settings} onChange={changeSettings} />
          <WaterSettings settings={draft} limits={config.settings} onChange={changeSettings} />
          <button
            type="button"
            onClick={saveSettings}
            disabled={saved}
            className={
              saved
                ? "h-11 w-full cursor-not-allowed rounded-xl bg-[#525252] text-sm font-bold text-white/70"
                : "blue-button h-11 w-full text-sm"
            }
          >
            {saved ? "Settings saved" : "Save settings"}
          </button>
          <ErrorMessage>{error}</ErrorMessage>
        </Category>
        <Category title="Reminders">
          <ReminderSettings backend={backend} />
        </Category>
        <Category title="Team">
          <DepartmentSettings backend={backend} />
        </Category>
        <Category title="Account">
          <AccountSettings />
        </Category>
      </div>
    </PageLayout>
  );
}

export default Settings;
