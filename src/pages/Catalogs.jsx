import { useRef, useState } from "react";
import { Plus, X, MapPin, ZoomIn, ZoomOut, Check } from "lucide-react";
import { post, patch } from "../api";
import { labelArtwork } from "../labels";
import { reveal } from "../navigation.js";
import map from "../assets/mapa-itt.jpg";
import { QrBatch, QrLabels } from "../components/QrBatch.jsx";
import { useLoad } from "../hooks/useLoad.js";
import {
  Input,
  Select,
  Textarea,
  ErrorBox,
  Empty,
  PageHead,
  Loading,
} from "../components/ui.jsx";

function SpaceFormFields({ edit, buildings, spaces }) {
  const initialBuilding = edit?.edificio_id ? String(edit.edificio_id) : "";
  const [buildingId, setBuildingId] = useState(initialBuilding);
  const [coordX, setCoordX] = useState(
    edit?.mapa_x != null ? String(edit.mapa_x) : "",
  );
  const [coordY, setCoordY] = useState(
    edit?.mapa_y != null ? String(edit.mapa_y) : "",
  );
  const [syncSiblings, setSyncSiblings] = useState(Boolean(edit));
  const [zoom, setZoom] = useState(1);
  const planRef = useRef(null);

  const buildingSpaces = spaces.filter(
    (s) => String(s.edificio_id) === String(buildingId),
  );
  const siblingWithCoords = buildingSpaces.find(
    (s) => s.id !== edit?.id && s.mapa_x != null && s.mapa_y != null,
  );

  // Pines actuales de otros edificios como referencia visual
  const referencePins = [];
  const seenBuildings = new Set();
  for (const s of spaces) {
    if (
      s.mapa_x == null ||
      s.mapa_y == null ||
      seenBuildings.has(s.edificio_id) ||
      String(s.edificio_id) === String(buildingId)
    )
      continue;
    const b = buildings.find((item) => item.id === s.edificio_id);
    if (!b) continue;
    seenBuildings.add(s.edificio_id);
    referencePins.push({ id: b.id, clave: b.clave, nombre: b.nombre, x: Number(s.mapa_x), y: Number(s.mapa_y) });
  }

  function handleBuildingChange(nextId) {
    setBuildingId(nextId);
    if (!edit && coordX === "" && coordY === "") {
      const ref = spaces.find(
        (s) => String(s.edificio_id) === String(nextId) && s.mapa_x != null && s.mapa_y != null,
      );
      if (ref) {
        setCoordX(Number(ref.mapa_x).toFixed(4));
        setCoordY(Number(ref.mapa_y).toFixed(4));
      }
    }
  }

  function pickOnMap(event) {
    const rect = planRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    setCoordX(x.toFixed(4));
    setCoordY(y.toFixed(4));
  }

  const hasPin =
    coordX !== "" &&
    coordY !== "" &&
    Number.isFinite(Number(coordX)) &&
    Number.isFinite(Number(coordY));

  return (
    <>
      <Select
        label="Edificio"
        name="edificio_id"
        value={buildingId}
        onChange={(e) => handleBuildingChange(e.target.value)}
        required
      >
        <option value="">Selecciona</option>
        {buildings.map((b) => (
          <option key={b.id} value={b.id}>
            {b.clave} · {b.nombre}
          </option>
        ))}
      </Select>

      <Input
        label="Coordenada horizontal"
        name="mapa_x"
        type="number"
        min={0}
        max={1}
        step="0.0001"
        value={coordX}
        onChange={(e) => setCoordX(e.target.value)}
        hint="De 0 a 1 (haz clic en el mapa de abajo para fijarla sin adivinar)."
      />
      <Input
        label="Coordenada vertical"
        name="mapa_y"
        type="number"
        min={0}
        max={1}
        step="0.0001"
        value={coordY}
        onChange={(e) => setCoordY(e.target.value)}
        hint="De 0 a 1 sobre el alto total del plano."
      />

      <div className="visual-pin-editor">
        <div className="pin-editor-head">
          <div>
            <strong>
              <MapPin size={16} aria-hidden="true" /> Ubicar pin directamente en el mapa
            </strong>
            <p className="muted">
              Haz clic sobre el edificio correspondiente en la imagen para colocar o ajustar el pin.
            </p>
          </div>
          <div className="row">
            {siblingWithCoords && (
              <button
                type="button"
                className="button small"
                onClick={() => {
                  setCoordX(Number(siblingWithCoords.mapa_x).toFixed(4));
                  setCoordY(Number(siblingWithCoords.mapa_y).toFixed(4));
                }}
              >
                Usar pin actual del edificio
              </button>
            )}
            {hasPin && (
              <button
                type="button"
                className="button small"
                onClick={() => {
                  setCoordX("");
                  setCoordY("");
                }}
              >
                Quitar pin
              </button>
            )}
            <button
              type="button"
              className="button small"
              onClick={() => setZoom((z) => (z === 1 ? 1.8 : 1))}
            >
              {zoom === 1 ? (
                <>
                  <ZoomIn size={14} aria-hidden="true" /> Acercar 180%
                </>
              ) : (
                <>
                  <ZoomOut size={14} aria-hidden="true" /> Vista 100%
                </>
              )}
            </button>
          </div>
        </div>

        <div className="campus-plan-viewport">
          <div
            ref={planRef}
            className="campus-plan admin-clickable-map"
            style={
              zoom > 1 ? { width: "180%", maxWidth: "none" } : undefined
            }
            onClick={pickOnMap}
            role="presentation"
          >
            <img
              src={map}
              alt="Haz clic sobre el plano del ITT para fijar coordenadas"
              draggable={false}
            />
            {referencePins.map((pin) => (
              <span
                key={pin.id}
                className="campus-pin ref-pin"
                style={{ left: pin.x * 100 + "%", top: pin.y * 100 + "%" }}
                title={`${pin.clave} · ${pin.nombre}`}
                aria-hidden="true"
              >
                {pin.clave}
              </span>
            ))}
            {hasPin && (
              <span
                className="campus-pin active-edit-pin"
                style={{
                  left: Number(coordX) * 100 + "%",
                  top: Number(coordY) * 100 + "%",
                }}
                aria-hidden="true"
              >
                📍 {buildings.find((b) => String(b.id) === String(buildingId))?.clave || "Pin"}
              </span>
            )}
          </div>
        </div>

        {hasPin && buildingSpaces.length > 1 && (
          <label className="checkbox-inline">
            <input
              type="checkbox"
              name="_aplicar_edificio"
              value="1"
              checked={syncSiblings}
              onChange={(e) => setSyncSiblings(e.target.checked)}
            />
            <span>
              Aplicar esta misma coordenada ({Number(coordX).toFixed(3)},{" "}
              {Number(coordY).toFixed(3)}) a los {buildingSpaces.length} espacios de este edificio
            </span>
          </label>
        )}
      </div>
    </>
  );
}

