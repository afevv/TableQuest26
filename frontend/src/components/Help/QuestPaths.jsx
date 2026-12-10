import { Link } from "react-router";
import { PATH_THEMES } from "../../data/pathThemes";

// The two quest paths, shown in the Home row of the tour.
function QuestPaths() {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Link to="/home?mode=exercise" className="flex items-center gap-2 rounded-lg bg-[#1c1c1c] px-3 py-1.5 text-sm text-neutral-200 hover:bg-black">
        <img src={PATH_THEMES.exercise.mascot} alt="" className="w-6" />
        Exercise quests
      </Link>
      <Link to="/home?mode=social" className="flex items-center gap-2 rounded-lg bg-[#1c1c1c] px-3 py-1.5 text-sm text-neutral-200 hover:bg-black">
        <img src={PATH_THEMES.social.mascot} alt="" className="w-6" />
        Social quests
      </Link>
    </div>
  );
}

export default QuestPaths;
