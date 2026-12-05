import { useState } from "react";

const INPUT = "w-full rounded-xl bg-white/10 px-3 py-2 text-white outline-none focus:ring-2 focus:ring-[#f59e0b]";

function Field({ label, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-semibold text-white/70">{label}</span>
      {children}
    </label>
  );
}

function QuestForm({ quest, path, onSave, onCancel }) {
  const [label, setLabel] = useState(quest?.label ?? "");
  const [duration, setDuration] = useState(quest?.duration ?? "");
  const [xpReward, setXpReward] = useState(quest?.xpReward ?? 25);
  const [description, setDescription] = useState(quest?.description ?? "");
  const [alternative, setAlternative] = useState(quest?.alternative ?? "");
  const [guideSteps, setGuideSteps] = useState((quest?.guideSteps ?? []).join("\n"));
  const [muscleWiki, setMuscleWiki] = useState(quest?.muscleWiki ?? "");
  const [deskPositionDropMm, setDeskPositionDropMm] = useState(quest?.deskPositionDropMm ?? "");

  function submit(event) {
    event.preventDefault();
    onSave({
      label,
      duration,
      xpReward: Number(xpReward),
      description,
      alternative: alternative || null,
      guideSteps: guideSteps.split("\n").filter((step) => step.trim() !== ""),
      muscleWiki: muscleWiki || null,
      deskPositionDropMm: deskPositionDropMm === "" ? null : Number(deskPositionDropMm),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h3 className="text-lg font-bold">{quest ? `Edit "${quest.label}"` : "New quest"}</h3>
      <Field label="Name">
        <input value={label} onChange={(e) => setLabel(e.target.value)} className={INPUT} required />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Duration">
          <input value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="2 min" className={INPUT} required />
        </Field>
        <Field label="XP">
          <input type="number" min="0" value={xpReward} onChange={(e) => setXpReward(e.target.value)} className={INPUT} required />
        </Field>
      </div>
      <Field label="Description">
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className={INPUT} />
      </Field>
      <Field label="Alternative (easier version)">
        <textarea value={alternative} onChange={(e) => setAlternative(e.target.value)} rows={2} className={INPUT} />
      </Field>
      <Field label="Guide steps (one per line)">
        <textarea value={guideSteps} onChange={(e) => setGuideSteps(e.target.value)} rows={4} className={INPUT} />
      </Field>
      {path === "exercise" && (
        <Field label="MuscleWiki link">
          <input type="url" value={muscleWiki} onChange={(e) => setMuscleWiki(e.target.value)} className={INPUT} />
        </Field>
      )}
      {path === "exercise" && (
        <Field label="Desk lowering required (mm)">
          <input
            type="number"
            min="1"
            value={deskPositionDropMm}
            onChange={(e) => setDeskPositionDropMm(e.target.value)}
            placeholder="Optional"
            className={INPUT}
          />
        </Field>
      )}
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="h-11 rounded-xl px-4 text-sm font-bold text-white/70 hover:bg-white/10">
          Cancel
        </button>
        <button type="submit" className="h-11 rounded-xl bg-[#f59e0b] px-4 text-sm font-bold text-black hover:bg-[#d97706]">
          Save quest
        </button>
      </div>
    </form>
  );
}

export default QuestForm;
