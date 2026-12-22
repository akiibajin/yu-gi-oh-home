import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardMeta, CardTitle } from "@/components/ui/card";
import { createLobby, DEFAULT_MAX_LIFE_POINTS } from "@/lib/lobby";
import { activateLobbyCapability } from "@/lib/lobby-capability";
import { Input } from "@/components/ui/input";
import { CrownIcon } from "lucide-react";

const HOST_DISPLAY_NAME = "Host";

export default function CreateLobby() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [maxLifePoints, setMaxLifePoints] = useState(String(DEFAULT_MAX_LIFE_POINTS));

  const handleCreateLobby = async () => {
    const parsedMaxLifePoints = Number(maxLifePoints);
    if (
      !Number.isSafeInteger(parsedMaxLifePoints) ||
      parsedMaxLifePoints <= 0 ||
      parsedMaxLifePoints > 2_147_483_647
    ) {
      setError("Los puntos de vida máximos deben ser un entero entre 1 y 2147483647.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await createLobby(HOST_DISPLAY_NAME, undefined, parsedMaxLifePoints);

      if (result) {
        activateLobbyCapability(result.lobby.id, result.player.id);
        // Navigate to host display with lobby data
        const url = `/lobby/host/${result.lobby.id}?code=${result.lobby.lobby_code}&playerId=${result.player.id}`;
        console.log("Navigating to:", url);

        await navigate(url);
      } else {
        setError("No se pudo crear la sala. Inténtalo de nuevo.");
      }
    } catch (err) {
      console.error("Error creating lobby:", err);
      setError("Ocurrió un error. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-full flex-1 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="flex items-center gap-3">
            <CrownIcon className="w-6 h-6 text-amber-400" />
            <CardTitle>Crear una sala</CardTitle>
          </CardTitle>
          <Badge variant="default">Anfitrión</Badge>
        </CardHeader>
        <CardBody>
          <CardMeta className="px-0">Crea una sala nueva e invita a otros a unirse</CardMeta>
          <div className="space-y-5 mt-6">
            {error && (
              <div className="p-3 bg-red-950/30 border border-red-900/50 rounded-lg">
                <p className="text-sm text-red-200">{error}</p>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="max-life-points" className="text-sm font-medium text-amber-100">
                Puntos de vida iniciales
              </label>
              <Input
                id="max-life-points"
                type="number"
                min="1"
                max="2147483647"
                step="1"
                value={maxLifePoints}
                onChange={(event) => setMaxLifePoints(event.target.value)}
                disabled={loading}
                required
              />
              <p className="text-xs text-muted-foreground">
                Este valor también se usará al reiniciar la partida.
              </p>
            </div>

            <Button onClick={handleCreateLobby} disabled={loading} className="w-full">
              {loading ? "Creando..." : "Crear sala"}
            </Button>
            <Link to={"/lobby/"}>
              <Button className="w-full text-sm md:text-base truncate">
                Unirse a una sala existente
              </Button>
            </Link>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
