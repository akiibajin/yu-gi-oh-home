import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  cleanupSoundboardAudio,
  playSoundboardSound,
  stopSoundboardSound,
  type SoundboardSound,
} from "@/lib/sfx";
import { getSoundCatalog } from "@/lib/sound-catalog";
import { Music2Icon, PlayIcon, RotateCcwIcon, SquareIcon } from "lucide-react";

type Position = { x: number; y: number };
type DragStart = {
  pointerId: number;
  x: number;
  y: number;
  position: Position;
  moved: boolean;
};

const POSITION_STORAGE_KEY = "guest-soundboard-position";
const BUTTON_SIZE = 56;

function clampPosition(position: Position): Position {
  if (typeof window === "undefined") return position;
  return {
    x: Math.min(Math.max(position.x, 0), Math.max(0, window.innerWidth - BUTTON_SIZE)),
    y: Math.min(Math.max(position.y, 0), Math.max(0, window.innerHeight - BUTTON_SIZE)),
  };
}

function getDefaultPosition(): Position {
  return clampPosition({
    x: window.innerWidth - BUTTON_SIZE - 24,
    y: window.innerHeight - BUTTON_SIZE - 24,
  });
}

function readSavedPosition(): Position | null {
  try {
    const saved = window.localStorage.getItem(POSITION_STORAGE_KEY);
    if (!saved) return null;
    const position: unknown = JSON.parse(saved);
    if (
      typeof position === "object" &&
      position !== null &&
      "x" in position &&
      "y" in position &&
      typeof position.x === "number" &&
      typeof position.y === "number" &&
      Number.isFinite(position.x) &&
      Number.isFinite(position.y)
    ) {
      return clampPosition({ x: position.x, y: position.y });
    }
  } catch {
    // Ignore unavailable or malformed local storage.
  }
  return null;
}

