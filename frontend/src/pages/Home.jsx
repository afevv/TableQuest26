import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import QuestEditor from "../components/QuestEditor/QuestEditor";
import Sidebar from "../components/Sidebar";
import ToggleSwitch from "../components/ToggleSwitch";
import { HOME_TABS } from "../data/homeTabs";
import { getSavedHomeTab, saveHomeTab } from "../../../controller/storage/savedHomeTab";
import Exercise from "./Exercise";
import Social from "./Social";

function TabLabel({ tab: { label, icon, theme }, isActive }) {
  return (
    <span
      className={`${theme} flex items-center gap-2 text-base font-bold ${isActive ? "text-white" : "text-slate-400"}`}
    >
      <span
        aria-hidden="true"
        className={`size-5 mask-contain mask-center mask-no-repeat ${isActive ? "bg-(--accent)" : "bg-slate-400"}`}
        style={{ maskImage: `url("${icon}")` }}
      />
      {label}
    </span>
  );
}

function Home({ exercise, social, backend }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const isSocial = (searchParams.get("mode") ?? getSavedHomeTab()) === "social";
  const mode = isSocial ? "social" : "exercise";
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  useEffect(() => saveHomeTab(mode), [mode]);

  function toggleMode() {
    setSearchParams({ mode: isSocial ? "exercise" : "social" }, { replace: true });
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar backend={backend} homeMode={mode} />
      <main className="min-h-screen min-w-0 flex-1 bg-[#171717] text-white">
        <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 p-6">
          <div>
            <h1 className="text-white/75 font-bold text-sm md:text-base lg:text-lg xl:text-xl">HOME</h1>
            <p className="mt-1 text-base md:text-lg text-white">Choose a quest path</p>
          </div>
          <div
            role="group"
            aria-label="Choose a quest path"
            className={`${HOME_TABS[mode].theme} flex items-center gap-4 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 shadow-lg`}
          >
            <TabLabel tab={HOME_TABS.exercise} isActive={!isSocial} />
            <ToggleSwitch
              checked={isSocial}
              label="Social quests"
              onChange={toggleMode}
              color="var(--accent)"
              offColor="var(--accent)"
            />
            <TabLabel tab={HOME_TABS.social} isActive={isSocial} />
          </div>
          <div className="flex justify-end">
            {backend.adminMode && (
              <button
                type="button"
                onClick={() => setIsEditorOpen(true)}
                className="h-10 rounded-xl border border-[#f59e0b] px-4 text-sm font-bold text-[#f59e0b] hover:bg-[#f59e0b]/15"
              >
                ✎ Edit quests
              </button>
            )}
          </div>
        </header>

        {isSocial ? <Social quests={social} backend={backend} /> : <Exercise quests={exercise} backend={backend} />}
        {isEditorOpen && <QuestEditor backend={backend} path={mode} onClose={() => setIsEditorOpen(false)} />}
      </main>
    </div>
  );
}

export default Home;
