import { useState, useEffect, useRef } from "react";
import {
  MapPin,
  Camera,
  ScanLine,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  X,
} from "lucide-react";
import { photosToJSON } from "../api";
import map from "../assets/mapa-itt.jpg";
import jsQR from "jsqr";
import { Field, Input, Select, ErrorBox } from "./ui.jsx";
import { reveal } from "../navigation.js";

function searchable(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

export function LocationPicker({
  catalogs,
  space,
  setSpace,
  showMap = true,
  mapOpen = false,
  invalidSpace = "",
}) {
  const [building, setBuilding] = useState(""),
    [spaceQuery, setSpaceQuery] = useState(""),
    [zoom, setZoom] = useState(1),
    [shared, setShared] = useState(""),
    roomPanel = useRef(null);

  const activeBuildings = catalogs?.edificio.filter((b) => b.activo) || [];
  const buildingsById = new Map(activeBuildings.map((b) => [b.id, b]));
  const spaces =
    catalogs?.espacio.filter(
      (e) => buildingsById.has(e.edificio_id) && e.activo,
    ) || [];

  const selected = spaces.find((e) => String(e.id) === String(space));
  const activeId = String(selected?.edificio_id || building);
  const activeBuilding = activeBuildings.find(
    (b) => String(b.id) === activeId,
  );
  const rooms = spaces.filter((r) => String(r.edificio_id) === activeId);

  const pins = new Map();
  for (const b of activeBuildings) {
    const room = spaces.find(
      (r) => r.edificio_id === b.id && r.mapa_x != null && r.mapa_y != null,
    );
    if (!room) continue;
    const position = Number(room.mapa_x).toFixed(4) + "/" + Number(room.mapa_y).toFixed(4);
    if (!pins.has(position)) pins.set(position, { room, buildings: [] });
    pins.get(position).buildings.push(b);
  }

  const query = searchable(spaceQuery.trim());
  const allMatches = query
    ? spaces.filter((room) => {
        const b = buildingsById.get(room.edificio_id);
        return searchable(
          `${b?.clave || ""} ${b?.nombre || ""} ${room.clave} ${room.nombre}`,
        ).includes(query);
      })
    : [];
  const matches = allMatches.slice(0, 12);
  const matchedBuildingIds = new Set(allMatches.map((r) => r.edificio_id));

  function chooseBuilding(id) {
    setBuilding(String(id));
    setSpace("");
    setShared("");
  }

  return (
    <>
      {catalogs?.demostracion && (
        <p className="muted">
          Plano oficial del ITT con edificios y salones representativos habilitados para pruebas.
        </p>
      )}

      <div className="room-search">
        <div className="search-input-wrap">
          <Input
            label="Buscar salón"
            placeholder="Clave, edificio o nombre (ej. T-02, cómputo, cafetería, B-1…)"
            value={spaceQuery}
            onChange={(event) => setSpaceQuery(event.target.value)}
          />
          {spaceQuery && (
            <button
              type="button"
              className="search-clear icon-button"
              aria-label="Limpiar búsqueda de salón"
              onClick={() => setSpaceQuery("")}
            >
              <X size={16} />
            </button>
          )}
        </div>
        {query &&
          (matches.length ? (
            <>
              <ul aria-label="Salones encontrados">
                {matches.map((room) => {
                  const b = buildingsById.get(room.edificio_id);
                  return (
                    <li key={room.id}>
                      <button
                        type="button"
                        className="button small"
                        onClick={() => {
                          chooseBuilding(room.edificio_id);
                          setSpace(String(room.id));
                          setSpaceQuery("");
                          if (roomPanel.current) {
                            requestAnimationFrame(() =>
                              reveal(roomPanel.current),
                            );
                          }
                        }}
                      >
                        {room.clave} · {room.nombre}
                        {b ? ` (${b.clave})` : ""}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {allMatches.length > matches.length && (
                <small className="muted">
                  Mostrando {matches.length} de {allMatches.length} coincidencias. Escribe más letras para acotar.
                </small>
              )}
            </>
          ) : (
            <p className="muted" role="status">
              No encontramos edificios ni salones con esa búsqueda.
            </p>
          ))}
      </div>

      <div className="form-grid">
        <Select
          label="Edificio"
          value={selected?.edificio_id || building}
          onChange={(e) => {
            chooseBuilding(e.target.value);
          }}
        >
          <option value="">Selecciona un edificio ({activeBuildings.length} disponibles)</option>
          {activeBuildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.clave} · {b.nombre}
            </option>
          ))}
        </Select>
        <Select
          label="Aula o espacio"
          name="espacio"
          error={invalidSpace}
          value={space}
          onChange={(e) => setSpace(e.target.value)}
          required
        >
          <option value="">
            {activeId
              ? `Selecciona un espacio (${rooms.length})`
              : "Primero elige un edificio o busca arriba"}
          </option>
          {rooms.map((e) => (
            <option key={e.id} value={e.id}>
              {e.clave} · {e.nombre}
            </option>
          ))}
        </Select>
      </div>

      {selected && activeBuilding && (
        <div className="selected-space-banner" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <div>
            <strong>
              {selected.clave} · {selected.nombre}
            </strong>
            <span>
              Edificio {activeBuilding.clave} · {activeBuilding.nombre}
            </span>
          </div>
          <button
            type="button"
            className="text-button"
            onClick={() => chooseBuilding("")}
          >
            Cambiar
          </button>
        </div>
      )}

      {showMap && (
        <details className="map-details" open={mapOpen || undefined}>
          <summary>
            <MapPin size={17} aria-hidden="true" />{" "}
            {mapOpen
              ? `Plano interactivo del campus (${pins.size} ubicaciones)`
              : "Seleccionar en el mapa del campus"}
          </summary>
          <div className="map-toolbar">
            <p className="muted">
              Toca la clave de un edificio sobre el plano y elige abajo su aula o área.
            </p>
            <div className="zoom-controls" role="group" aria-label="Zoom del mapa">
              <button
                type="button"
                className="button small"
                disabled={zoom <= 1}
                onClick={() => setZoom((z) => Math.max(1, +(z - 0.65).toFixed(2)))}
              >
                <ZoomOut size={14} aria-hidden="true" /> Alejar
              </button>
              <span className="zoom-readout">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="button small"
                disabled={zoom >= 2.3}
                onClick={() => setZoom((z) => Math.min(2.3, +(z + 0.65).toFixed(2)))}
              >
                <ZoomIn size={14} aria-hidden="true" /> Acercar
              </button>
            </div>
          </div>

          <div className="campus-plan-viewport">
            <div
              className="campus-plan"
              style={
                zoom > 1
                  ? { width: `${Math.round(zoom * 100)}%`, maxWidth: "none" }
                  : undefined
              }
            >
              <img src={map} alt="Plano del campus del Tecnológico de Toluca" />
              {[...pins].map(([position, { room, buildings }]) => {
                const isPressed = buildings.some(
                  (b) => String(b.id) === activeId,
                );
                const isMatch =
                  query.length > 0 &&
                  buildings.some((b) => matchedBuildingIds.has(b.id));
                const isDimmed = query.length > 0 && !isMatch && !isPressed;
                const tooltipText = buildings
                  .map((b) => `${b.clave} · ${b.nombre}`)
                  .join(" / ");
                return (
                  <button
                    type="button"
                    className={
                      "campus-pin" +
                      (isMatch ? " match" : "") +
                      (isDimmed ? " dim" : "")
                    }
                    key={position}
                    style={{
                      left: Number(room.mapa_x) * 100 + "%",
                      top: Number(room.mapa_y) * 100 + "%",
                    }}
                    title={tooltipText}
                    data-tooltip={tooltipText}
                    aria-label={"Elegir edificio " + tooltipText}
                    aria-pressed={isPressed}
                    onClick={() => {
                      if (buildings.length === 1)
                        chooseBuilding(buildings[0].id);
                      else {
                        chooseBuilding("");
                        setShared(position);
                      }
                      requestAnimationFrame(() => reveal(roomPanel.current));
                    }}
                  >
                    {buildings.map((b) => b.clave).join(" / ")}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="campus-rooms" ref={roomPanel} tabIndex={-1}>
            {shared &&
              pins.get(shared)?.buildings.map((b) => (
                <button
                  type="button"
                  className="button small"
                  key={b.id}
                  onClick={() => chooseBuilding(b.id)}
                >
                  {b.clave} · {b.nombre}
                </button>
              ))}
            {activeBuilding && (
              <>
                <h3>
                  {activeBuilding.clave} · {activeBuilding.nombre}
                </h3>
                <p className="muted campus-rooms-hint">
                  Selecciona el salón o área específica dentro de este edificio:
                </p>
                <div className="room-list">
                  {rooms.map((r) => (
                    <button
                      type="button"
                      className="button small"
                      key={r.id}
                      aria-pressed={String(r.id) === String(space)}
                      onClick={() => setSpace(String(r.id))}
                    >
                      {r.clave} · {r.nombre}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </details>
      )}
    </>
  );
}

function qrToken(input) {
  const raw = input.trim();
  if (/^[a-f0-9]{64}$/.test(raw)) return raw;
  let url;
  try {
    url = new URL(raw);
  } catch {
    /* Acepta token directo o URL completa. */
  }
  const token = url?.searchParams.get("qr");
  if (url?.origin !== location.origin || !/^[a-f0-9]{64}$/.test(token || ""))
    throw new Error("Etiqueta QR inválida. Usa una etiqueta de este sistema.");
  return token;
}

function decodeFrame(canvas, source, width, height, maxSize) {
  const scale = Math.min(1, maxSize / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(image.data, image.width, image.height)?.data;
}

export function QRScanner({ onToken }) {
  const [open, setOpen] = useState(false),
    [manual, setManual] = useState(""),
    [err, setErr] = useState(""),
    video = useRef(null);
  function lookup(raw) {
    try {
      onToken(qrToken(raw));
      setErr("");
    } catch (e) {
      setErr(e.message);
    }
  }
  async function readPhoto(file) {
    if (!file) return;
    setOpen(false);
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const data = decodeFrame(
        document.createElement("canvas"),
        img,
        img.naturalWidth,
        img.naturalHeight,
        2000,
      );
      if (!data)
        throw new Error(
          "No se encontró un QR legible. Prueba con otra fotografía.",
        );
      lookup(data);
    } catch (e) {
      setErr(
        e.name === "EncodingError"
          ? "No se pudo abrir la fotografía."
          : e.message,
      );
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  useEffect(() => {
    if (!open) return;
    let stream,
      timer,
      stopped = false;
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error(
            "Para abrir la cámara, entra mediante HTTPS. También puedes leer una fotografía.",
          );
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" } },
        });
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const player = video.current;
        player.srcObject = stream;
        await player.play();
        const canvas = document.createElement("canvas");
        function scan() {
          if (stopped) return;
          try {
            if (player.readyState >= 2 && player.videoWidth) {
              const raw = decodeFrame(
                canvas,
                player,
                player.videoWidth,
                player.videoHeight,
                1000,
              );
              if (raw) {
                setOpen(false);
                onToken(qrToken(raw));
                return;
              }
            }
            timer = setTimeout(scan, 300);
          } catch (e) {
            setOpen(false);
            setErr(e.message);
          }
        }
        scan();
      } catch (e) {
        if (stopped) return;
        setOpen(false);
        setErr(
          e.name === "NotAllowedError"
            ? "Permiso de cámara denegado. Permite el acceso o elige una fotografía."
            : e.name === "NotFoundError"
              ? "No se encontró cámara. Puedes cargar una fotografía."
              : e.message,
        );
      }
    }
    start();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open, onToken]);
  return (
    <div className="qr-scanner">
      <button
        type="button"
        className="button secondary"
        onClick={() => {
          setErr("");
          setOpen(!open);
        }}
      >
        <ScanLine size={17} />
        {open ? "Cerrar cámara" : "Escanear etiqueta QR"}
      </button>
      {open && (
        <div className="scan-frame">
          <video
            ref={video}
            playsInline
            muted
            aria-label="Cámara para lectura QR"
          />
          <span aria-hidden="true" />
        </div>
      )}
      <div className="qr-alt-methods">
        <label className="qr-photo-label">
          Leer QR desde una fotografía
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files[0];
              e.target.value = "";
              void readPhoto(file);
            }}
          />
        </label>
        <div className="row">
          <Input
            label="Enlace o código de la etiqueta QR"
            placeholder="Pega aquí la URL o el token de la etiqueta"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
          />
          <button
            type="button"
            className="button"
            onClick={() => {
              setOpen(false);
              lookup(manual);
            }}
          >
            Consultar
          </button>
        </div>
      </div>
      <ErrorBox message={err} />
    </div>
  );
}

export function PhotoInput({ photos, setPhotos, onReading }) {
  const [err, setErr] = useState(""),
    [reading, setReading] = useState(false),
    lock = useRef(false);
  async function add(e) {
    const files = [...e.target.files];
    e.target.value = "";
    if (!files.length || lock.current) return;
    lock.current = true;
    setReading(true);
    onReading?.(true);
    try {
      if (photos.length + files.length > 5)
        throw new Error(
          "El límite es de cinco fotografías. Quita una para añadir otra.",
        );
      const added = await photosToJSON(files);
      setPhotos([...photos, ...added]);
      setErr("");
    } catch (error) {
      setErr(error.message);
    } finally {
      lock.current = false;
      setReading(false);
      onReading?.(false);
    }
  }
  return (
    <div className="photo-picker unified-photo-box">
      <div className="photo-box-head">
        <span>Evidencia fotográfica ({photos.length}/5)</span>
        <small>JPEG o PNG · máx. 5 MB c/u</small>
      </div>
      <div className="photo-box-controls">
        <Field
          label="Fotografías opcionales"
          hint="Selecciona desde tu dispositivo o usa la cámara en móvil."
        >
          {(rid) => (
            <input
              id={rid}
              type="file"
              accept="image/jpeg,image/png"
              multiple
              onChange={add}
              disabled={reading}
            />
          )}
        </Field>
        <label className="camera-file button small">
          <Camera size={16} aria-hidden="true" /> Tomar fotografía
          <input
            className="sr-only-file"
            aria-label="Tomar fotografía"
            type="file"
            capture="environment"
            accept="image/jpeg,image/png"
            onChange={add}
            disabled={reading}
          />
        </label>
      </div>
      {reading && <p role="status">Preparando fotografías…</p>}
      {photos.length > 0 && (
        <ul className="photo-previews">
          {photos.map((photo, index) => (
            <li key={index}>
              <img
                src={"data:" + photo.type + ";base64," + photo.data}
                alt={"Vista previa de " + photo.name}
              />
              <span>{photo.name}</span>
              <button
                type="button"
                className="button small"
                disabled={reading}
                aria-label={"Quitar " + photo.name}
                onClick={() => {
                  setPhotos(photos.filter((_, i) => i !== index));
                  setErr("");
                }}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
      <ErrorBox message={err} />
    </div>
  );
}
