import { PATH_THEMES } from "../data/pathThemes";
import { TEST_XP } from "../data/questSettings";
import { useQuestAlarm } from "./useQuestAlarm";

// All the progress logic for one path. Quests are done in order,
// so the next node is simply the first one that is not completed.
export function useQuestProgress({ api, config, paths, user, setUser, isLoading }, kind) {
  const path = paths?.[kind];
  const progress = user?.progress[kind];
  const data = { id: kind, ...PATH_THEMES[kind], ...path };
  const nodes = path ? path.units.flatMap((unit) => unit.nodes) : [];
  const completedIds = progress?.completedIds ?? [];

  const nextNode = isLoading ? undefined : nodes.find((node) => !completedIds.includes(node.id));
  const alarm = useQuestAlarm(
    data,
    user?.settings.alertIntervalMin,
    Boolean(nextNode),
    user?.settings.alertMode,
    config?.alarm.sounds[kind],
  );

  // A quest waits for the alarm. A trophy can always be claimed.
  const isTrophy = nextNode?.kind === "trophy";
  const isUnlocked = isTrophy || alarm.hasRung;
  const isAdmin = user?.role === "admin";

  function setProgress(newProgress) {
    setUser((current) => ({ ...current, progress: { ...current.progress, [kind]: newProgress } }));
  }

  async function completeNext(colleagueId) {
    if (!nextNode || !isUnlocked) return;
    const newProgress = await api.post(`/me/quests/${nextNode.id}/complete`, {
      colleagueId: colleagueId || null,
    });
    setProgress(newProgress);
    if (!isTrophy) alarm.restart();
  }

  async function addTestXp() {
    setProgress(await api.post("/admin/xp", { path: kind, amount: TEST_XP }));
  }

  return {
    data,
    nodes,
    nextNode,
    isUnlocked,
    isAdmin,
    completedIds,
    alarm,
    progress,
    completeNext,
    addTestXp,
  };
}
