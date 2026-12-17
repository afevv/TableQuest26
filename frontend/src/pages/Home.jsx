import { useEffect } from "react";
import { useSearchParams } from "react-router";
import Sidebar from "../components/Sidebar";
import ToggleSwitch from "../components/ToggleSwitch";
import { HOME_TABS } from "../data/homeTabs";
import { getSavedHomeTab, saveHomeTab } from "../../../controller/storage/savedHomeTab";
import Exercise from "./Exercise";
import Social from "./Social";

function TabLabel({ tab: { label, icon, theme }, isActive }) {
  return (
    <span className={`${theme} flex items-center gap-2 text-sm font-bold ${isActive ? "text-white" : "text-slate-400"}`}>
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

  useEffect(() => saveHomeTab(mode), [mode]);

  function toggleMode() {
    setSearchParams({ mode: isSocial ? "exercise" : "social" }, { replace: true });
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar backend={backend} homeMode={mode} />
      <main className="min-h-screen min-w-0 flex-1 bg-[#171717] text-white">
        <header className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <h1 className="text-white/75 font-bold text-sm md:text-base lg:text-lg xl:text-xl">HOME</h1>
            <p className="mt-1 text-base md:text-lg text-white">Choose a quest path</p>
          </div>
          <div className="flex items-center gap-6">
            <div role="group" aria-label="Choose a quest path" className={`${HOME_TABS[mode].theme} flex items-center gap-3`}>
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
          </div>
        </header>

        {isSocial ? <Social quests={social} backend={backend} /> : <Exercise quests={exercise} />}
      </main>
    </div>
  );
}

export default Home;
