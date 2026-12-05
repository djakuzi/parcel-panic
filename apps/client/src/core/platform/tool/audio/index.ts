let audio: AudioContext | null = null;
export function playTone(freq = 420, delay = 0) {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
    const o = audio.createOscillator(),
      g = audio.createGain();
    const at = audio.currentTime + Math.max(0, Math.min(0.5, delay));
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.035, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.12);
    o.connect(g);
    g.connect(audio.destination);
    o.start(at);
    o.stop(at + 0.13);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  } catch {
    /* audio optional */
  }
}

export function closeAudio() {
  const context = audio;
  audio = null;
  void context?.close().catch(() => {});
}
