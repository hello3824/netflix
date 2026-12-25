/**
 * Suono d'apertura, composto qui con Web Audio: quello di Netflix è un marchio e non si copia.
 * Restituisce la funzione che lo ferma.
 */
export function playIntro(): () => void {
  if (typeof AudioContext === 'undefined') return () => undefined;
  const audio = new AudioContext();
  const master = audio.createGain();
  master.gain.value = 0.2;
  master.connect(audio.destination);
  const note = (type: OscillatorType, from: number, to: number, start: number, length: number, peak: number) => {
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    const at = audio.currentTime + start;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(peak, at + 0.04);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(volume).connect(master);
    oscillator.start(at);
    oscillator.stop(at + length);
  };
  // un colpo basso, poi tre note che salgono
  note('sine', 110, 55, 0, 0.7, 1);
  note('triangle', 220, 220, 0.16, 1.3, 0.35);
  note('triangle', 330, 330, 0.3, 1.2, 0.3);
  note('triangle', 494, 494, 0.44, 1.2, 0.25);
  return () => void audio.close();
}
