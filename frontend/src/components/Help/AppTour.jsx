import { Link } from "react-router";
import homeIcon from "../../assets/icons/exercise-icon.png";
import spaceIcon from "../../assets/space/rocket.svg";
import raceIcon from "../../assets/icons/nav-race.svg";
import settingsIcon from "../../assets/icons/nav-settings.svg";
import adminIcon from "../../assets/icons/wrench-icon.svg";
import QuestPaths from "./QuestPaths";

// Every tab has 3 short points. Administrator has no link, because it is a switch, not a page.
const tabs = [
  {
    name: "Home",
    link: "/home",
    icon: homeIcon,
    color: "#2e6fdb",
    intro: "Where you do your quests.",
    points: [
      "Press Guide to see how a quest is done.",
      "Click the quest when you're done to get XP.",
      "Finish a stage to claim its trophy.",
    ],
  },
  {
    name: "Space Journey",
    link: "/space-journey",
    icon: spaceIcon,
    color: "#6366f1",
    intro: "Your desk is a spaceship.",
    points: [
      "See how far your desk has travelled.",
      "Check the next stop and when you'll reach it.",
      "Unlock a space fact at every stop.",
    ],
  },
  {
    name: "Department Race",
    link: "/department-race",
    icon: raceIcon,
    color: "#16a34a",
    intro: "Your team against the others.",
    points: [
      "See where every department ranks.",
      "Press your department's name to rank your colleagues.",
      "Choose a department in Settings first.",
    ],
  },
  {
    name: "Settings",
    link: "/settings",
    icon: settingsIcon,
    color: "#9ca3af",
    intro: "Make it work for you.",
    points: [
      "Connect your desk device and pick your desk.",
      "Set up alerts, water and reminders.",
      "Press Save settings when you're done.",
    ],
  },
  {
    name: "Administrator",
    icon: adminIcon,
    color: "#f59e0b",
    intro: "For the TableQuest team.",
    points: [
      "Turn it on at the bottom of the sidebar.",
      "You need the admin password the first time.",
      "Edit quests, levels and space stops.",
    ],
  },
];

// One row per tab: name on the left, its points on the right.
function TabRow({ name, icon, color, intro, points, link }) {
  return (
    <section aria-label={name} className="grid gap-4 py-6 md:grid-cols-[240px_1fr]">
      <div>
        <h3 className="flex items-center gap-2 text-lg font-bold text-white">
          <span
            className="size-5 mask-contain mask-center mask-no-repeat"
            style={{ backgroundColor: color, maskImage: `url("${icon}")` }}
          />
          {link ? <Link to={link} className="hover:underline">{name}</Link> : name}
        </h3>
        <p className="text-sm text-neutral-400">{intro}</p>
      </div>
      <div>
        <ul className="space-y-1 text-neutral-300">
          {points.map((point) => <li key={point}>{point}</li>)}
        </ul>
        {name === "Home" && <QuestPaths />}
      </div>
    </section>
  );
}

function AppTour() {
  return (
    <section aria-label="Tour of the app" className="rounded-2xl bg-[#262626] px-6 pt-6">
      <h2 className="text-2xl font-bold text-white">Your tour of the app</h2>
      <div className="divide-y divide-neutral-700">
        {tabs.map((tab) => <TabRow key={tab.name} {...tab} />)}
      </div>
    </section>
  );
}

export default AppTour;
