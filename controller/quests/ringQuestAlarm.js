export function ringQuestAlarm(kind, alertMode, frequency) {
  window.dispatchEvent(new CustomEvent("tablequest:quest-alarm", { detail: { kind } }));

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
}
