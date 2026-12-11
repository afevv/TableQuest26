const steps = [
  "Connect your desk device",
  "pick your desk",
  "choose your department",
  "save your settings",
  "start your first quest on Home",
];

function GettingStarted() {
  return (
    <p className="rounded-xl bg-[#262626] px-5 py-3 text-neutral-300">
      <span className="font-bold text-[#8b5cf6]">First time? </span>
      {steps.join(" → ")}
    </p>
  );
}

export default GettingStarted;
