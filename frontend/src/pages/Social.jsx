import { useCallback, useEffect, useState } from "react";
import ColleagueSelect from "../components/QuestPath/ColleagueSelect";
import QuestPath from "../components/QuestPath/QuestPath";

const BUBBLE_COLORS = ["#3478e5", "#ed7510", "#17a561", "#7652d9"];
const MAX_BUBBLES = 4;

function getButtonText(node, isUnlocked) {
  if (!isUnlocked) return "Waiting for the alarm";
  return node.kind === "trophy" ? "Claim stage trophy" : `I did it · +${node.xpReward} XP`;
}

function getInitials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getWeeklyText(difference) {
  if (difference > 0) return `${difference} more than last week`;
  if (difference < 0) return `${-difference} fewer than last week`;
  return "same as last week";
}

function DailyQuest({ quests: { nextNode, isUnlocked, completeNext }, colleagues }) {
  const [colleagueId, setColleagueId] = useState("");

  return (
    <section className="rounded-2xl border border-[#f1c38f] bg-[#fff6ec] p-4 text-[#19253a] shadow-md">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-(--accent-dark)">
        Today&apos;s social quest
      </p>
      <h2 className="mb-3 mt-2 text-sm font-extrabold">{nextNode?.label ?? "All done"}</h2>
      {nextNode?.kind === "social" && (
        <ColleagueSelect colleagues={colleagues} value={colleagueId} onChange={setColleagueId} />
      )}
      {nextNode && (
        <button
          type="button"
          disabled={!isUnlocked}
          onClick={async () => {
            await completeNext(colleagueId);
            setColleagueId("");
          }}
          className="quest-button mt-3"
        >
          {getButtonText(nextNode, isUnlocked)}
        </button>
      )}
    </section>
  );
}

function PeopleThisWeek({ people: { people, lastWeekCount } }) {
  if (people.length === 0) return null;

  const bubble =
    "-ml-1 grid size-7 place-items-center rounded-full border-2 border-white text-[9px] font-extrabold text-white first:ml-0";
  const morePeople = people.length - MAX_BUBBLES;

  return (
    <section className="rounded-2xl border border-[#d8dee8] bg-white p-4 text-[#19253a] shadow-md">
      <h2 className="text-xs font-extrabold">People you talked to this week</h2>
      <div className="mt-3 flex">
        {people.slice(0, MAX_BUBBLES).map(({ id, name }, index) => (
          <span
            key={id}
            title={name}
            className={bubble}
            style={{ backgroundColor: BUBBLE_COLORS[index] }}
          >
            {getInitials(name)}
          </span>
        ))}
        {morePeople > 0 && <span className={`${bubble} bg-[#9aa4b2]`}>+{morePeople}</span>}
      </div>
      <p className="mt-2 text-[10px] font-medium text-[#68758a]">
        {people.length} {people.length === 1 ? "colleague" : "colleagues"} ·{" "}
        {getWeeklyText(people.length - lastWeekCount)}
      </p>
    </section>
  );
}

function Social({ quests, backend: { api } }) {
  const [colleagues, setColleagues] = useState([]);
  const [people, setPeople] = useState(null);

  const loadPeople = useCallback(() => api.get("/me/people").then(setPeople), [api]);

  useEffect(() => {
    api.get("/users").then(setColleagues);
    loadPeople();
  }, [api, loadPeople]);

  const socialQuests = {
    ...quests,
    async completeNext(colleagueId) {
      await quests.completeNext(colleagueId);
      if (colleagueId) loadPeople();
    },
  };

  return (
    <QuestPath quests={socialQuests} colleagues={colleagues}>
      <DailyQuest quests={socialQuests} colleagues={colleagues} />
      {people && <PeopleThisWeek people={people} />}
    </QuestPath>
  );
}

export default Social;
