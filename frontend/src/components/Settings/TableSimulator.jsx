import SettingsCard from "./SettingsCard";

function MoveButton({ direction, label, onMove, disabled }) {
  return (
    <button
      type="button"
      aria-label={`Move table ${direction} one level`}
      onClick={() => onMove(direction)}
      disabled={disabled}
      className="rounded-xl bg-[#2d6fd6] px-5 py-3 text-sm font-bold text-white shadow-[0_3px_0_#1e4fa3] hover:bg-[#235fb8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d6fd6] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
    </button>
  );
}

// Temporary simulator: level 0 is the lowest position and maxLevel is the highest.
// Replace the backend move with the table level from SimulatorAPI.
function TableSimulator({ backend: { api, config, user, setUser } }) {
  const { level, lastMovement } = user.desk;
  const { maxLevel: MAX_TABLE_LEVEL, metersPerStep } = config.desk;

  function setDesk(desk) {
    setUser((current) => ({ ...current, desk }));
  }

  // Map "up"/"down" to SimulatorAPI commands and update the level from its response.
  async function moveTable(direction) {
    const before = user.desk;
    setDesk({
      level: level + (direction === "up" ? 1 : -1),
      lastMovement: direction,
      traveled: before.traveled + metersPerStep,
    });
    try {
      setDesk(await api.post("/me/desk/move", { direction }));
    } catch {
      setDesk(before);
    }
  }

  return (
    <SettingsCard title="SimulatorAPI">
      <div className="mt-4 flex flex-wrap gap-3">
        <MoveButton
          direction="up"
          label="↑ Up"
          onMove={moveTable}
          disabled={level >= MAX_TABLE_LEVEL}
        />
        <MoveButton direction="down" label="↓ Down" onMove={moveTable} disabled={level <= 0} />
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div
          role="img"
          aria-label={`Current table height: level ${level} of ${MAX_TABLE_LEVEL}`}
          className="flex h-24 w-8 flex-col-reverse gap-1 rounded-lg bg-[#171717] p-1"
        >
          {Array.from({ length: MAX_TABLE_LEVEL }, (_, index) => (
            <span
              key={index}
              className={`flex-1 rounded-sm transition-colors ${
                level > index ? "bg-[#2d6fd6]" : "bg-neutral-700"
              }`}
            />
          ))}
        </div>
        <div>
          <p className="text-xs font-semibold text-neutral-400">Current table height</p>
          <p className="text-sm font-black text-white">
            Level {level} of {MAX_TABLE_LEVEL}
          </p>
        </div>
      </div>
      <p aria-live="polite" className="mt-3 text-sm text-neutral-400">
        {lastMovement
          ? `The table has moved ${lastMovement} 1 level.`
          : "No table movement recorded yet."}
      </p>
    </SettingsCard>
  );
}

export default TableSimulator;
