import { useEffect, useState } from "react";
import SettingsCard from "./SettingsCard";

const FALLBACK_LIMITS = { minPositionMm: 680, maxPositionMm: 1320 };

function TableSimulator({ backend: { api } }) {
  const [deskInfo, setDeskInfo] = useState(null);
  const [desks, setDesks] = useState([]);
  const [selectedDeskId, setSelectedDeskId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [targetPosition, setTargetPosition] = useState(FALLBACK_LIMITS.minPositionMm);

  async function loadDesk(selectDesk = false) {
    try {
      const result = await api.get("/me/desk");
      setDeskInfo(result);
      setTargetPosition(Math.round(result.desk?.state?.position_mm ?? FALLBACK_LIMITS.minPositionMm));
      if (selectDesk) setSelectedDeskId(result.deskId);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  useEffect(() => {
    api.get("/desks").then(async (deskIds) => {
      const deskDetails = await Promise.all(deskIds.map(async (deskId) => {
        try {
          const result = await api.get(`/desks/${deskId}`);
          return { id: deskId, name: result.config?.name ?? deskId };
        } catch {
          return { id: deskId, name: deskId };
        }
      }));
      setDesks(deskDetails);
    }).catch((requestError) => setError(requestError.message));
    loadDesk(true);
  }, [api]);

  const desk = deskInfo?.desk;
  const state = desk?.state;
  const limits = deskInfo?.limits ?? FALLBACK_LIMITS;
  const position = Number(state?.position_mm ?? limits.minPositionMm);
  const progress = Math.max(
    0,
    Math.min(100, ((position - limits.minPositionMm) / (limits.maxPositionMm - limits.minPositionMm)) * 100),
  );

  async function setPosition(positionMm) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await api.put("/me/desk/position", { positionMm });
      setMessage(`Moving to ${positionMm} mm`);
      await loadDesk();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function setAntiCollision(enabled) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await api.put("/me/desk/anti-collision", { enabled });
      setMessage(`Anti-collision ${enabled ? "turned on" : "turned off"}`);
      await loadDesk();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function setControlMode(mode) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await api.put("/me/desk/control-mode", { mode });
      setMessage(`Desk set to ${mode} mode`);
      await loadDesk();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function assignDesk() {
    if (!selectedDeskId) return;
    try {
      await api.put("/me/desk-assignment", { deskId: selectedDeskId });
      setMessage(`Assigned ${selectedDeskId}`);
      await loadDesk(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <SettingsCard title="Desk simulator">
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-neutral-400">{desk?.config?.name ?? "No desk loaded"}</p>
        <button
          type="button"
          onClick={() => loadDesk()}
          className="rounded-lg px-3 py-1.5 text-xs font-bold text-[#7fb2ff] hover:bg-[#2d6fd6]/15"
        >
          Refresh
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <select
          value={selectedDeskId}
          onChange={(event) => setSelectedDeskId(event.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-neutral-600 bg-[#171717] px-3 py-3 text-sm font-bold text-white outline-none focus:border-[#2d6fd6]"
          aria-label="Choose a desk"
        >
          <option value="">Choose a desk</option>
          {desks.map((deskOption) => <option key={deskOption.id} value={deskOption.id}>{deskOption.name} - {deskOption.id}</option>)}
        </select>
        <button
          type="button"
          onClick={assignDesk}
          disabled={busy || !selectedDeskId}
          className="rounded-xl bg-[#2d6fd6] px-4 py-3 text-sm font-black text-white shadow-[0_3px_0_#1e4fa3] hover:bg-[#235fb8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Assign
        </button>
      </div>

      {error && <p className="mt-3 rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#171717] px-3 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">Height</p>
          <p className="mt-1 text-lg font-black text-white">{Math.round(position)} mm</p>
        </div>
        <div className="rounded-xl bg-[#171717] px-3 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">Status</p>
          <p className={`mt-1 text-lg font-black ${state?.status === "Normal" ? "text-emerald-400" : "text-red-400"}`}>
            {state?.status ?? "Offline"}
          </p>
        </div>
      </div>

      <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#171717]">
        <div className="h-full rounded-full bg-[#2d6fd6] transition-all" style={{ width: `${progress}%` }} />
      </div>

      <div className="mt-4 rounded-xl bg-[#171717] p-3">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="target-height" className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">Target height</label>
          <div className="flex items-center gap-2">
            <input
              id="target-height"
              type="number"
              min={limits.minPositionMm}
              max={limits.maxPositionMm}
              value={targetPosition}
              onChange={(event) => setTargetPosition(Number(event.target.value))}
              className="w-24 rounded-lg border border-neutral-600 bg-[#222] px-2 py-1 text-right text-sm font-bold text-white outline-none focus:border-[#2d6fd6]"
            />
            <span className="text-xs text-neutral-500">mm</span>
          </div>
        </div>
        <input
          type="range"
          min={limits.minPositionMm}
          max={limits.maxPositionMm}
          value={Math.max(limits.minPositionMm, Math.min(limits.maxPositionMm, targetPosition))}
          onChange={(event) => setTargetPosition(Number(event.target.value))}
          className="mt-3 w-full accent-[#2d6fd6]"
          aria-label="Target desk height"
        />
        <button
          type="button"
          disabled={busy || targetPosition < limits.minPositionMm || targetPosition > limits.maxPositionMm}
          onClick={() => setPosition(targetPosition)}
          className="mt-3 w-full rounded-xl bg-[#2d6fd6] px-4 py-3 text-sm font-black text-white shadow-[0_3px_0_#1e4fa3] hover:bg-[#235fb8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Move to selected height
        </button>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={busy || position <= limits.minPositionMm}
          onClick={() => setPosition(limits.minPositionMm)}
          className="rounded-xl border border-neutral-700 px-3 py-2 text-xs font-bold text-neutral-300 hover:border-[#2d6fd6] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Lowest position
        </button>
        <button
          type="button"
          disabled={busy || position >= limits.maxPositionMm}
          onClick={() => setPosition(limits.maxPositionMm)}
          className="rounded-xl border border-neutral-700 px-3 py-2 text-xs font-bold text-neutral-300 hover:border-[#2d6fd6] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Highest position
        </button>
      </div>
      <div className="mt-3 flex items-center justify-between rounded-xl bg-[#171717] px-3 py-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">Anti-collision</p>
          <p className="mt-1 text-sm font-bold text-white">{state?.antiCollisionEnabled === false ? "Off" : "On"}</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => setAntiCollision(state?.antiCollisionEnabled === false)}
          className={`rounded-lg px-3 py-2 text-xs font-black ${state?.antiCollisionEnabled === false ? "bg-emerald-500 text-black" : "border border-red-400/50 text-red-300"} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          Turn {state?.antiCollisionEnabled === false ? "on" : "off"}
        </button>
      </div>
      <div className="mt-3 flex items-center justify-between rounded-xl bg-[#171717] px-3 py-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">Desk control</p>
          <p className="mt-1 text-sm font-bold text-white">{state?.controlMode === "manual" ? "Manual" : "Simulator"}</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => setControlMode(state?.controlMode === "manual" ? "simulated" : "manual")}
          className={`rounded-lg px-3 py-2 text-xs font-black ${state?.controlMode === "manual" ? "bg-[#2d6fd6] text-white" : "border border-[#2d6fd6]/60 text-[#7fb2ff]"} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {state?.controlMode === "manual" ? "Use simulator" : "Make manual"}
        </button>
      </div>
      <p aria-live="polite" className="mt-3 text-sm text-neutral-400">
        {message || "Use Refresh to check the simulator. Controls only send requests when clicked."}
      </p>
    </SettingsCard>
  );
}

export default TableSimulator;
