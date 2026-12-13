import { useCallback, useEffect, useState } from "react";
import QuestPath from "../components/QuestPath/QuestPath";

const BUBBLE_COLORS = ["#3478e5", "#ed7510", "#17a561", "#7652d9"];
const MAX_BUBBLES = 4;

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

// Suggests someone you haven't talked to this week, people on your quest first.
function QuestBuddy({ quests: { nextNode, isUnlocked, completeNext }, colleagues, people }) {
  const [pick, setPick] = useState(0);
  if (colleagues.length === 0) return null;

  const talkedTo = people?.people.map((person) => person.id) ?? [];
  const notMet = colleagues.filter((c) => !talkedTo.includes(c.id));
  const onMyQuest = (c) => nextNode && c.socialQuestId === nextNode.id;
  const buddies = [...notMet.filter(onMyQuest), ...notMet.filter((c) => !onMyQuest(c))];
  const buddy = buddies[pick % buddies.length];

  return (
    <section className="rounded-2xl border border-[#f1c38f] bg-[#fff6ec] p-4 text-[#19253a] shadow-md">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-(--accent-dark)">
        Quest buddy
      </p>
      {buddy ? (
        <>
          <div className="mt-3 flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-(--accent) text-sm font-extrabold text-white">
              {getInitials(buddy.name)}
            </span>
            <div>
              <h2 className="text-sm font-extrabold">{buddy.name}</h2>
              <p className="text-[11px] font-medium text-[#68758a]">
                {onMyQuest(buddy)
                  ? `Also on "${nextNode.label}". Do it together!`
                  : "You haven't talked this week. Say hi!"}
              </p>
            </div>
          </div>
          {nextNode?.kind === "social" && (
            <button
              type="button"
              disabled={!isUnlocked}
              onClick={() => completeNext(buddy.id)}
              className="quest-button mt-3"
            >
              {isUnlocked ? `We talked · +${nextNode.xpReward} XP` : "Waiting for the alarm"}
            </button>
          )}
          <div className="mt-3 flex items-center justify-between text-[10px] font-medium text-[#68758a]">
            <span>{notMet.length} colleagues you haven&apos;t met this week</span>
            {buddies.length > 1 && (
              <button
                type="button"
                onClick={() => setPick(pick + 1)}
                className="cursor-pointer font-extrabold text-(--accent-dark) hover:underline"
              >
                Someone else
              </button>
            )}
          </div>
        </>
      ) : (
        <h2 className="mt-2 text-sm font-extrabold">
          You talked to everyone this week. Nobody left out!
        </h2>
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
      <QuestBuddy quests={socialQuests} colleagues={colleagues} people={people} />
      {people && <PeopleThisWeek people={people} />}
    </QuestPath>
  );
}

export default Social;
