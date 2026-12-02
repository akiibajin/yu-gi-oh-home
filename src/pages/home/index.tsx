import { Button } from "@/components/ui/button";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router";
import { TacticalBadge } from "reend-components";

function Home() {
  return (
    <div className="flex min-h-full w-full justify-center p-1 sm:p-4 items-center">
      <div className="w-full max-w-4xl space-y-6">
        <Card hoverable className="panel-glass-dark">
          <CardHeader>
            <div className="flex items-center w-full justify-between">
              <div>
                <CardTitle className="text-sm md:text-base">
                  Herramientas y funciones de duelo
                </CardTitle>
                <CardDescription className="text-xs md:text-sm">
                  Utilidades esenciales para cualquier duelista
                </CardDescription>
              </div>
              <TacticalBadge variant="default">
                ARSENAL
              </TacticalBadge>
            </div>
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-2 place-items-center md:grid-cols-3 lg:grid-cols-4 gap-3">
              <Link to={"/card-maker"}>
                <Button
                  className="p-2"
                  size="lg"
                  variant="primary"
                  type="button"
                >
                  Creador de cartas
                </Button>
              </Link>
              <Link to={"/lobby/create"}>
                <Button
                  className="p-2"
                  size="lg"
                  variant="primary"
                  type="button"
                >
                  Crear sala
                </Button>
              </Link>
              <Link to={"/lobby/join"}>
                <Button
                  className="p-2"
                  size="lg"
                  variant="primary"
                  type="button"
                >
                  Unirse a sala
                </Button>
              </Link>
              <Link to="/lobby">
                <Button
                  className="p-2"
                  size="lg"
                  variant="primary"
                  type="button"
                >
                  Salas activas
                </Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

export default Home;
