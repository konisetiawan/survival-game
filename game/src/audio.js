export function createAudio() {
  let context = null;
  let master = null;
  let fireGain = null;
  let fireSource = null;
  let muted = false;
  let crackleClock = 0;
  let noiseBuffer = null;

  function ensure() {
    if (context) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    context = new Audio();
    master = context.createGain(); master.gain.value = muted ? 0 : 0.62; master.connect(context.destination);
    const length = Math.floor(context.sampleRate * 0.65);
    noiseBuffer = context.createBuffer(1, length, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let seed = 92317;
    for (let i = 0; i < length; i += 1) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; data[i] = ((seed / 4294967296) * 2 - 1) * (i % 23 < 5 ? 0.8 : 0.16); }
    fireSource = context.createBufferSource(); fireSource.buffer = noiseBuffer; fireSource.loop = true;
    const filter = context.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 820;
    fireGain = context.createGain(); fireGain.gain.value = 0;
    fireSource.connect(filter); filter.connect(fireGain); fireGain.connect(master); fireSource.start();
  }
  function tone(frequency, duration, shape = "sine", volume = 0.18, endFrequency = frequency) {
    if (!context || muted) return;
    const now = context.currentTime;
    const osc = context.createOscillator(); const gain = context.createGain();
    osc.type = shape; osc.frequency.setValueAtTime(frequency, now); osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
    gain.gain.setValueAtTime(0.0001, now); gain.gain.exponentialRampToValueAtTime(volume, now + 0.012); gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain); gain.connect(master); osc.start(now); osc.stop(now + duration + 0.03);
  }
  const unlock = () => { ensure(); if (context?.state === "suspended") context.resume(); };
  const toggleMute = () => { muted = !muted; if (master && context) master.gain.setTargetAtTime(muted ? 0 : 0.62, context.currentTime, 0.04); return muted; };
  const pickup = () => { tone(690, 0.09, "sine", 0.1, 1040); };
  const chop = () => { tone(118, 0.12, "triangle", 0.18, 58); };
  const craft = () => { tone(510, 0.11, "triangle", 0.1, 750); tone(830, 0.15, "sine", 0.08, 1030); };
  const hurt = () => { tone(96, 0.22, "sawtooth", 0.22, 42); };
  const howl = () => { tone(410, 0.8, "sine", 0.1, 148); tone(325, 1.1, "triangle", 0.065, 118); };
  function update(dt, world, player) {
    if (!context || !fireGain) return;
    let near = false;
    for (const s of world.structures) if (s.kind === "campfire" && s.lit && Math.hypot(s.x - player.x, s.y - player.y) < 245) { near = true; break; }
    fireGain.gain.setTargetAtTime(near && !muted ? 0.055 : 0, context.currentTime, 0.18);
    crackleClock += dt;
    if (near && !muted && crackleClock > 0.31) { crackleClock = 0; tone(150 + (Math.floor(context.currentTime * 11) % 7) * 29, 0.035, "triangle", 0.028, 70); }
  }
  return { unlock, toggleMute, pickup, chop, craft, hurt, howl, update, get muted() { return muted; } };
}
