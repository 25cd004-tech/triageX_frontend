// Urgent two-tone alarm made with the Web Audio API (no sound file needed).
// Browsers only allow audio after the user has clicked or pressed a key once on the page.
let ctx: AudioContext | null = null

export function unlockAudio() {
  try {
    if (!ctx) { const AC = window.AudioContext || (window as any).webkitAudioContext; ctx = new AC() }
    if (ctx.state === 'suspended') void ctx.resume()
  } catch { /* audio not supported */ }
}

export function playAlert(): boolean {
  if (!ctx || ctx.state !== 'running') return false
  const c = ctx, t0 = c.currentTime
  ;[0, 0.3, 0.6].forEach((d, i) => {
    const o = c.createOscillator(), g = c.createGain()
    o.type = 'square'; o.frequency.value = i % 2 ? 880 : 1175
    g.gain.setValueAtTime(0.0001, t0 + d)
    g.gain.exponentialRampToValueAtTime(0.16, t0 + d + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.25)
    o.connect(g); g.connect(c.destination); o.start(t0 + d); o.stop(t0 + d + 0.27)
  })
  return true
}
