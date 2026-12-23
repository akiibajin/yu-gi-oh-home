export type SoundboardMediaKind = "audio" | "video";

export interface SoundboardSound {
  id: string;
  name: string;
  category: string;
  url: string;
  kind: SoundboardMediaKind;
}

const SOUND_METADATA: Record<string, { name: string; category: string }> = {
  "begin the duel.mpeg": { name: "Comienza el duelo", category: "Duelo" },
  "change-lp.mpeg": { name: "Cambio de LP", category: "Duelo" },
  "lose the duel.mpeg": { name: "Derrota", category: "Duelo" },
};

function toDisplayName(value: string): string {
  return value
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase());
}

export function getSoundboardMetadata(path: string): Pick<SoundboardSound, "name" | "category"> {
  const segments = path.split("/");
  const fileName = segments[segments.length - 1] ?? path;
  const normalizedFileName = fileName.toLocaleLowerCase();
  const mpegEquivalent = normalizedFileName.replace(/\.mp3$/i, ".mpeg");
  const knownSound = SOUND_METADATA[normalizedFileName] ?? SOUND_METADATA[mpegEquivalent];
  if (knownSound) return knownSound;

  const parentFolder = segments.length > 1 ? segments[segments.length - 2] : undefined;
  return {
    name: toDisplayName(fileName),
    category: parentFolder ? toDisplayName(parentFolder) : "Duelo",
  };
}

let soundboardAudio: HTMLAudioElement | null = null;
let activeSoundboardId: string | null = null;
let soundboardPlaybackToken = 0;

function getAudio(src: string) {
  if (typeof window === "undefined") return null;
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
  sound: SoundboardSound,
  callbacks: { onEnded: () => void; onError: () => void },
): Promise<boolean> {
  if (!sound?.url || typeof window === "undefined") return false;

  stopSoundboardSound();
  const soundUrl = new URL(sound.url, window.location.href).href;
  if (soundboardAudio && soundboardAudio.src !== soundUrl) {
    releaseAudio(soundboardAudio);
    soundboardAudio = null;
  }
  if (!soundboardAudio) soundboardAudio = getAudio(soundUrl);
  if (!soundboardAudio) return false;

  const audio = soundboardAudio;
  const playbackToken = ++soundboardPlaybackToken;
  activeSoundboardId = sound.id;
  audio.volume = 0.5;
  audio.onended = () => {
    if (soundboardPlaybackToken !== playbackToken || activeSoundboardId !== sound.id) return;
    activeSoundboardId = null;
    callbacks.onEnded();
  };
  audio.onerror = () => {
    if (soundboardPlaybackToken !== playbackToken || activeSoundboardId !== sound.id) return;
    activeSoundboardId = null;
    callbacks.onError();
  };

  try {
    await audio.play();
    return soundboardPlaybackToken === playbackToken && activeSoundboardId === sound.id;
  } catch {
    if (soundboardPlaybackToken === playbackToken && activeSoundboardId === sound.id) {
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

function getLifePointChangeSound(): SoundboardSound | null {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (!supabaseUrl || typeof window === "undefined") return null;

  return {
    id: "life-points-change",
    name: "Life points changed",
    category: "Duel",
    url: `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/media/lp change 5ds.mp3`,
    kind: "audio",
  };
}

export function preloadLifePointChangeSfx() {
  const sound = getLifePointChangeSound();
  if (!sound) return;

  const soundUrl = new URL(sound.url, window.location.href).href;
  if (soundboardAudio && soundboardAudio.src !== soundUrl) {
    releaseAudio(soundboardAudio);
    soundboardAudio = null;
  }
  if (!soundboardAudio) soundboardAudio = getAudio(soundUrl);
  soundboardAudio?.load();
}

export function playLifePointChangeSfx() {
  const sound = getLifePointChangeSound();
  if (!sound) return;

  void playSoundboardSound(sound, { onEnded: () => {}, onError: () => {} });
}
