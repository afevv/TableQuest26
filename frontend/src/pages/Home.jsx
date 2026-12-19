import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import PageLayout from "../components/common/PageLayout";
import ToggleSwitch from "../components/common/ToggleSwitch";
import QuestPath from "../components/QuestPath/QuestPath";
import { PATH_THEMES } from "../data/pathThemes";
import { getSavedHomeTab, saveHomeTab } from "../../../controller/storage/savedHomeTab";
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
  const [colleagues, setColleagues] = useState([]);

  useEffect(() => saveHomeTab(mode), [mode]);

  // Colleagues and their current quest, shown on both paths
  useEffect(() => {
    backend.api.get("/users").then(setColleagues).catch(() => setColleagues([]));
  }, [backend.api]);

  function toggleMode() {
    setSearchParams({ mode: isSocial ? "exercise" : "social" }, { replace: true });
  }

  return (
    <PageLayout backend={backend} homeMode={mode} className="bg-[#171717]">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 p-6">
        <div>
          <h1 className="text-white/75 font-bold text-sm md:text-base lg:text-lg xl:text-xl">HOME</h1>
        </div>
        <div
          role="group"
          aria-label="Choose a quest path"
          className={`${PATH_THEMES[mode].theme} flex items-center gap-4 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 shadow-lg`}
        >
          <TabLabel tab={PATH_THEMES.exercise} isActive={!isSocial} />
          <ToggleSwitch
            checked={isSocial}
            label="Social quests"
            onChange={toggleMode}
            color="var(--accent)"
            offColor="var(--accent)"
          />
          <TabLabel tab={PATH_THEMES.social} isActive={isSocial} />
        </div>
      </header>

      {isSocial ? (
        <Social quests={social} colleagues={colleagues} backend={backend} />
      ) : (
        <QuestPath quests={exercise} colleagues={colleagues} />
      )}
    </PageLayout>
  );
}

export default Home;
