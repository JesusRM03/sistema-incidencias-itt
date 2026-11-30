import { FaultIcon } from "../components/FaultIcon.jsx";
import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  Plus,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { STATES } from "../constants.js";
import { useLoad } from "../hooks/useLoad.js";
import {
  Input,
  Select,
  PageHead,
  Loading,
  IncidentTable,
} from "../components/ui.jsx";

export function FilterBar({
  filters,
  setFilters,
  catalogs,
  technicians,
  search = true,
}) {
  const update = (k, v) => setFilters({ ...filters, [k]: v, pagina: 1 });
  return (
    <div className="filter-bar">
      {search && (
        <Input
          label="Buscar"
          value={filters.q || ""}
          placeholder="Folio o palabra clave"
          onChange={(e) => update("q", e.target.value)}
        />
      )}
      <Select
        label="Estado"
        value={filters.estado || ""}
        onChange={(e) => update("estado", e.target.value)}
      >
        <option value="">Todos los estados</option>
        {STATES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </Select>
      <Select
        label={
          <span className="fault-label">
            <FaultIcon
              name={
                catalogs?.tipo_falla?.find(
                  (t) => String(t.id) === String(filters.tipo_falla_id),
                )?.nombre
              }
            />
            Tipo de falla
          </span>
        }
        value={filters.tipo_falla_id || ""}
        onChange={(e) => update("tipo_falla_id", e.target.value)}
      >
        <option value="">Todos los tipos</option>
        {catalogs?.tipo_falla.map((t) => (
          <option key={t.id} value={t.id}>
            {t.nombre}
          </option>
        ))}
      </Select>
      <Select
        label="Edificio"
        value={filters.edificio_id || ""}
        onChange={(e) => update("edificio_id", e.target.value)}
      >
        <option value="">Todo el campus</option>
        {catalogs?.edificio.map((t) => (
          <option key={t.id} value={t.id}>
            {t.clave} · {t.nombre}
          </option>
        ))}
      </Select>
      <Select
        label="Periodo"
        value={filters.periodo_id || ""}
        onChange={(e) => update("periodo_id", e.target.value)}
      >
        <option value="">Todos los periodos</option>
        {catalogs?.periodo_escolar.map((t) => (
          <option key={t.id} value={t.id}>
            {t.nombre}
          </option>
        ))}
      </Select>
      <Input
        label="Desde"
        type="date"
        value={filters.desde || ""}
        onChange={(e) => update("desde", e.target.value)}
      />
      <Input
        label="Hasta"
        type="date"
        value={filters.hasta || ""}
        onChange={(e) => update("hasta", e.target.value)}
      />
      {technicians && (
        <Select
          label="Técnico"
          value={filters.tecnico_id || ""}
          onChange={(e) => update("tecnico_id", e.target.value)}
        >
          <option value="">Todos los técnicos</option>
          {technicians.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </Select>
      )}
      <button
        type="button"
        className="text-button"
        onClick={() => setFilters({})}
      >
        Limpiar filtros
      </button>
    </div>
  );
}

export function Incidents({ user }) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const filters = Object.fromEntries(params);
  const { data, error } = useLoad("/incidencias?" + params);
  const { data: c } = useLoad("/catalogos");
  const storageKey = "itt:lista:" + user.id + ":" + location.key;
  const restored = useRef("");
  const [showFilters, setShowFilters] = useState(() => {
    try {
      const value = sessionStorage.getItem(storageKey + ":filters");
      if (value !== null) return value === "open";
    } catch {
      /* El almacenamiento temporal es opcional. */
    }
    return false;
  });

  const activeCount = [...params.keys()].filter(
    (key) => key !== "pagina" && key !== "orden",
  ).length;

  function setFilters(values) {
    setParams(
      Object.entries(values).filter(
        ([, value]) => value !== "" && value != null,
      ),
      { replace: true },
    );
  }

  function rememberPosition(event) {
    if (
      !event.target.closest("a") ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    try {
      sessionStorage.setItem(storageKey, String(window.scrollY));
      sessionStorage.setItem(
        storageKey + ":filters",
        showFilters ? "open" : "closed",
      );
    } catch {
      /* Funciona sin sessionStorage. */
    }
  }

  useLayoutEffect(() => {
    if (!data || restored.current === storageKey) return;
    restored.current = storageKey;
    try {
      const y = sessionStorage.getItem(storageKey);
      if (y !== null) {
        window.scrollTo({ top: Number(y), behavior: "instant" });
        sessionStorage.removeItem(storageKey);
        sessionStorage.removeItem(storageKey + ":filters");
      }
    } catch {
      /* La lista sigue funcionando sin almacenamiento. */
    }
  }, [storageKey, data]);

  const quickStates =
    user.rol_id === 2
      ? ["", "En proceso", "En revisión", "Resuelto", "Cerrado"]
      : ["", ...STATES];

  return (
    <>
      <PageHead
        eyebrow="REGISTRO Y SEGUIMIENTO"
        title={
          user.rol_id === 2
            ? "Mi bandeja de atención"
            : user.rol_id === 3
              ? "Incidencias del campus"
              : "Mis incidencias"
        }
        description={
          user.rol_id === 2
            ? "Prioriza las fallas asignadas a tu cuenta, registra diagnósticos y entrega soluciones."
            : user.rol_id === 3
              ? "Filtra por estado, asigna responsables y valida las soluciones entregadas."
              : "Consulta el avance de tus reportes y confirma cuando una falla quede resuelta."
        }
      >
        <Link className="button primary" to="/nueva-incidencia">
          <Plus size={18} /> Nueva incidencia
        </Link>
      </PageHead>

      <section className="panel">
        <div className="list-toolbar">
          <div
            className="state-pills"
            role="group"
            aria-label="Filtrar rápido por estado"
          >
            {quickStates.map((st) => {
              const selected = (filters.estado || "") === st;
              const stCount = st
                ? data?.porEstado.find((r) => r.nombre === st)?.total
                : !filters.estado
                  ? data?.total
                  : null;
              return (
                <button
                  type="button"
                  key={st || "all"}
                  className={"state-pill" + (selected ? " active" : "")}
                  aria-pressed={selected}
                  onClick={() =>
                    setFilters({ ...filters, estado: st, pagina: 1 })
                  }
                >
                  {st || "Todos"}
                  {stCount != null && <span aria-hidden="true">{stCount}</span>}
                </button>
              );
            })}
          </div>
          <div className="toolbar-controls">
            <div className="incident-sort">
              <Select
                label="Ordenar incidencias"
                value={filters.orden || "reciente"}
                onChange={(event) =>
                  setFilters({
                    ...filters,
                    orden: event.target.value,
                    pagina: 1,
                  })
                }
              >
                <option value="reciente">Más reciente</option>
                <option value="prioridad">Prioridad más alta</option>
                <option value="antigua">Más antigua</option>
              </Select>
            </div>
            <button
              type="button"
              className="button filter-toggle"
              aria-expanded={showFilters}
              aria-controls="incident-filters"
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal size={17} />
              {showFilters ? "Ocultar filtros" : "Buscar y filtrar"}
              {activeCount ? " (" + activeCount + ")" : ""}
            </button>
          </div>
        </div>

        <div id="incident-filters" hidden={!showFilters}>
          <FilterBar
            filters={filters}
            setFilters={(values) =>
              setFilters({ orden: filters.orden, ...values })
            }
            catalogs={c}
          />
        </div>

        {activeCount > 0 && (
          <div className="active-filters" aria-label="Filtros aplicados">
            {filters.q && (
              <span className="filter-chip">
                Búsqueda: “{filters.q}”
                <button
                  type="button"
                  aria-label="Quitar búsqueda"
                  onClick={() => setFilters({ ...filters, q: "", pagina: 1 })}
                >
                  <X size={13} />
                </button>
              </span>
            )}
            {filters.estado && (
              <span className="filter-chip">
                Estado: {filters.estado}
                <button
                  type="button"
                  aria-label="Quitar filtro de estado"
                  onClick={() =>
                    setFilters({ ...filters, estado: "", pagina: 1 })
                  }
                >
                  <X size={13} />
                </button>
              </span>
            )}
            {filters.edificio_id && (
              <span className="filter-chip">
                Edificio:{" "}
                {c?.edificio.find(
                  (b) => String(b.id) === String(filters.edificio_id),
                )?.clave || filters.edificio_id}
                <button
                  type="button"
                  aria-label="Quitar filtro de edificio"
                  onClick={() =>
                    setFilters({ ...filters, edificio_id: "", pagina: 1 })
                  }
                >
                  <X size={13} />
                </button>
              </span>
            )}
            {filters.tecnico_id && (
              <span className="filter-chip">
                {String(user.id) === filters.tecnico_id
                  ? "Mis asignaciones"
                  : "Técnico filtrado"}
                <button
                  type="button"
                  aria-label="Quitar filtro de técnico"
                  onClick={() =>
                    setFilters({ ...filters, tecnico_id: "", pagina: 1 })
                  }
                >
                  <X size={13} />
                </button>
              </span>
            )}
            <button
              type="button"
              className="text-button"
              onClick={() => setFilters({ orden: filters.orden })}
            >
              Limpiar todos
            </button>
          </div>
        )}

        <div className="section-head compact">
          <span className="muted">
            {data?.total || 0}{" "}
            {data?.total === 1
              ? "incidencia encontrada"
              : "incidencias encontradas"}
          </span>
          <span className="mini-label">
            {user.rol_id === 3
              ? "ÁMBITO INSTITUCIONAL"
              : user.rol_id === 2
                ? "MIS ASIGNACIONES Y REPORTES"
                : "SOLO MIS REPORTES"}
          </span>
        </div>

        {data ? (
          <>
            <IncidentTable
              rows={data.items}
              user={user}
              list={location.pathname + location.search}
              rememberPosition={rememberPosition}
              emptyTitle={
                activeCount
                  ? "Sin coincidencias para estos filtros"
                  : "No hay incidencias registradas"
              }
              emptyDescription={
                activeCount
                  ? "Prueba limpiando los filtros o seleccionando otro estado."
                  : user.rol_id === 2
                    ? "Cuando administración te asigne un reporte aparecerá aquí."
                    : "Usa el botón Nueva incidencia para registrar una falla en el campus."
              }
              emptyAction={
                activeCount ? (
                  <button
                    type="button"
                    className="button"
                    onClick={() => setFilters({ orden: filters.orden })}
                  >
                    Limpiar filtros
                  </button>
                ) : null
              }
            />
            <div className="pagination">
              <span>
                Página {data.pagina} de {data.paginas}
              </span>
              <div className="row">
                <button
                  className="button small"
                  disabled={data.pagina <= 1}
                  onClick={() =>
                    setFilters({ ...filters, pagina: data.pagina - 1 })
                  }
                >
                  <ArrowLeft size={15} /> Anterior
                </button>
                <button
                  className="button small"
                  disabled={data.pagina >= data.paginas}
                  onClick={() =>
                    setFilters({ ...filters, pagina: data.pagina + 1 })
                  }
                >
                  Siguiente <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <Loading error={error} />
        )}
      </section>
    </>
  );
}
