import { useEffect, useState } from "react";
import { connectPico, isPicoConnected } from "../../../../controller/pico/picoBridge";
import SettingsCard from "./SettingsCard";

function DeskConnection() {
  const [connected, setConnected] = useState(isPicoConnected());

  useEffect(() => {
    const update = ({ detail }) => setConnected(detail);
    window.addEventListener("tablequest:pico-status", update);
    return () => window.removeEventListener("tablequest:pico-status", update);
  }, []);

  return (
    <SettingsCard title="Desk device">
      {navigator.serial ? (
        <div className="mt-4 flex items-center justify-between gap-4">
          <p role="status" className="flex items-center gap-2 text-sm font-semibold">
            <span
              aria-hidden="true"
              className={`size-2.5 rounded-full ${connected ? "bg-green-500" : "bg-neutral-500"}`}
            />
            {connected ? "Connected via USB" : "Not connected"}
          </p>
          {!connected && (
            <button
              type="button"
              onClick={connectPico}
              className="h-11 rounded-xl bg-white/10 px-5 text-sm font-bold text-white hover:bg-white/15"
            >
              Connect desk (USB)
            </button>
          )}
        </div>
      ) : (
        <p className="mt-4 text-sm text-neutral-400">Use Chrome or Edge to connect the desk.</p>
      )}
    </SettingsCard>
  );
}

export default DeskConnection;
