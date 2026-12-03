import { useState } from "react";

const INPUT = "rounded-xl bg-white/10 px-3 py-2 text-white outline-none focus:ring-2 focus:ring-[#f59e0b]";

function LevelsEditor({ backend, path }) {
  const { api, config, setConfig, paths, reloadPath, reloadUser } = backend;
  const [names, setNames] = useState(paths[path].levels);
  const [levelXp, setLevelXp] = useState(config.levelXp);
  const [message, setMessage] = useState("");

  function changeName(index, value) {
    setNames(names.map((name, i) => (i === index ? value : name)));
    setMessage("");
  }

  function changeXp(index, value) {
    setLevelXp(levelXp.map((xp, i) => (i === index ? Number(value) : xp)));
    setMessage("");
  }

  async function save() {
    const result = await api.put(`/admin/levels/${path}`, { names, levelXp });
    if (result.detail) {
      setMessage(typeof result.detail === "string" ? result.detail : "Check the names and XP numbers");
      return;
    }
    setConfig((current) => ({ ...current, levelXp }));
    reloadPath(path);
    reloadUser();
    setMessage("Levels saved");
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-white/60">The XP numbers apply to both paths. The names only to this one.</p>
      <ol className="space-y-2">
        {names.map((name, index) => (
          <li key={index} className="flex items-center gap-3">
            <span className="w-16 shrink-0 text-sm font-bold text-white/60">Level {index + 1}</span>
            <input value={name} onChange={(e) => changeName(index, e.target.value)} aria-label={`Level ${index + 1} name`} className={`${INPUT} flex-1`} />
            {index < levelXp.length ? (
              <label className="flex items-center gap-2 text-sm text-white/60">
                <input
                  type="number"
                  min="1"
                  value={levelXp[index]}
                  onChange={(e) => changeXp(index, e.target.value)}
                  aria-label={`XP to leave level ${index + 1}`}
                  className={`${INPUT} w-24`}
                />
                XP
              </label>
            ) : (
              <span className="w-[7.5rem] text-sm text-white/60">Max level</span>
            )}
          </li>
        ))}
      </ol>
      <div className="flex items-center justify-end gap-4">
        {message && <p className="text-sm text-white/70">{message}</p>}
        <button type="button" onClick={save} className="h-11 rounded-xl bg-[#f59e0b] px-4 text-sm font-bold text-black hover:bg-[#d97706]">
          Save levels
        </button>
      </div>
    </div>
  );
}

export default LevelsEditor;
