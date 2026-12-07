import { useEffect } from 'react';

let context: AudioContext | null = null;
let lastPlayed = 0;
const pendingAlerts = new Set<string>();
let alertTimer: number | undefined;
const recent = new Set<string>();
function audioContext() {
  if (context?.state === 'closed') context = null;
  const Constructor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!context && Constructor) context = new Constructor();
  return context;
}
/**
 * A browser starts the context suspended until the page has been interacted with, and
 * mobile browsers suspend it again every time the app is backgrounded. Resuming has to
 * be retried on each alert, otherwise the first trip to the home screen silences the app
 * for the rest of the session.
 */
async function readyAudio() {
  try {
    const audio = audioContext();
    if (!audio) return null;
    if (audio.state !== 'running') await audio.resume();
    return audio.state === 'running' ? audio : null;
  }
  catch { return null; }
}
export async function unlockNotificationAudio() {
  const audio = await readyAudio();
  if (!audio) return false;
  if (pendingAlerts.size) void playNotificationSound(false, [...pendingAlerts]);
  return true;
}
export async function playNotificationSound(test = false, eventIds: string | string[] = []) {
  if (!test && document.visibilityState !== 'visible') return false;
  if (!test) {
    for (const id of typeof eventIds === 'string' ? [eventIds] : eventIds) {
      if (id && !recent.has(id)) pendingAlerts.add(id);
    }
    if (!pendingAlerts.size) return false;
  }
  try {
    const audio = await readyAudio();
    if (!audio) return false;
    if (!test && Date.now() - lastPlayed < 1200) {
      if (alertTimer === undefined) alertTimer = window.setTimeout(() => {
        alertTimer = undefined;
        if (pendingAlerts.size) void playNotificationSound(false, [...pendingAlerts]);
      }, 1200);
      return false;
    }
    const start = audio.currentTime;
    for (const [offset, frequency] of [[0, 880], [0.17, 1174]]) {
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start + offset);
      gain.gain.linearRampToValueAtTime(0.18, start + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + offset + 0.22);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(start + offset); oscillator.stop(start + offset + 0.24);
    }
    lastPlayed = Date.now();
    if (!test) {
      for (const id of pendingAlerts) recent.add(id);
      pendingAlerts.clear();
      while (recent.size > 150) recent.delete(recent.values().next().value!);
    }
    return true;
  } catch { return false; }
}
export function useNotificationSound(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const unlock = () => { void unlockNotificationAudio(); };
    const receive = (event: MessageEvent) => {
      if (event.data?.type !== 'criticare:push-received' || document.hidden) return;
      void playNotificationSound(false, event.data.id);
      window.dispatchEvent(new Event('criticare:push-received'));
    };
    document.addEventListener('pointerdown', unlock, { passive: true });
    document.addEventListener('touchend', unlock, { passive: true });
    document.addEventListener('keydown', unlock);
    const onVisible = () => { if (!document.hidden) void unlockNotificationAudio(); };
    document.addEventListener('visibilitychange', onVisible);
    navigator.serviceWorker?.addEventListener('message', receive);
    return () => {
      pendingAlerts.clear();
      recent.clear();
      lastPlayed = 0;
      document.removeEventListener('visibilitychange', onVisible);
      window.clearTimeout(alertTimer);
      alertTimer = undefined;
      document.removeEventListener('pointerdown', unlock);
      document.removeEventListener('touchend', unlock);
      document.removeEventListener('keydown', unlock);
      navigator.serviceWorker?.removeEventListener('message', receive);
    };
  }, [active]);
}
