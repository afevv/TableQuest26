import { getWaterPlan } from "../water/waterPlan";

const REMINDER_CHECK_MS = 15 * 1000;
const REMINDER_MAX_CHARS = 80;

const encoder = new TextEncoder();
let writer = null;
let settings = null;
let reminders = [];
const sentOn = {};

function toPicoSettings(settings) {
  return {
    type: "settings",
    mode: settings.alertMode,
    steadyLight: settings.steadyLight,
    waterMinutes: getWaterPlan(settings).alertMinutes,
    waterMl: settings.water.perAlertMl,
  };
}

function send(message) {
  writer?.write(encoder.encode(JSON.stringify(message) + "\n"));
}

async function open(port) {
  await port.open({ baudRate: 115200 });
  writer = port.writable.getWriter();
  if (settings) send(settings);
}

function checkReminders() {
  const now = new Date();
  const time = now.toTimeString().slice(0, 5);
  const today = now.toDateString();

  for (const { id, time: at, text, enabled } of reminders) {
    if (enabled && at === time && sentOn[id] !== today) {
      sentOn[id] = today;
      send({ type: "reminder", text: text.slice(0, REMINDER_MAX_CHARS) });
    }
  }
}

export async function connectPico() {
  open(await navigator.serial.requestPort());
}

export function updatePico(userSettings, userReminders) {
  settings = toPicoSettings(userSettings);
  reminders = userReminders;
  send(settings);
}

navigator.serial?.getPorts().then(([port]) => port && open(port));
navigator.serial?.addEventListener("connect", ({ target }) => open(target));
navigator.serial?.addEventListener("disconnect", () => (writer = null));
window.addEventListener("tablequest:quest-alarm", ({ detail }) => send({ type: "quest", kind: detail.kind }));
window.setInterval(checkReminders, REMINDER_CHECK_MS);
