import { LifePointsCounter } from "@/components/life-points-counter";
import { useIsMobile } from "@/hooks/use-mobile";

import type { LobbyPlayer } from "@/lib/lobby";
import { useMemo } from "react";
import { getSafeAvatarImages } from "@/lib/avatars";
import { XCircleIcon } from "lucide-react";
import { Button, Card, CardBody, CardHeader, CardTitle } from "reend-components";
import FlipNumberComponent from "./ui/flip-number";

interface LobbyPlayerCardProps {
  player: LobbyPlayer;
  showControls?: boolean;
  maxLifePoints?: number;
  withCard?: boolean;
  onQuit?: () => void | Promise<void>;
  quitDisabled?: boolean;
  counterSize?: number;
  fillCard?: boolean;
}

export function LobbyPlayerCard({
  player,
  maxLifePoints = 8000,
  onQuit,
  withCard = true,
  quitDisabled = false,
  counterSize,
  fillCard = false,
}: LobbyPlayerCardProps) {
  const isMobile = useIsMobile();
  const clamped = useMemo(() => Math.max(0, player.life_points), [player.life_points]);
  const isEmergency = clamped > 0 && clamped <= 2000;
  const avatar = getSafeAvatarImages(player.player_name || player.avatar_url);
  const currentPlayerImage =
    clamped > 2000
      ? avatar.standing
      : isEmergency
        ? (avatar.risk ?? avatar.standing)
        : (avatar.lost ?? avatar.risk ?? avatar.standing);
  const displaySize = counterSize ?? (isMobile ? 200 : 250);
  const scoreFontSize = Math.min(56, Math.max(24, Math.round(displaySize * 0.25)));
  const lifePointsCounter = (
    <LifePointsCounter
      strokeWidth={counterSize ? Math.max(10, Math.round(displaySize * 0.072)) : isMobile ? 15 : 18}
      size={displaySize}
      value={clamped}
      isEmergency={isEmergency}
      max={maxLifePoints}
      currentPlayerImage={currentPlayerImage}
      playerName={player.player_name}
    />
  );

  if (fillCard) {
    return (
      <Card
        className={`relative flex h-full min-h-0 w-full max-w-none flex-col overflow-hidden border-amber-500/30 shadow-lg ${
          player.is_host ? "border-blue-500 border-2" : ""
        }`}
      >
        {onQuit ? (
          <Button
            onClick={onQuit}
            disabled={quitDisabled}
            className="absolute right-2 top-2 z-10 h-9 w-9 p-0"
            title="Quitar jugador"
            aria-label={`Quitar a ${player.player_name} de la sala`}
            type="button"
          >
            <XCircleIcon className="h-4 w-4" />
          </Button>
        ) : null}
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="shrink-0 px-3 pb-1 pt-3 text-center sm:px-4 sm:pt-4">
            <div
              className="truncate px-8 text-sm font-semibold text-foreground sm:text-base"
              title={player.player_name}
            >
              {player.player_name}
            </div>
            <div className="mt-1 font-bold leading-none tabular-nums">
              <FlipNumberComponent number={clamped} style={{ fontSize: `${scoreFontSize}px` }} />
            </div>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center p-2 sm:p-3">
            {lifePointsCounter}
          </div>
        </div>
      </Card>
    );
  }

  return withCard ? (
    <Card
      className={`relative h-fit max-w-95 gap-0 ${player.is_host ? "border-blue-500 border-2" : ""}`}
    >
      <CardHeader className="space-y-1 pt-8">
        <div className="flex justify-between gap-2">
          {onQuit ? (
            <Button
              onClick={onQuit}
              disabled={quitDisabled}
              className="absolute right-3 top-3 h-9 w-9 p-0"
              title="Quitar jugador"
              type="button"
            >
              <XCircleIcon className="h-4 w-4" />
            </Button>
          ) : null}
          <CardTitle className="mb-3 w-full text-center text-2xl font-bold md:text-3xl">
            <FlipNumberComponent number={clamped} />
          </CardTitle>
        </div>
      </CardHeader>
      <CardBody className="p-3 pt-0">
        <div>{lifePointsCounter}</div>
      </CardBody>
    </Card>
  ) : (
    <div className="flex w-full flex-col items-center justify-center">
      <FlipNumberComponent number={clamped} />
      {lifePointsCounter}
    </div>
  );
}
