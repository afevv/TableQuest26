import bothIcon from "../../assets/icons/alert-both.svg";
import lightIcon from "../../assets/icons/alert-light.svg";
import soundIcon from "../../assets/icons/alert-sound.svg";
import ToggleSwitch from "../common/ToggleSwitch";
import Counter from "./Counter";
import SettingsCard from "./SettingsCard";

const ALERT_MODES = [
  {
    // The Pico only beeps.
    mode: "sound",
    title: "Sound only",
    subtitle: "For people who can’t watch the LED",
    icon: soundIcon,
  },
  {
    // The Pico only lights up, steady or pulsing (see "steadyLight" below).
    mode: "light",
    title: "Light only",
    subtitle: "For hearing loss or quiet offices",
    icon: lightIcon,
  },
  {
    // The Pico beeps and lights up.
    mode: "both",
    title: "Both",
    subtitle: "Sound and light together",
    icon: bothIcon,
  },
];

function AlertModeCard({ mode, title, subtitle, icon, isSelected, onSelect }) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      data-alert-mode={mode}
      onClick={() => onSelect(mode)}
      className={`flex min-h-[132px] flex-col items-start rounded-2xl border-2 p-5 text-left transition-colors last:col-span-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d6fd6] ${
        isSelected
          ? "border-[#2d6fd6] bg-[#2d6fd6]/15 shadow-[0_4px_0_#2d6fd6]"
          : "border-neutral-700 bg-[#171717] shadow-[0_4px_0_#404040] hover:border-neutral-500"
      }`}
    >
      {/* the icon is used as a mask, so it takes the text color */}
      <span
        aria-hidden="true"
        className={`mb-2 size-7 bg-current mask-contain mask-center mask-no-repeat ${isSelected ? "text-[#2d6fd6]" : "text-neutral-400"}`}
        style={{ maskImage: `url("${icon}")` }}
      />
      <span className="text-[16px] font-black">{title}</span>
      <span className="mt-1 text-[13px] leading-relaxed text-neutral-400">{subtitle}</span>
    </button>
  );
}

function QuestOutput({ title, text }) {
  return (
    <div>
      <h3 className="text-[13px] font-black">{title}</h3>
      <p className="mt-4 text-[13px] text-neutral-400">{text}</p>
    </div>
  );
}

function AlertSettings({ settings: { alertMode, steadyLight, alertIntervalMin }, limits, onChange }) {
  const interval = limits.alertIntervalMin;

  return (
    <SettingsCard title="How your desk alerts you">
      <p className="mt-2 text-[13px] text-neutral-400">
        Alerts start after your first hour of work and stop by themselves after a few seconds.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {ALERT_MODES.map((option) => (
          <AlertModeCard
            key={option.mode}
            {...option}
            isSelected={alertMode === option.mode}
            onSelect={(mode) => onChange({ alertMode: mode })}
          />
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-[15px] font-semibold">Steady light, no flashing</h3>
          <p className="mt-1 text-[13px] text-neutral-400">
            Recommended if you have epilepsy or are sensitive to light.
          </p>
        </div>
        <ToggleSwitch
          checked={steadyLight}
          label="Steady light, no flashing"
          onChange={(enabled) => onChange({ steadyLight: enabled })}
          color="#2d6fd6"
        offColor="#525252"
        />
      </div>

      <div className="mt-6 grid grid-cols-[1fr_1fr_1.15fr] gap-5 border-t border-neutral-700 pt-5">
        <Counter
          title="Quest alert every"
          name="quest interval"
          unit="min"
          value={alertIntervalMin}
          onChange={(minutes) => onChange({ alertIntervalMin: minutes })}
          step={interval.step}
          min={interval.min}
          max={interval.max}
        />
        <QuestOutput title="Physical quests" text="Sound 1 · blue LED pulse" />
        <QuestOutput title="Social quests" text="Sound 2 · orange LED pulse" />
      </div>
    </SettingsCard>
  );
}

export default AlertSettings;
