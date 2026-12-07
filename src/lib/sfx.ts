const MEDIA_BASE_URL = "https://ksaccwfvblnjylviusju.supabase.co/storage/v1/object/public/media/";

const changeLpUrl = `${MEDIA_BASE_URL}change-lp.mpeg`;
const loseDuelUrl = `${MEDIA_BASE_URL}lose%20the%20duel.mpeg`;
const beginDuel = `${MEDIA_BASE_URL}begin%20the%20duel.mpeg`;

export const soundboardSounds = [
  { id: "begin-duel", name: "Comienza el duelo", category: "Duelo", url: beginDuel },
  { id: "change-lp", name: "Cambio de LP", category: "Duelo", url: changeLpUrl },
  { id: "lose-duel", name: "Derrota", category: "Duelo", url: loseDuelUrl },
] as const;

let soundboardAudio: HTMLAudioElement | null = null;
let activeSoundboardId: string | null = null;
let soundboardPlaybackToken = 0;

function getAudio(src: string, existing: HTMLAudioElement | null) {
  if (typeof window === "undefined") return null;
  if (existing) return existing;
  const audio = new Audio(src);
  audio.preload = "auto";
  return audio;
}

function releaseAudio(audio: HTMLAudioElement) {
  audio.pause();
  audio.currentTime = 0;
  audio.onended = null;
  audio.onerror = null;
  audio.removeAttribute("src");
  audio.load();
}

export function stopSoundboardSound() {
  soundboardPlaybackToken += 1;
  activeSoundboardId = null;
  if (!soundboardAudio) return;
  soundboardAudio.pause();
  soundboardAudio.currentTime = 0;
  soundboardAudio.onended = null;
  soundboardAudio.onerror = null;
}

export async function playSoundboardSound(
  soundId: string,
  callbacks: { onEnded: () => void; onError: () => void },
): Promise<boolean> {
  const sound = soundboardSounds.find((candidate) => candidate.id === soundId);
  if (!sound || typeof window === "undefined") return false;

  stopSoundboardSound();
  if (!soundboardAudio || soundboardAudio.src !== new URL(sound.url, window.location.href).href) {
    soundboardAudio = getAudio(sound.url, null);
  }
  if (!soundboardAudio) return false;

  const audio = soundboardAudio;
  const playbackToken = ++soundboardPlaybackToken;
  activeSoundboardId = soundId;
  audio.volume = 0.5;
  audio.onended = () => {
    if (soundboardPlaybackToken !== playbackToken || activeSoundboardId !== soundId) return;
    activeSoundboardId = null;
    callbacks.onEnded();
  };
  audio.onerror = () => {
    if (soundboardPlaybackToken !== playbackToken || activeSoundboardId !== soundId) return;
    activeSoundboardId = null;
    callbacks.onError();
  };

  try {
    await audio.play();
    return soundboardPlaybackToken === playbackToken && activeSoundboardId === soundId;
  } catch {
    if (soundboardPlaybackToken === playbackToken && activeSoundboardId === soundId) {
      activeSoundboardId = null;
      callbacks.onError();
    }
    return false;
  }
}

export function cleanupSoundboardAudio() {
  stopSoundboardSound();
  if (soundboardAudio) {
    releaseAudio(soundboardAudio);
    soundboardAudio = null;
  }
}