export function Catalogs() {
  const { data: c, error, reload } = useLoad("/catalogos?todos=1"),
    [tab, setTab] = useState("edificio"),
    [edit, setEdit] = useState(null),
    [creating, setCreating] = useState(false),
    [err, setErr] = useState(""),
    [success, setSuccess] = useState(""),
    [search, setSearch] = useState(""),
    [buildingFilter, setBuildingFilter] = useState(""),
    [labelsRevision, setLabelsRevision] = useState(0),
    [qr, setQr] = useState(null),
    [busy, setBusy] = useState(false),
    editorRef = useRef(null);

  async function save(e) {
    e.preventDefault();
    setErr("");
    setSuccess("");
    setBusy(true);
    const raw = Object.fromEntries(new FormData(e.currentTarget));
    const syncBuilding = raw._aplicar_edificio === "1";
    delete raw._aplicar_edificio;

    try {
      edit
        ? await patch("/catalogos/" + tab + "/" + edit.id, raw)
        : await post("/catalogos/" + tab, raw);

      if (
        tab === "espacio" &&
        syncBuilding &&
        raw.edificio_id &&
        raw.mapa_x !== "" &&
        raw.mapa_y !== ""
      ) {
        const siblings = (c?.espacio || []).filter(
          (s) =>
            String(s.edificio_id) === String(raw.edificio_id) &&
            s.id !== edit?.id &&
            (Number(s.mapa_x) !== Number(raw.mapa_x) ||
              Number(s.mapa_y) !== Number(raw.mapa_y)),
        );
        for (const sibling of siblings) {
          await patch("/catalogos/espacio/" + sibling.id, {
            edificio_id: sibling.edificio_id,
            clave: sibling.clave,
            nombre: sibling.nombre,
            activo: Number(sibling.activo),
            mapa_x: raw.mapa_x,
            mapa_y: raw.mapa_y,
            motivo: raw.motivo,
          });
        }
      }

      setCreating(false);
      setEdit(null);
      setQr(null);
      setSuccess(
        edit
          ? "Registro actualizado correctamente."
          : "Registro agregado al catálogo.",
      );
      setLabelsRevision((v) => v + 1);
      reload();
    } catch (er) {
      setErr(er.message);
    } finally {
      setBusy(false);
    }
  }

  async function showLabel(path, body = {}) {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      const label = await labelArtwork(await post(path, body));
      setQr(label);
      if (body.renovar || path.startsWith("/edificios/")) {
        setLabelsRevision((v) => v + 1);
        reload();
      }
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (!c) return <Loading error={error} />;

  const q = search.trim().toLowerCase();
  const filteredRows = c[tab].filter((r) => {
    if (
      tab === "espacio" &&
      buildingFilter &&
      String(r.edificio_id) !== String(buildingFilter)
    )
      return false;
    if (!q) return true;
    const bKey =
      tab === "espacio"
        ? c.edificio.find((b) => b.id === r.edificio_id)?.clave || ""
        : "";
    return `${r.clave} ${r.nombre} ${bKey}`.toLowerCase().includes(q);
  });

  function startEdit(record) {
    setEdit(record);
    setCreating(false);
    setSuccess("");
    requestAnimationFrame(() => reveal(editorRef.current));
  }

  return (
    <>
      <PageHead
        eyebrow="INFRAESTRUCTURA Y LOCALIZACIÓN"
        title="Catálogos del campus"
        description="Administra edificios, espacios, pines interactivos del mapa, periodos y etiquetas QR."
      >
        <button
          className="button primary"
          onClick={() => {
            setCreating(true);
            setEdit(null);
            setSuccess("");
            requestAnimationFrame(() => reveal(editorRef.current));
          }}
        >
          <Plus size={17} /> Agregar registro
        </button>
      </PageHead>

      <div className="tabs" role="tablist" aria-label="Catálogos">
        {Object.entries(catalogLabels).map(([k, v]) => (
          <button
            role="tab"
            aria-selected={tab === k}
            className={tab === k ? "active" : ""}
            key={k}
            onClick={() => {
              setTab(k);
              setEdit(null);
              setCreating(false);
              setQr(null);
              setSearch("");
              setBuildingFilter("");
            }}
          >
            {v}
          </button>
        ))}
      </div>

      <ErrorBox message={err} />
      {success && (
        <p className="notice success" role="status">
          <Check size={18} aria-hidden="true" />
          <span>{success}</span>
        </p>
      )}

      {tab === "espacio" && (
        <QrBatch
          key={labelsRevision}
          spaces={c.espacio}
          buildings={c.edificio}
        />
      )}

      {(creating || edit) && (
        <section
          ref={editorRef}
          tabIndex={-1}
          className="panel form-panel case-section"
        >
          <div className="section-head" style={{ padding: "0 0 14px", marginBottom: "16px" }}>
            <h2>
              {edit ? `Editar ${edit.clave}` : "Agregar nuevo registro"}
            </h2>
            <button
              className="icon-button"
              aria-label="Cerrar"
              onClick={() => {
                setCreating(false);
                setEdit(null);
              }}
            >
              <X size={18} />
            </button>
          </div>
          <form key={tab + "-" + (edit?.id || "new")} onSubmit={save}>
            <div className="form-grid">
              <Input
                label="Clave"
                name="clave"
                required
                maxLength={20}
                defaultValue={edit?.clave || ""}
              />
              <Input
                label="Nombre"
                name="nombre"
                required
                minLength={2}
                maxLength={100}
                defaultValue={edit?.nombre || ""}
              />
              {tab === "espacio" && (
                <SpaceFormFields
                  edit={edit}
                  buildings={c.edificio}
                  spaces={c.espacio}
                />
              )}
              {tab === "periodo_escolar" && (
                <>
                  <Input
                    label="Inicio del periodo"
                    name="fecha_inicio"
                    type="date"
                    defaultValue={edit?.fecha_inicio || ""}
                    required
                  />
                  <Input
                    label="Fin del periodo"
                    name="fecha_fin"
                    type="date"
                    defaultValue={edit?.fecha_fin || ""}
                    required
                  />
                </>
              )}
              <Select
                label="Disponibilidad"
                name="activo"
                defaultValue={edit ? Number(edit.activo) : 1}
              >
                <option value={1}>Activo</option>
                <option value={0}>Inactivo</option>
              </Select>
            </div>
            <Textarea
              label="Motivo del alta o cambio"
              name="motivo"
              placeholder="Ej. Ajuste de coordenadas sobre el plano oficial o alta de salón"
              required
              minLength={3}
              maxLength={1000}
            />
            <div className="form-actions">
              <p className="muted">
                Desactivar conserva las referencias históricas sin borrar folios.
              </p>
              <button className="button primary" disabled={busy}>
                Guardar registro
              </button>
            </div>
          </form>
        </section>
      )}

      {qr && (
        <section className="panel qr-label form-panel">
          <div>
            <h2>Etiqueta del espacio</h2>
            <QrLabels labels={[qr]} />
            <button className="text-button" onClick={() => setQr(null)}>
              Cerrar etiqueta
            </button>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="catalog-filter-bar">
          <Input
            label="Filtrar catálogo"
            placeholder="Buscar por clave o nombre…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {tab === "espacio" && (
            <Select
              label="Filtrar por edificio"
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
            >
              <option value="">Todos los edificios ({c.edificio.length})</option>
              {c.edificio.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.clave} · {b.nombre}
                </option>
              ))}
            </Select>
          )}
          <span className="muted catalog-count">
            Mostrando {filteredRows.length} de {c[tab].length} registros
          </span>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Clave</th>
                <th>Nombre</th>
                {tab === "espacio" && <th>Edificio</th>}
                {tab === "espacio" && <th>Pin en mapa</th>}
                {tab === "periodo_escolar" && <th>Vigencia</th>}
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.clave}</strong>
                  </td>
                  <td>{r.nombre}</td>
                  {tab === "espacio" && (
                    <td>
                      {c.edificio.find((b) => b.id === r.edificio_id)?.clave}
                    </td>
                  )}
                  {tab === "espacio" && (
                    <td>
                      {r.mapa_x != null && r.mapa_y != null ? (
                        <span className="pin-status ok">
                          <MapPin size={13} aria-hidden="true" />{" "}
                          {Number(r.mapa_x).toFixed(2)}, {Number(r.mapa_y).toFixed(2)}
                        </span>
                      ) : (
                        <span className="muted">Sin ubicar</span>
                      )}
                    </td>
                  )}
                  {tab === "periodo_escolar" && (
                    <td>
                      {r.fecha_inicio} → {r.fecha_fin}
                    </td>
                  )}
                  <td>{r.activo ? "Activo" : "Inactivo"}</td>
                  <td>
                    <div className="row">
                      <button
                        className="button small"
                        onClick={() => startEdit(r)}
                      >
                        {tab === "espacio" ? "Editar / Pin" : "Editar"}
                      </button>
                      {tab === "edificio" && r.activo && (
                        <button
                          className="text-button"
                          disabled={busy}
                          onClick={() => {
                            if (
                              window.confirm(
                                "Preparar la etiqueta del edificio para reportar en su área general. Si falta, se registrará ese espacio.",
                              )
                            )
                              showLabel("/edificios/" + r.id + "/qr");
                          }}
                        >
                          Etiqueta del edificio
                        </button>
                      )}
                      {tab === "espacio" && r.activo && (
                        <>
                          <button
                            className="text-button"
                            disabled={busy}
                            onClick={() =>
                              showLabel("/espacios/" + r.id + "/qr")
                            }
                          >
                            Etiqueta QR
                          </button>
                          <button
                            className="text-button"
                            disabled={busy}
                            onClick={() => {
                              const motivo = window.prompt(
                                "Renovar invalida la etiqueta anterior. Escribe el motivo.",
                              );
                              if (motivo?.trim())
                                showLabel("/espacios/" + r.id + "/qr", {
                                  renovar: true,
                                  motivo,
                                });
                            }}
                          >
                            Renovar
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filteredRows.length && <Empty />}
      </section>
    </>
  );
}

const catalogLabels = {
  edificio: "Edificios",
  espacio: "Espacios",
  tipo_falla: "Tipos de falla",
  periodo_escolar: "Periodos escolares",
};
