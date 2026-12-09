import { useEffect, useState } from "react";
import { useQuestAlarm } from "./useQuestAlarm";

const TEST_XP = 25;

export function useQuestProgress({ api, config, paths, user, setUser, isLoading, adminMode }, kind) {
  const path = paths?.[kind];
  const progress = user?.progress[kind];
  const [deskStartPosition, setDeskStartPosition] = useState(null);
  const data = { id: kind, kind, ...path };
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

  const isTrophy = nextNode?.kind === "trophy";
  const isUnlocked = isTrophy || alarm.hasRung;
  const isAdmin = adminMode;

  useEffect(() => {
    if (!nextNode?.deskPositionDropMm) {
      setDeskStartPosition(null);
      return;
    }
    api.get("/me/desk").then((result) => {
      if (result.desk) setDeskStartPosition(result.desk.state.position_mm);
    });
  }, [api, nextNode?.id, nextNode?.deskPositionDropMm]);

  function setProgress(newProgress) {
    setUser((current) => ({ ...current, progress: { ...current.progress, [kind]: newProgress } }));
  }

  async function completeNext(colleagueId) {
    if (!nextNode || !isUnlocked) return;
    const newProgress = await api.post(`/me/quests/${nextNode.id}/complete`, {
      colleagueId: colleagueId || null,
      deskStartPositionMm: deskStartPosition,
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
