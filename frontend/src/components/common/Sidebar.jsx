import { useState } from "react";
import { Link, NavLink } from "react-router";
import AdminPasswordPopup from "./AdminPasswordPopup";
import ToggleSwitch from "./ToggleSwitch";

import logo from "../../assets/images/TQSmallv2.png";
import progressIcon from "../../assets/space/rocket.svg";
import raceIcon from "../../assets/icons/nav-race.svg";
import settingsIcon from "../../assets/icons/nav-settings.svg";
import helpIcon from "../../assets/icons/nav-about.svg";
import adminIcon from "../../assets/icons/wrench-icon.svg";
import reportIcon from "../../assets/icons/report-icon.png";
import { PATH_THEMES } from "../../data/pathThemes";
import { getSavedHomeTab } from "../../../../controller/storage/savedHomeTab";

const mainNavItems = [
  { to: "/space-journey", label: "Space Journey", icon: progressIcon, activeClass: "border-[#6366f1] bg-[#6366f1]/20 text-[#6366f1]" },
  { to: "/department-race", label: "Department Race", icon: raceIcon, activeClass: "border-[#16a34a] bg-[#16a34a]/20 text-[#16a34a]" },
];

const footerNavItems = [
  { to: "/settings", label: "Settings", icon: settingsIcon, activeClass: "border-[#9ca3af] bg-[#9ca3af]/20 text-[#9ca3af]" },
  { to: "/help", label: "Help", icon: helpIcon, activeClass: "border-[#8b5cf6] bg-[#8b5cf6]/20 text-[#8b5cf6]" },
];

function NavIcon({ icon }) {
  return (
    <span
      aria-hidden="true"
      className="size-6 shrink-0 bg-current mask-contain mask-center mask-no-repeat"
      style={{ maskImage: `url("${icon}")` }}
    />
  );
}

function AdminItem({ backend }) {
  const [showPopup, setShowPopup] = useState(false);
  const isAdmin = backend.user.role === "admin";

  function changeAdminMode(newAdminMode) {
    if (isAdmin) backend.setAdminMode(newAdminMode);
    else setShowPopup(true);
  }

  return (
    <>
      <div
        className={`flex h-13.5 items-center gap-4 rounded-xl border-l-4 border-transparent px-3 text-base font-semibold ${
          backend.adminMode ? "text-[#f59e0b]" : "text-gray-200"
        }`}
      >
        <NavIcon icon={adminIcon} />
        <span className="flex-1">Administrator</span>
        <ToggleSwitch
          checked={backend.adminMode}
          label="Admin mode"
          onChange={changeAdminMode}
          color="#f59e0b"
          offColor="#404040"
        />
      </div>
      {showPopup && <AdminPasswordPopup backend={backend} onClose={() => setShowPopup(false)} />}
    </>
  );
}

// Moves the desk 10 cm up or down
function DeskButtons({ api }) {
  const [error, setError] = useState("");

  async function move(change) {
    try {
      const { desk, limits } = await api.get("/me/desk");
      const target = Math.round(desk.state.position_mm + change);
      const positionMm = Math.min(limits.maxPositionMm, Math.max(limits.minPositionMm, target));
      await api.put("/me/desk/position", { positionMm });
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const buttonClass = "blue-button flex-1 py-2 text-sm active:translate-y-0.5 active:shadow-none";

  return (
    <div className="mb-3 px-3">
      <div className="flex gap-2">
        <button type="button" onClick={() => move(100)} className={buttonClass}>↑ Up</button>
        <button type="button" onClick={() => move(-100)} className={buttonClass}>↓ Down</button>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-300">{error}</p>}
    </div>
  );
}

function NavItem({ to, label, icon, activeClass }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex h-13.5 items-center gap-4 rounded-xl border-l-4 px-3 text-base font-semibold transition-colors ${
          isActive
            ? activeClass
            : "border-transparent text-gray-200 hover:bg-white/10"
        }`
      }
    >
      <NavIcon icon={icon} />
      <span>{label}</span>
    </NavLink>
  );
}

function Sidebar({ backend, homeMode = getSavedHomeTab() }) {
  const homeTab = PATH_THEMES[homeMode];

  return (
    <aside className="sticky top-0 z-50 flex h-screen w-65 shrink-0 flex-col bg-[#171717] px-2 py-6 text-white">
      <h1 className="mb-7 px-3">
        <Link to="/" className="flex h-16 items-center justify-center">
          <img src={logo} alt="TableQuest" className="h-13 w-auto max-w-full object-contain" />
        </Link>
      </h1>

      <nav aria-label="Main navigation" className="flex flex-col gap-1">
        <NavItem
          to="/home"
          label="Home"
          icon={homeTab.icon}
          activeClass={`${homeTab.theme} border-(--accent) bg-(--accent)/20 text-(--accent)`}
        />
        {mainNavItems.map((item) => <NavItem key={item.to} {...item} />)}
        {backend.adminMode && (
          <NavItem
            to="/report"
            label="Report"
            icon={reportIcon}
            activeClass="border-[#f59e0b] bg-[#f59e0b]/20 text-[#f59e0b]"
          />
        )}
      </nav>

      <div className="mt-auto">
        <DeskButtons api={backend.api} />
      </div>

      <nav aria-label="Account navigation" className="flex flex-col gap-1 border-t border-gray-800 pt-3">
        {footerNavItems.map((item) => <NavItem key={item.to} {...item} />)}
        <AdminItem backend={backend} />
      </nav>
    </aside>
  );
}

export default Sidebar;
