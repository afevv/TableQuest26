import { useEffect, useState } from "react";
import SettingsCard from "./SettingsCard";

const FALLBACK_LIMITS = { minPositionMm: 680, maxPositionMm: 1320 };

function Indicator({ label, active, danger = false }) {
  return (
    <div className="rounded-xl bg-[#171717] px-3 py-2">
      <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">{label}</p>
      <p className={`mt-1 text-sm font-black ${active ? (danger ? "text-red-400" : "text-emerald-400") : "text-neutral-500"}`}>
        {active ? "Active" : "Clear"}
      </p>
    </div>
  );
}

function HeightButton({ label, onClick, disabled, primary = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl px-4 py-3 text-sm font-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d6fd6] disabled:cursor-not-allowed disabled:opacity-40 ${
        primary
          ? "bg-[#2d6fd6] text-white shadow-[0_3px_0_#1e4fa3] hover:bg-[#235fb8]"
          : "border border-neutral-600 bg-[#171717] text-white hover:border-[#2d6fd6] hover:bg-[#2d6fd6]/15"
      }`}
    >
      {label}
    </button>
  );
}

function TableSimulator({ backend: { api } }) {
  const [deskInfo, setDeskInfo] = useState(null);
  const [desks, setDesks] = useState([]);
  const [selectedDeskId, setSelectedDeskId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function loadDesk(selectDesk = false) {
    const result = await api.get("/me/desk");
    if (result?.detail) {
      setError(result.detail);
      return;
    }
    setDeskInfo(result);
    if (selectDesk) setSelectedDeskId(result.deskId);
    setError("");
  }

  async function loadDesks() {
    const result = await api.get("/desks");
    if (Array.isArray(result)) setDesks(result);
  }

  useEffect(() => {
    loadDesks();
    loadDesk(true);
    const timer = window.setInterval(loadDesk, 1000);
    return () => window.clearInterval(timer);
  }, [api]);

  const desk = deskInfo?.desk;
  const state = desk?.state;
  const limits = deskInfo?.limits ?? FALLBACK_LIMITS;
  const position = Number(state?.position_mm ?? limits.minPositionMm);
  const range = limits.maxPositionMm - limits.minPositionMm;
  const progress = Math.max(0, Math.min(100, ((position - limits.minPositionMm) / range) * 100));

  async function setPosition(nextPosition) {
    const target = Math.max(limits.minPositionMm, Math.min(limits.maxPositionMm, nextPosition));
    setBusy(true);
    setMessage("");
    const result = await api.put("/me/desk/position", { positionMm: target });
    setBusy(false);
    if (result?.detail) {
      setError(result.detail);
      return;
    }
    setMessage(`Moving to ${target} mm`);
    await loadDesk();
  }

  async function assignDesk() {
    if (!selectedDeskId) return;
    const result = await api.put("/me/desk-assignment", { deskId: selectedDeskId });
    if (result?.detail) {
      setError(result.detail);
      return;
    }
    setMessage(`Assigned ${selectedDeskId}`);
    await loadDesk(true);
  }

  return (
    <SettingsCard title={desk?.config?.name ?? "Desk simulator"}>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-neutral-400">{desk?.config?.manufacturer ?? "LINAK / WiFi2BLE"}</p>
        <button
          type="button"
          onClick={loadDesk}
          className="rounded-lg px-3 py-1.5 text-xs font-bold text-[#7fb2ff] hover:bg-[#2d6fd6]/15"
        >
          Refresh
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <select
          value={selectedDeskId}
          onChange={(event) => setSelectedDeskId(event.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-neutral-600 bg-[#171717] px-3 py-3 text-sm font-bold text-white outline-none focus:border-[#2d6fd6]"
          aria-label="Choose a desk"
        >
          <option value="">Choose a desk</option>
          {desks.map((deskId) => <option key={deskId} value={deskId}>{deskId}</option>)}
        </select>
        <button
          type="button"
          onClick={assignDesk}
          disabled={busy || !selectedDeskId}
          className="rounded-xl bg-[#2d6fd6] px-5 py-3 text-sm font-black text-white shadow-[0_3px_0_#1e4fa3] hover:bg-[#235fb8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Assign table
        </button>
      </div>

      {error && <p className="mt-3 rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-[#171717] px-3 py-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">Height</p>
          <p className="mt-1 text-lg font-black text-white">{Math.round(position)} mm</p>
        </div>
        <div className="rounded-xl bg-[#171717] px-3 py-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">Speed</p>
          <p className="mt-1 text-lg font-black text-white">{state?.speed_mms ?? 0} mm/s</p>
        </div>
        <div className="rounded-xl bg-[#171717] px-3 py-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">Status</p>
          <p className={`mt-1 text-lg font-black ${state?.status === "Normal" ? "text-emerald-400" : "text-red-400"}`}>
            {state?.status ?? "Offline"}
          </p>
        </div>
        <div className="rounded-xl bg-[#171717] px-3 py-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">Range</p>
          <p className="mt-1 text-lg font-black text-white">{limits.minPositionMm}–{limits.maxPositionMm}</p>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex justify-between text-xs font-bold text-neutral-400">
          <span>Lowest</span>
          <span>{Math.round(progress)}%</span>
          <span>Highest</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-[#171717]">
          <div className="h-full rounded-full bg-[#2d6fd6] transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <HeightButton label="− 100 mm" disabled={busy || position <= limits.minPositionMm} onClick={() => setPosition(position - 100)} primary />
        <HeightButton label="− 10 mm" disabled={busy || position <= limits.minPositionMm} onClick={() => setPosition(position - 10)} />
        <HeightButton label="+ 10 mm" disabled={busy || position >= limits.maxPositionMm} onClick={() => setPosition(position + 10)} />
        <HeightButton label="+ 100 mm" disabled={busy || position >= limits.maxPositionMm} onClick={() => setPosition(position + 100)} primary />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <HeightButton label="Sit height" disabled={busy} onClick={() => setPosition(limits.minPositionMm)} />
        <HeightButton label="Stand height" disabled={busy} onClick={() => setPosition(limits.maxPositionMm)} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Indicator label="Anti-collision" active={state?.isAntiCollision} danger />
        <Indicator label="Overload up" active={state?.isOverloadProtectionUp} danger />
        <Indicator label="Overload down" active={state?.isOverloadProtectionDown} danger />
        <Indicator label="Position lost" active={state?.isPositionLost} danger />
      </div>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-500">
        <span>Activations: {desk?.usage?.activationsCounter ?? "—"}</span>
        <span>Sit/stand cycles: {desk?.usage?.sitStandCounter ?? "—"}</span>
      </div>
      <p aria-live="polite" className="mt-3 text-sm text-neutral-400">
        {message || "Controls send an explicit height request to the configured desk provider."}
      </p>
    </SettingsCard>
  );
}

export default TableSimulator;
