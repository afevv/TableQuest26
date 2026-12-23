import { useEffect, useState } from "react";
import { useQuestAlarm } from "./useQuestAlarm";

export function useQuestProgress({ api, config, paths, user, setUser, isLoading, adminMode }, kind) {
  const path = paths?.[kind];
  const progress = user?.progress[kind];
  const [deskStartPosition, setDeskStartPosition] = useState(null);
  const [error, setError] = useState("");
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

  const needsDesk = Boolean(nextNode?.deskPositionDropMm) && isUnlocked;
  const deskPosition = user?.desk?.positionMm;

  // The start position is the highest the desk has been since the quest unlocked,
  // so someone who was sitting can raise the desk first and then lower it.
  useEffect(() => setDeskStartPosition(null), [nextNode?.id, needsDesk]);
  useEffect(() => {
    if (!needsDesk || deskPosition === undefined) return;
    setDeskStartPosition((highest) => Math.max(highest ?? 0, deskPosition));
  }, [nextNode?.id, needsDesk, deskPosition]);

  function setProgress(newProgress) {
    setUser((current) => ({ ...current, progress: { ...current.progress, [kind]: newProgress } }));
  }

  // Returns true when the quest was completed. On an error the message is kept in error.
  async function completeNext(colleagueId) {
    if (!nextNode || !isUnlocked) return false;
    try {
      const newProgress = await api.post(`/me/quests/${nextNode.id}/complete`, {
        colleagueId: colleagueId || null,
        deskStartPositionMm: deskStartPosition,
      });
      setProgress(newProgress);
      setError("");
      if (!isTrophy) alarm.restart();
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    }
  }

  return {
    data,
    nodes,
    nextNode,
    isUnlocked,
    isAdmin: adminMode,
    completedIds,
    alarm,
    progress,
    completeNext,
    error,
  };
}
