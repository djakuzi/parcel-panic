let audio: AudioContext | null = null;
export function playTone(freq = 420) {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, audio.currentTime);
    g.gain.setValueAtTime(0.035, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
    o.connect(g);
    g.connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.13);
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
