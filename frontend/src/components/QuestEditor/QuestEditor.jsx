import { useEffect, useState } from "react";
import LevelsEditor from "./LevelsEditor";
import QuestForm from "./QuestForm";

const SMALL_BUTTON = "rounded-lg px-2 py-1 text-xs font-bold text-white/80 hover:bg-white/10 disabled:opacity-30";

function errorText(detail) {
  return typeof detail === "string" ? detail : "Fill in the name and duration, and use a valid XP number";
}

function QuestRow({ quest, isFirst, isLast, onMove, onToggle, onEdit }) {
  const isTrophy = quest.kind === "trophy";

  return (
    <li className={`flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 ${quest.active ? "" : "opacity-50"}`}>
      <span className="flex-1 truncate">
        {isTrophy && "🏆 "}
        {quest.label}
        {!quest.active && <span className="ml-2 text-xs text-white/60">(hidden)</span>}
      </span>
      <span className="w-14 text-right text-sm text-white/60">{quest.xpReward} XP</span>
      {!isTrophy && (
        <>
          <button type="button" onClick={() => onMove("up")} disabled={isFirst} aria-label={`Move ${quest.label} up`} className={SMALL_BUTTON}>↑</button>
          <button type="button" onClick={() => onMove("down")} disabled={isLast} aria-label={`Move ${quest.label} down`} className={SMALL_BUTTON}>↓</button>
          <button type="button" onClick={onToggle} className={`${SMALL_BUTTON} w-12`}>{quest.active ? "Hide" : "Show"}</button>
        </>
      )}
      <button type="button" onClick={onEdit} className={SMALL_BUTTON}>Edit</button>
    </li>
  );
}

function QuestList({ units, onMove, onToggle, onEdit, onAdd }) {
  return (
    <div className="space-y-6">
      {units.map((unit) => {
        const quests = unit.nodes.filter((node) => node.kind !== "trophy");
        return (
          <section key={unit.id} className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-widest text-white/60">{unit.title}</h3>
            <ul className="space-y-2">
              {unit.nodes.map((quest) => (
                <QuestRow
                  key={quest.id}
                  quest={quest}
                  isFirst={quest === quests[0]}
                  isLast={quest === quests.at(-1)}
                  onMove={(direction) => onMove(quest, direction)}
                  onToggle={() => onToggle(quest)}
                  onEdit={() => onEdit(quest)}
                />
              ))}
            </ul>
            <button type="button" onClick={() => onAdd(unit.id)} className="text-sm font-bold text-[#f59e0b] hover:underline">
              + Add quest
            </button>
          </section>
        );
      })}
    </div>
  );
}

function QuestEditor({ backend, path, onClose }) {
  const { api, reloadPath } = backend;
  const [tab, setTab] = useState("quests");
  const [units, setUnits] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/admin/quests/${path}`).then(setUnits);
  }, [api, path]);

  async function send(request) {
    const result = await request;
    if (result.detail) {
      setError(errorText(result.detail));
      return false;
    }
    setUnits(result);
    setError("");
    reloadPath(path);
    return true;
  }

  async function saveForm(fields) {
    const request = form.quest
      ? api.put(`/admin/quests/${form.quest.id}`, fields)
      : api.post("/admin/quests", { ...fields, path, unitId: form.unitId });
    if (await send(request)) setForm(null);
  }

  function tabClass(name) {
    return `rounded-lg px-3 py-1.5 text-sm font-bold ${tab === name ? "bg-white/15 text-white" : "text-white/60 hover:text-white"}`;
  }

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 p-4">
      <section
        role="dialog"
        aria-labelledby="quest-editor-title"
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-3xl bg-[#262626] text-white shadow-xl"
      >
        <header className="flex items-center justify-between gap-4 border-b border-white/10 p-5">
          <h2 id="quest-editor-title" className="text-xl font-bold capitalize">Edit quests · {path}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-2xl text-white/70 hover:bg-white/10">×</button>
        </header>

        {!form && (
          <nav className="flex gap-2 px-5 pt-4">
            <button type="button" onClick={() => setTab("quests")} className={tabClass("quests")}>Quests</button>
            <button type="button" onClick={() => setTab("levels")} className={tabClass("levels")}>Levels</button>
          </nav>
        )}

        <div className="overflow-y-auto p-5">
          {error && <p className="mb-4 rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>}
          {tab === "levels" && <LevelsEditor backend={backend} path={path} />}
          {tab === "quests" && form && (
            <QuestForm quest={form.quest} path={path} onSave={saveForm} onCancel={() => { setForm(null); setError(""); }} />
          )}
          {tab === "quests" && !form && !units && <p className="text-white/60">Loading…</p>}
          {tab === "quests" && !form && units && (
            <QuestList
              units={units}
              onMove={(quest, direction) => send(api.post(`/admin/quests/${quest.id}/move`, { direction }))}
              onToggle={(quest) => send(api.put(`/admin/quests/${quest.id}/active`, { active: !quest.active }))}
              onEdit={(quest) => setForm({ quest })}
              onAdd={(unitId) => setForm({ quest: null, unitId })}
            />
          )}
        </div>
      </section>
    </div>
  );
}

export default QuestEditor;
