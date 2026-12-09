import { getWaterPlan } from "../water/waterPlan";

const REMINDER_CHECK_MS = 15 * 1000;
const REMINDER_MAX_CHARS = 80;

const encoder = new TextEncoder();
let writer = null;
let connected = false;
let welcomed = false;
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

function setConnected(value) {
  connected = value;
  window.dispatchEvent(new CustomEvent("tablequest:pico-status", { detail: value }));
}

export function isPicoConnected() {
  return connected;
}

// Once both are true: user logged in (settings loaded) and Pico connected.
// shortcut: once per page load, so signing out and in again without a reload shows no welcome.
function sendWelcome() {
  if (!settings || !writer || welcomed) return;
  welcomed = true;
  send({ type: "welcome" });
}

async function open(port) {
  try {
    await port.open({ baudRate: 115200 });
  } catch {
    return; // Port already open (here or in another tab)
  }
  writer = port.writable.getWriter();
  setConnected(true);
  if (settings) send(settings);
  sendWelcome();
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
  const port = await navigator.serial.requestPort().catch(() => null); // null = user closed the picker
  if (port) open(port);
}

export function updatePico(userSettings, userReminders) {
  settings = toPicoSettings(userSettings);
  reminders = userReminders;
  send(settings);
  sendWelcome();
}

navigator.serial?.getPorts().then(([port]) => port && open(port));
navigator.serial?.addEventListener("connect", ({ target }) => open(target));
navigator.serial?.addEventListener("disconnect", () => {
  writer = null;
  setConnected(false);
});
window.addEventListener("tablequest:quest-alarm", ({ detail }) => send({ type: "quest", kind: detail.kind }));
window.setInterval(checkReminders, REMINDER_CHECK_MS);
