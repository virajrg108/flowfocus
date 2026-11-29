/** Play a gentle two-tone chime using the Web Audio API (no external audio assets needed). */
export function playBreakEndChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const playNote = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + startOffset + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration);
    };

    playNote(523.25, 0, 0.45);     // C5
    playNote(659.25, 0.16, 0.55);  // E5
    playNote(783.99, 0.32, 0.75);  // G5
  } catch {
    // Ignore audio context errors (e.g., autoplay restrictions)
  }
}

export function requestNotificationPermission(): void {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
}

export function sendBreakFinishedNotification(): void {
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification('Flowmo — Break Complete', {
        body: 'Your break is over. Ready for your next focus session?',
      });
    } catch {
      // Ignore notification errors
    }
  }
}
