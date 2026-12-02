import mqtt from "mqtt";

const BROKER_URL = import.meta.env.VITE_MQTT_URL ?? "ws://localhost:9001";
const DESK_TOPIC = `tablequest/${import.meta.env.VITE_DESK_ID ?? "desk-01"}`;
const REMINDER_CHECK_MS = 15 * 1000;
const REMINDER_MAX_CHARS = 80;

function toPicoSettings({ alertMode, steadyLight, shiftHours, water }) {
  const alertCount = Math.ceil(water.goalMl / water.perAlertMl);
  return {
    mode: alertMode,
    steadyLight,
    waterMinutes: Math.round((shiftHours * 60) / alertCount),
    waterMl: water.perAlertMl,
  };
}

export function startPicoBridge() {
  const client = mqtt.connect(BROKER_URL);
  let settings = null;
  let reminders = [];
  const sentOn = {};

  function publish(subtopic, message, retain = false) {
    client.publish(`${DESK_TOPIC}/${subtopic}`, JSON.stringify(message), { qos: 1, retain });
  }

  function publishSettings() {
    if (settings) publish("settings", settings, true);
  }

  const onQuestAlarm = ({ detail }) => publish("alert", { type: "quest", kind: detail.kind });

  function checkReminders() {
    const now = new Date();
    const time = now.toTimeString().slice(0, 5);
    const today = now.toDateString();

    for (const { id, time: at, text, enabled } of reminders) {
      if (enabled && at === time && sentOn[id] !== today) {
        sentOn[id] = today;
        publish("alert", { type: "reminder", text: text.slice(0, REMINDER_MAX_CHARS) });
      }
    }
  }

  client.on("connect", publishSettings);
  client.on("error", (error) => console.error("MQTT error", error));
  window.addEventListener("tablequest:quest-alarm", onQuestAlarm);
  const timer = window.setInterval(checkReminders, REMINDER_CHECK_MS);

  return {
    update(userSettings, userReminders) {
      settings = toPicoSettings(userSettings);
      reminders = userReminders;
      publishSettings();
    },
    stop() {
      window.clearInterval(timer);
      window.removeEventListener("tablequest:quest-alarm", onQuestAlarm);
      client.end(true);
    },
  };
}