export function GuestSoundboard() {
  const [position, setPosition] = useState<Position | null>(null);
  const [open, setOpen] = useState(false);
  const [playingSoundId, setPlayingSoundId] = useState<string | null>(null);
  const [sounds, setSounds] = useState<SoundboardSound[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [catalogError, setCatalogError] = useState("");
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [playbackError, setPlaybackError] = useState(false);
  const dragStartRef = useRef<DragStart | null>(null);
  const suppressClickRef = useRef(false);
  const playRequestRef = useRef(0);

  useEffect(() => {
    setPosition(readSavedPosition() ?? getDefaultPosition());
  }, []);

  useEffect(() => {
    if (!open || catalogLoaded) return;
    let cancelled = false;

    const loadCatalog = async () => {
      setCatalogLoading(true);
      setCatalogError("");
      try {
        const catalog = await getSoundCatalog();
        if (cancelled) return;
        setSounds(catalog);
        setCatalogLoaded(true);
      } catch (error) {
        console.error("Error loading soundboard catalog:", error);
        if (!cancelled) {
          setCatalogError(
            "No se pudo cargar el catálogo. Comprueba que el bucket media permita listar archivos.",
          );
        }
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    };

    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [open, catalogLoaded, catalogAttempt]);

  useEffect(() => {
    if (!position) return;
    try {
      window.localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(position));
    } catch {
      // The soundboard remains usable when storage is unavailable.
    }
  }, [position]);

  useEffect(() => {
    const onResize = () => {
      setPosition((current) => (current ? clampPosition(current) : current));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(
    () => () => {
      playRequestRef.current += 1;
      cleanupSoundboardAudio();
    },
    [],
  );

  const stopPlayback = () => {
    playRequestRef.current += 1;
    stopSoundboardSound();
    setPlayingSoundId(null);
    setPlaybackError(false);
  };

  const playSound = async (sound: SoundboardSound) => {
    const request = ++playRequestRef.current;
    setPlaybackError(false);
    setPlayingSoundId(sound.id);
    const started = await playSoundboardSound(sound, {
      onEnded: () => {
        if (playRequestRef.current === request) setPlayingSoundId(null);
      },
      onError: () => {
        if (playRequestRef.current !== request) return;
        setPlayingSoundId(null);
        setPlaybackError(true);
      },
    });
    if (!started && playRequestRef.current === request) {
      setPlayingSoundId(null);
      setPlaybackError(true);
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!position || !event.isPrimary || event.button !== 0) return;
    dragStartRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      position,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const dragStart = dragStartRef.current;
    if (!dragStart || dragStart.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - dragStart.x;
    const deltaY = event.clientY - dragStart.y;
    if (!dragStart.moved && Math.hypot(deltaX, deltaY) < 5) return;
    dragStart.moved = true;
    setPosition(
      clampPosition({
        x: dragStart.position.x + deltaX,
        y: dragStart.position.y + deltaY,
      }),
    );
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartRef.current?.pointerId !== event.pointerId) return;
    suppressClickRef.current = dragStartRef.current.moved;
    dragStartRef.current = null;
  };

  const resetPosition = () => setPosition(getDefaultPosition());

  if (!position) return null;

  return (
    <>
      <Button
        type="button"
        variant="primary"
        size="icon"
        aria-label="Abrir soundboard"
        aria-haspopup="dialog"
        title="Soundboard (puedes arrastrar este botón)"
        className="fixed z-40 h-14 w-14 touch-none rounded-full shadow-lg"
        style={{ left: position.x, top: position.y }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragStartRef.current = null;
          suppressClickRef.current = false;
        }}
        onClick={() => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          setOpen(true);
        }}
      >
        <Music2Icon aria-hidden="true" className="h-6 w-6" />
      </Button>

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) stopPlayback();
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-135 overflow-hidden">
          <DialogHeader className="flex-col items-start gap-2 pr-12">
            <DialogTitle>Soundboard del duelo</DialogTitle>
            <DialogDescription className="mt-0 flex-none overflow-visible p-0 text-sm text-muted-foreground">
              Elige un sonido para reproducirlo. Solo puede sonar uno a la vez.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
            {catalogLoading ? (
              <p role="status" className="py-8 text-center text-sm text-muted-foreground">
                Cargando sonidos…
              </p>
            ) : catalogError ? (
              <div className="space-y-3 py-6 text-center">
                <p role="alert" className="text-sm text-destructive">
                  {catalogError}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setCatalogAttempt((attempt) => attempt + 1)}
                >
                  Reintentar
                </Button>
              </div>
            ) : sounds.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No hay archivos .mp3 o .mpeg disponibles en el soundboard.
              </p>
            ) : (
              sounds.map((sound) => {
                const isPlaying = playingSoundId === sound.id;
                return (
                  <div
                    key={sound.id}
                    className="flex items-center justify-between gap-3 border border-border bg-surface-2 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{sound.name}</p>
                      <p className="text-xs text-muted-foreground">{sound.category}</p>
                    </div>
                    {isPlaying ? (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        aria-label={`Detener ${sound.name}`}
                        onClick={stopPlayback}
                      >
                        <SquareIcon aria-hidden="true" className="h-4 w-4" />
                        Detener
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        aria-label={`Reproducir ${sound.name}`}
                        onClick={() => void playSound(sound)}
                      >
                        <PlayIcon aria-hidden="true" className="h-4 w-4" />
                        Reproducir
                      </Button>
                    )}
                  </div>
                );
              })
            )}
            {playbackError ? (
              <p role="alert" className="text-sm text-destructive">
                No se pudo cargar el sonido. Comprueba tu conexión e inténtalo de nuevo.
              </p>
            ) : null}
          </div>
          <div className="flex justify-end border-t border-border px-4 py-3 sm:px-6">
            <Button type="button" variant="ghost" size="sm" onClick={resetPosition}>
              <RotateCcwIcon aria-hidden="true" className="h-4 w-4" />
              Restablecer botón
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
