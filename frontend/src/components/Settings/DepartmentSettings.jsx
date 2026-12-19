import { useState } from "react";
import chevronDown from "../../assets/icons/chevron-down.svg";
import ErrorMessage from "../common/ErrorMessage";
import SettingsCard from "./SettingsCard";

function DepartmentSettings({ backend: { api, config, user, setUser } }) {
  const department = user.department ?? "";
  const [error, setError] = useState("");

  async function setDepartment(name) {
    try {
      setUser(await api.put("/me/department", { department: name || null }));
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <SettingsCard title="Department Settings">
      <label className="mt-4 block">
        <span className="text-[13px] font-black">Department</span>
        <div className="relative mt-2 sm:w-72">
          <select
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            className="h-12 w-full cursor-pointer appearance-none rounded-xl border border-neutral-600 bg-[#171717] pl-4 pr-11 text-[15px] font-bold text-white [color-scheme:dark] [&>option]:bg-[#171717] [&>option]:text-white shadow-sm transition-colors hover:border-[#2d6fd6] hover:bg-[#2d6fd6]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d6fd6]"
          >
            <option value="">None</option>
            {config.departments.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <img src={chevronDown} alt="" className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2" />
        </div>
      </label>
      <p className="mt-2 text-[13px] text-neutral-400">
        {department
          ? `You are racing for ${department}.`
          : "Choose a department to take part in the Department Race."}
      </p>
      <ErrorMessage className="mt-3">{error}</ErrorMessage>
    </SettingsCard>
  );
}

export default DepartmentSettings;
