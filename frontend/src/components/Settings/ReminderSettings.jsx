import { useState } from "react";
import ErrorMessage from "../common/ErrorMessage";
import ToggleSwitch from "../common/ToggleSwitch";
import SettingsCard from "./SettingsCard";

const FIELD_CLASS = "mt-1 h-10 w-full rounded-xl border border-neutral-600 bg-[#171717] px-3 text-sm text-white [color-scheme:dark]";

function ReminderItem({ reminder: { time, text, enabled }, onToggle, onDelete }) {
  return (
    <li className="flex min-h-12 items-center gap-3 rounded-xl border border-neutral-700 bg-[#171717] px-3 py-2">
      <time className="w-14 shrink-0 font-bold text-[#2d6fd6]">{time}</time>
      <span
        className={`min-w-0 flex-1 text-sm font-semibold ${enabled ? "text-white" : "text-neutral-500 line-through"}`}
      >
        {text}
      </span>
      <ToggleSwitch
        checked={enabled}
        label={`${enabled ? "Disable" : "Enable"} reminder: ${text}`}
        onChange={onToggle}
        color="#2d6fd6"
        offColor="#525252"
      />
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete reminder: ${text}`}
        className="rounded-lg px-2 py-1 text-xs font-bold text-neutral-400 hover:bg-red-500/15 hover:text-red-300"
      >
        Delete
      </button>
    </li>
  );
}

function ReminderSettings({ backend: { api, user, setUser } }) {
  const { reminders } = user;
  const [error, setError] = useState("");

  function setReminders(change) {
    setUser((current) => ({ ...current, reminders: change(current.reminders) }));
  }

  async function addReminder(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { time, text } = Object.fromEntries(new FormData(form));

    if (!text.trim()) {
      form.elements.text.setCustomValidity("Please enter a reminder message.");
      form.elements.text.reportValidity();
      return;
    }

    try {
      const reminder = await api.post("/me/reminders", { time, text: text.trim() });
      setReminders((current) => [...current, reminder]);
      form.reset();
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function toggleReminder({ id, time, text, enabled }) {
    try {
      const reminder = await api.put(`/me/reminders/${id}`, { time, text, enabled: !enabled });
      setReminders((current) => current.map((item) => (item.id === id ? reminder : item)));
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteReminder(id) {
    try {
      await api.delete(`/me/reminders/${id}`);
      setReminders((current) => current.filter((item) => item.id !== id));
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <SettingsCard title="My reminders">
      <ul className="mt-4 space-y-2">
        {reminders.length === 0 && (
          <li className="rounded-xl border border-dashed border-neutral-600 bg-[#171717] px-4 py-5 text-center text-sm text-neutral-400">
            No reminders yet. Add one below to get started.
          </li>
        )}
        {reminders.map((reminder) => (
          <ReminderItem
            key={reminder.id}
            reminder={reminder}
            onToggle={() => toggleReminder(reminder)}
            onDelete={() => deleteReminder(reminder.id)}
          />
        ))}
      </ul>

      <form onSubmit={addReminder} className="mt-4 border-t border-neutral-700 pt-4">
        <h3 className="mb-3 text-sm font-semibold text-white">Add a reminder</h3>
        <div className="grid gap-3 text-xs font-semibold text-neutral-400 sm:grid-cols-[180px_minmax(0,1fr)]">
          <label>
            Time
            <input
              aria-label="Reminder time"
              name="time"
              type="time"
              required
              className={FIELD_CLASS}
            />
          </label>
          <label>
            Reminder
            <input
              aria-label="Reminder message"
              name="text"
              type="text"
              required
              onInput={(event) => event.currentTarget.setCustomValidity("")}
              placeholder="e.g. Take a short break"
              className={FIELD_CLASS}
            />
          </label>
        </div>
        <button
          type="submit"
          className="blue-button mt-3 h-11 w-full text-sm"
        >
          Add reminder
        </button>
        <ErrorMessage className="mt-3">{error}</ErrorMessage>
      </form>
    </SettingsCard>
  );
}

export default ReminderSettings;
