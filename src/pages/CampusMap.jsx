import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ScanLine } from "lucide-react";
import { useLoad } from "../hooks/useLoad.js";
import { PageHead, Loading } from "../components/ui.jsx";
import { LocationPicker } from "../components/Location.jsx";

export function CampusMap() {
  const { data: c, error } = useLoad("/catalogos"),
    [space, setSpace] = useState("");
  if (!c) return <Loading error={error} />;
  const selectedRoom = c.espacio.find((room) => String(room.id) === space);
  const selectedBuilding = selectedRoom
    ? c.edificio.find((b) => b.id === selectedRoom.edificio_id)
    : null;

  return (
    <>
      <PageHead
        eyebrow="INFRAESTRUCTURA Y LOCALIZACIÓN"
        title="Mapa interactivo del campus"
        description="Busca por salón, elige un edificio sobre el plano oficial del ITT e inicia un reporte en un clic."
      >
        <Link className="button" to="/nueva-incidencia?escanear=1">
          <ScanLine size={17} aria-hidden="true" /> Escanear etiqueta QR
        </Link>
      </PageHead>
      <section className="panel form-panel map-page-panel">
        <LocationPicker
          catalogs={c}
          space={space}
          setSpace={setSpace}
          mapOpen
        />
        {selectedRoom && (
          <div className="map-cta-bar">
            <div>
              <strong>
                {selectedRoom.clave} · {selectedRoom.nombre}
              </strong>
              <small>
                {selectedBuilding
                  ? `Edificio ${selectedBuilding.clave} · ${selectedBuilding.nombre}`
                  : ""}
              </small>
            </div>
            <Link
              className="button primary"
              to={"/nueva-incidencia?espacio=" + space}
            >
              Reportar en {selectedRoom.clave} <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
