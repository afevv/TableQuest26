import { useEffect } from "react";
import { Link } from "react-router";

// The message shown on any page when a quest alarm rings.
function AlarmToast({ quests: { data, alarm }, seconds }) {
  const { silence } = alarm;

  useEffect(() => {
    const timer = setTimeout(silence, seconds * 1000);
    return () => clearTimeout(timer);
  });

  return (
    <div
      role="alert"
      className={`${data.theme} rounded-xl bg-(--accent) text-sm font-bold text-white shadow-xl`}
    >
      <Link
        to={`/home?mode=${data.kind}`}
        onClick={silence}
        className="block px-5 py-3"
      >
        ⏰ Time for your {data.kind} quest!
      </Link>
    </div>
  );
}

export default AlarmToast;
