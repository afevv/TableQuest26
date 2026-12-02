export function ringQuestAlarm(kind, alertMode, frequency) {
  // Pico mapping: listen for this event to ring the desk's own alarm.
  window.dispatchEvent(new CustomEvent("tablequest:quest-alarm", { detail: { kind } }));

  try {
    if (alertMode === "light") return;

    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = frequency;
    volume.gain.value = 0.1;
    tone.connect(volume).connect(audio.destination);
    tone.onended = () => audio.close();
    tone.start();
    tone.stop(audio.currentTime + 0.6);
  } catch {
    // Sound is unavailable; the message on screen still shows.
  }
}
