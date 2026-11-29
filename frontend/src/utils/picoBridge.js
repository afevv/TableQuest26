import mqtt from "mqtt";

// Sends the website's alarms, reminders and settings to the desk's Pico through
// the Mosquitto broker (MQTT over WebSocket). Topics: tablequest/<desk>/alert and /settings.
const BROKER_URL = import.meta.env.VITE_MQTT_URL ?? "ws://localhost:9001";
const DESK_TOPIC = `tablequest/${import.meta.env.VITE_DESK_ID ?? "desk-01"}`;
const REMINDER_CHECK_MS = 15 * 1000;
const REMINDER_MAX_CHARS = 80; // what the Pico's OLED can show

// Same keys and defaults as the Settings components.
function readSaved(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function getSavedMode() {
  try {
    // Saved as plain text, not JSON (see AlertSettings.jsx)
    const saved = localStorage.getItem("tablequest-alert-mode");
    return ["sound", "light", "both"].includes(saved) ? saved : "both";
  } catch {
    return "both";
  }
}

function getSavedWater() {
  const dailyGoal = readSaved("tablequest-daily-goal", 2500);
  const perReminder = readSaved("tablequest-per-reminder", 350);
  const shiftHours = readSaved("tablequest-working-hours", 8);
  // Same formula as WaterSettings.jsx
  const alertCount = Math.ceil(dailyGoal / perReminder);
  return { waterMinutes: Math.round((shiftHours * 60) / alertCount), waterMl: perReminder };
}

// Starts the bridge and returns a function that stops it.
export function startPicoBridge() {
  const client = mqtt.connect(BROKER_URL);
  const settings = {
    mode: getSavedMode(),
    steadyLight: readSaved("tablequest-steady-light", true),
    ...getSavedWater(),
  };
  let reminders = readSaved("tablequest-reminders", []);
  const sentOn = {}; // reminder id -> the day it was last sent

  function publish(subtopic, message, retain = false) {
    client.publish(`${DESK_TOPIC}/${subtopic}`, JSON.stringify(message), { qos: 1, retain });
  }

  // Retained: the broker keeps the latest settings and gives them to the Pico whenever it reconnects.
  const publishSettings = () => publish("settings", settings, true);

  const listeners = {
    "quest-alarm": ({ detail }) => publish("alert", { type: "quest", kind: detail.kind }),
    "alert-mode-change": ({ detail }) => {
      settings.mode = detail.mode;
      publishSettings();
    },
    "steady-light-change": ({ detail }) => {
      settings.steadyLight = detail.enabled;
      publishSettings();
    },
    "water-change": ({ detail }) => {
      settings.waterMinutes = detail.waterMinutes;
      settings.waterMl = detail.waterMl;
      publishSettings();
    },
    "reminders-change": ({ detail }) => {
      reminders = detail.reminders;
    },
  };

  // The Pico has no clock, so the website sends each reminder at its time, once per day.
  // shortcut: only fires while a website tab is open at that minute; move it to a server if that is not enough.
  function checkReminders() {
    const now = new Date();
    const time = now.toTimeString().slice(0, 5); // "HH:MM", the same format as <input type="time">
    const today = now.toDateString();

    for (const { id, time: at, text, enabled } of Array.isArray(reminders) ? reminders : []) {
      if (enabled && at === time && sentOn[id] !== today) {
        sentOn[id] = today;
        publish("alert", { type: "reminder", text: text.slice(0, REMINDER_MAX_CHARS) });
      }
    }
  }

  client.on("connect", publishSettings);
  client.on("error", (error) => console.error("MQTT error", error));
  for (const [name, listener] of Object.entries(listeners)) {
    window.addEventListener(`tablequest:${name}`, listener);
  }
  const timer = window.setInterval(checkReminders, REMINDER_CHECK_MS);

  return () => {
    window.clearInterval(timer);
    for (const [name, listener] of Object.entries(listeners)) {
      window.removeEventListener(`tablequest:${name}`, listener);
    }
    client.end(true);
  };
}
