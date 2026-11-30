import { SolutionReview } from "../components/SolutionReview.jsx";
import { eventTitle } from "../eventTitles.js";
import { EvidenceGallery } from "../components/EvidenceGallery.jsx";
import { reveal } from "../navigation.js";
import { LIFECYCLE_STEPS, STATES, getTurnInfo } from "../constants.js";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  RefreshCw,
  Clock,
  CheckCircle2,
  Copy,
  ClipboardList,
  UserRoundCheck,
  Wrench,
  FileCheck,
  MessageSquare,
  AlertTriangle,
  Ban,
  ThumbsUp,
  RotateCcw,
} from "lucide-react";
import { post, date } from "../api";
import { useLoad } from "../hooks/useLoad.js";
import {
  Input,
  Select,
  Textarea,
  ErrorBox,
  Badge,
  PageHead,
  Loading,
} from "../components/ui.jsx";
import { PhotoInput } from "../components/Location.jsx";

function EventIcon({ type }) {
  const Icon =
    {
      Asignación: UserRoundCheck,
      Diagnóstico: Wrench,
      Avance: Wrench,
      Solución: Wrench,
      aprobar: FileCheck,
      cerrar: CheckCircle2,
      Comentario: MessageSquare,
    }[type] || ClipboardList;
  return <Icon size={14} aria-hidden="true" />;
}

const feedback = {
  priorizar: "Clasificación y prioridad actualizadas.",
  aprobar: "Solución aprobada. Ya puede confirmarse el cierre.",
  devolver: "Incidencia devuelta a atención.",
  cerrar: "Incidencia cerrada.",
  inconformidad: "Inconformidad registrada. El caso vuelve a atención.",
  cancelar: "Incidencia cancelada. Se conservó el historial.",
  duplicado: "Duplicado vinculado al folio principal.",
};

function LifecycleStepper({ state }) {
  if (state === "Cancelado") {
    return (
      <div className="lifecycle-cancelled" aria-label="Estado del ciclo de vida">
        <Ban size={18} aria-hidden="true" />
        <div>
          <strong>Folio cancelado</strong>
          <span>
            El seguimiento se detuvo de forma motivada. Consulta el historial abajo para ver el detalle.
          </span>
        </div>
      </div>
    );
  }

  const currentIdx = STATES.indexOf(state);
  return (
    <ol className="lifecycle-stepper" aria-label="Progreso de la incidencia">
      {LIFECYCLE_STEPS.map((step, idx) => {
        const done = idx < currentIdx || state === "Cerrado";
        const current = step.state === state && state !== "Cerrado";
        return (
          <li
            key={step.state}
            className={
              "step-node" +
              (done ? " done" : "") +
              (current ? " current" : "")
            }
            aria-current={current ? "step" : undefined}
          >
            <span className="step-dot" aria-hidden="true">
              {done ? <Check size={13} /> : idx + 1}
            </span>
            <div>
              <strong>{step.state}</strong>
              <small>{step.actor}</small>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Detail({ user }) {
  const { id } = useParams(),
    { data: i, error, reload } = useLoad("/incidencias/" + id),
    { data: c } = useLoad("/catalogos"),
    { data: tech } = useLoad(user.rol_id === 3 ? "/tecnicos" : "/catalogos"),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false),
    [photos, setPhotos] = useState([]),
    [success, setSuccess] = useState("");
  const location = useLocation();
  const [reading, setReading] = useState(false);
  const admin = user.rol_id === 3;
  const sending = useRef(false);
  const [progress, setProgress] = useState(null);
  const [visibility, setVisibility] = useState("Pública");
  const [interventionType, setInterventionType] = useState("Diagnóstico");
  const [adminTool, setAdminTool] = useState("");
  const navigate = useNavigate();
  const openedId = i?.id;

  useEffect(() => {
    if (!openedId || !/^#evento-\d+$/.test(location.hash)) return;
    const target = document.getElementById(location.hash.slice(1));
    reveal(target || document.getElementById("historial"));
  }, [openedId, location.hash]);

  async function copyFolio() {
    try {
      await navigator.clipboard.writeText(i.folio);
      setSuccess("Folio copiado: " + i.folio);
    } catch {
      setErr("Selecciona y copia el folio " + i.folio + " manualmente.");
    }
  }

  async function send(e, path) {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setProgress(null);
    setErr("");
    setSuccess("");
    setBusy(true);
    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form));
    try {
      await post(
        "/incidencias/" + id + "/" + path,
        {
          ...d,
          version: i.version,
          ...(path === "intervenciones"
            ? { fotos: photos.map(({ data }) => ({ data })) }
            : {}),
        },
        {
          onProgress:
            path === "intervenciones" && photos.length
              ? setProgress
              : undefined,
        },
      );
      if (path === "intervenciones") {
        form.reset();
        setVisibility("Pública");
        setInterventionType("Avance");
        setPhotos([]);
      }
      if (path === "asignaciones") {
        const name = tech?.find((t) => String(t.id) === d.tecnico_id)?.nombre;
        setSuccess(
          name
            ? "Incidencia asignada a " + name + "."
            : "Asignación guardada.",
        );
        setAdminTool("");
      } else if (path === "intervenciones") {
        setSuccess(
          d.tipo === "Solución"
            ? "Solución enviada a revisión."
            : d.tipo + " registrado en el historial.",
        );
        setAdminTool("");
      } else {
        setSuccess(feedback[d.accion] || "Cambio guardado.");
        if (d.accion !== "priorizar") setAdminTool("");
      }
      window.dispatchEvent(new Event("itt-notifications-updated"));
      reload();
    } catch (er) {
      setErr(er.message);
      if (er.status === 409) reload();
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  if (!i) return <Loading error={error} />;

  const owner = i.reportante_id === user.id,
    assigned = i.tecnico_id === user.id;
  const canClassify = admin && !["Cerrado", "Cancelado"].includes(i.estado);
  const canAssign = admin && ["Pendiente", "En proceso"].includes(i.estado);
  const canIntervene = (admin || assigned) && i.estado === "En proceso";
  const canReview = admin && i.estado === "En revisión";
  const canClose = (owner || admin) && i.estado === "Resuelto";
  const turn = getTurnInfo(i, user);
  const hasDiagnosis = i.intervenciones.some((v) => v.tipo === "Diagnóstico");
  const lastSolution = i.intervenciones.findLast((v) => v.tipo === "Solución");
  const selfInvolved = i.intervenciones.some((v) => v.autor_id === user.id);

  // En Admin evitamos apilar formularios: mostramos de frente solo lo propio del estado actual,
  // y el resto se abre bajo demanda con pestañas contextuales limpias.
  const showAssignDefault = admin && i.estado === "Pendiente";
  const showClassifyDefault =
    admin && i.estado === "Pendiente" && !i.prioridad;
  const isClassifyVisible =
    canClassify && (showClassifyDefault || adminTool === "prioridad");
  const isAssignVisible =
    canAssign && (showAssignDefault || adminTool === "asignar");
  const isInterveneVisible =
    canIntervene && (!admin || adminTool === "intervenir");

  function openSection(target) {
    if (admin && ["prioridad", "asignar", "intervenir"].includes(target)) {
      setAdminTool(target);
    }
    const existing = document.getElementById(target);
    if (existing) {
      reveal(existing);
    } else {
      requestAnimationFrame(() => reveal(document.getElementById(target)));
    }
  }

  const sections = [
    [canAssign, "asignar", i.tecnico ? "Reasignar" : "Asignar"],
    [canClassify, "prioridad", "Clasificar"],
    [canIntervene, "intervenir", "Registrar avance"],
    [canReview, "revisar", "Revisar solución"],
    [canClose, "cierre", "Verificar cierre"],
    [true, "historial", "Historial"],
  ];

  const secondaryAdminTabs = admin
    ? [
        canAssign &&
          !showAssignDefault && [
            "asignar",
            i.tecnico ? "Reasignar técnico" : "Asignar técnico",
          ],
        canIntervene && ["intervenir", "Intervenir como admin"],
        canClassify &&
          !showClassifyDefault && ["prioridad", "Ajustar clasificación"],
      ].filter(Boolean)
    : [];

  return (
    <>
      <Link
        className="back-link"
        to={location.state?.list || "/mis-incidencias"}
        onClick={(event) => {
          if (
            location.state?.list &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey &&
            !event.altKey
          ) {
            event.preventDefault();
            navigate(-1);
          }
        }}
      >
        <ArrowLeft size={16} /> Todas las incidencias
      </Link>

      <PageHead
        eyebrow={i.folio}
        title={i.tipo}
        description={`${i.edificio} · ${i.espacio_clave} (${i.espacio})`}
      >
        <Badge state={i.estado} />
        <button className="button small" onClick={copyFolio}>
          <Copy size={16} /> Copiar folio
        </button>
        <button
          className="icon-button"
          aria-label="Actualizar incidencia"
          onClick={reload}
        >
          <RefreshCw size={18} />
        </button>
      </PageHead>

      {location.state?.registered && (
        <p className="notice success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>
            Incidencia registrada con éxito. Folio{" "}
            <strong>{location.state.registered}</strong>. Guarda este código o
            consúltalo desde Mis incidencias.
          </span>
        </p>
      )}

      <section className="panel lifecycle-panel" aria-label="Estado y seguimiento">
        <LifecycleStepper state={i.estado} />
        <div className={"case-guide" + (turn.mine ? " mine" : "")}>
          <div className="case-guide-copy">
            <span className={"turn-tag" + (turn.mine ? " mine" : "")}>
              {turn.mine ? "Tu turno" : `Turno actual: ${turn.actor}`}
            </span>
            <p>
              <strong>{i.estado}</strong> · {turn.next}
            </p>
          </div>
          <div aria-label="Apartados de la incidencia" role="group">
            {sections
              .filter(([visible]) => visible)
              .map(([, target, title]) => (
                <button
                  type="button"
                  className="button small"
                  key={target}
                  onClick={() => openSection(target)}
                >
                  {title}
                </button>
              ))}
          </div>
        </div>
      </section>

      {owner && i.estado === "Resuelto" && (
        <div className="turn-callout urgent" role="status">
          <div>
            <strong>¡Tu reporte fue marcado como Resuelto!</strong>
            <p>
              Revisa si la falla quedó solucionada en el espacio para cerrar
              definitivamente el folio, o indícanos si continúa fallando.
            </p>
          </div>
          <button
            type="button"
            className="button primary"
            onClick={() => openSection("cierre")}
          >
            Confirmar resultado
          </button>
        </div>
      )}

      <ErrorBox message={err} />
      {success && (
        <p className="notice success case-feedback" role="status">
          <Check size={18} />
          {success}
        </p>
      )}

      {canReview && (
        <ActionForm
          id="revisar"
          title="Validar solución técnica"
          subtitle={
            selfInvolved
              ? "Registraste una intervención en este folio; por control interno otro administrador debe aprobar la solución."
              : "Compara el reporte original contra la entrega del técnico antes de autorizar el pase a Resuelto."
          }
          actions={selfInvolved ? ["devolver"] : ["aprobar", "devolver"]}
          send={send}
          busy={busy}
          wideReview
        >
          <SolutionReview incident={i} />
        </ActionForm>
      )}

      <div
        className={
          "detail-grid" +
          (owner && i.estado === "Resuelto" ? " prioritize-aside" : "")
        }
      >
        <div className="detail-main">
          <section className="panel detail-summary">
            <div className="section-head">
              <h2>Descripción del reporte</h2>
              <span
                className={
                  "priority " + (i.prioridad === "Alta" ? "high" : "")
                }
              >
                {i.prioridad || "Prioridad por revisar"}
              </span>
            </div>
            <p className="description-body">{i.descripcion}</p>
            <dl className="metadata">
              <div>
                <dt>Ubicación</dt>
                <dd>
                  {i.espacio_clave} · {i.espacio}
                </dd>
              </div>
              <div>
                <dt>Fecha del reporte</dt>
                <dd>{date(i.creada_en)}</dd>
              </div>
              <div>
                <dt>Reportado por</dt>
                <dd>{i.reportante}</dd>
              </div>
              <div>
                <dt>Periodo escolar</dt>
                <dd>{i.periodo}</dd>
              </div>
              <div>
                <dt>Técnico responsable</dt>
                <dd>{i.tecnico || "Pendiente de asignación"}</dd>
              </div>
              <div>
                <dt>Última aprobación</dt>
                <dd>{date(i.resuelta_en)}</dd>
              </div>
            </dl>
            <EvidenceGallery
              photos={i.evidencias}
              interventions={i.intervenciones}
            />
          </section>

          <section id="historial" tabIndex={-1} className="panel case-section">
            <div className="section-head">
              <div>
                <h2>Historial de seguimiento</h2>
                <p>Cada movimiento conserva su fecha, estado y responsable.</p>
              </div>
              <Clock size={20} aria-hidden="true" />
            </div>
            <ol className="timeline">
              {i.historial.map((h) => (
                <li
                  key={h.id}
                  id={"evento-" + h.id}
                  aria-current={
                    location.hash === "#evento-" + h.id ? "location" : undefined
                  }
                  tabIndex={-1}
                >
                  <span className="event-icon">
                    <EventIcon type={h.tipo} />
                  </span>
                  <div className="timeline-heading">
                    <strong>
                      {h.autor} · {eventTitle(h.tipo)}
                    </strong>
                    <time>{date(h.creado_en)}</time>
                  </div>
                  <p>{h.motivo}</p>
                  <small>
                    {h.estado_anterior && h.estado_anterior !== h.estado_nuevo
                      ? h.estado_anterior + " → "
                      : ""}
                    {h.estado_nuevo}
                    {h.visibilidad === "Interna" ? " · Nota interna" : ""}
                  </small>
                </li>
              ))}
            </ol>
          </section>

          {i.asignaciones.length > 0 && (
            <details className="panel disclosure">
              <summary>Historial de responsables ({i.asignaciones.length})</summary>
              <div className="disclosure-body">
                {i.asignaciones.map((a) => (
                  <p key={a.id}>
                    <strong>{a.tecnico}</strong> · {date(a.inicio_en)}
                    {a.fin_en ? " → " + date(a.fin_en) : " · Vigente"}
                    <br />
                    {a.motivo}
                  </p>
                ))}
              </div>
            </details>
          )}
        </div>

        <aside className="detail-actions">
          {canClose && (
            <ActionForm
              id="cierre"
              title={
                owner ? "¿La falla quedó solucionada?" : "Verificar cierre"
              }
              subtitle={
                owner
                  ? "Tu confirmación cierra el folio. Si el problema persiste, el caso volverá al equipo técnico."
                  : "Registra la verificación física en el espacio para cerrar o reabrir el folio."
              }
              actions={["cerrar", "inconformidad"]}
              send={send}
              busy={busy}
              highlight={owner}
            >
              {lastSolution && (
                <div className="solution-digest">
                  <small>
                    Solución reportada por {lastSolution.autor} ·{" "}
                    {date(lastSolution.creada_en)}
                  </small>
                  <p>{lastSolution.texto}</p>
                </div>
              )}
            </ActionForm>
          )}

          {admin && i.estado === "En proceso" && !adminTool && (
            <section className="panel status-aside-card">
              <span className="mini-label">ATENCIÓN TÉCNICA EN CURSO</span>
              <h2>Asignada a {i.tecnico || "personal técnico"}</h2>
              <p className="muted">
                El técnico responsable registra el diagnóstico y la reparación.
                Si necesitas reasignar, ajustar datos o intervenir directamente,
                elige una herramienta abajo.
              </p>
            </section>
          )}

          {secondaryAdminTabs.length > 0 && (
            <section className="panel admin-switcher" aria-label="Herramientas administrativas">
              <span className="mini-label">GESTIÓN ADMINISTRATIVA</span>
              <div className="switcher-pills" role="group" aria-label="Seleccionar acción administrativa">
                {secondaryAdminTabs.map(([key, label]) => {
                  const open = adminTool === key;
                  return (
                    <button
                      type="button"
                      key={key}
                      className={"button small" + (open ? " secondary" : "")}
                      aria-pressed={open}
                      onClick={() => setAdminTool(open ? "" : key)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {isClassifyVisible && (
            <section
              tabIndex={-1}
              id="prioridad"
              className="panel form-panel case-section"
            >
              <div className="panel-title-row">
                <h2>Revisión y prioridad</h2>
                {!showClassifyDefault && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setAdminTool("")}
                  >
                    Cerrar
                  </button>
                )}
              </div>
              <p className="panel-subtitle">
                Confirma el nivel de urgencia y corrige categoría o ubicación si es necesario.
              </p>
              <form onSubmit={(e) => send(e, "acciones")}>
                <input type="hidden" name="accion" value="priorizar" />
                <div className="form-grid">
                  <Select
                    label="Prioridad"
                    name="prioridad"
                    defaultValue={i.prioridad || "Media"}
                  >
                    <option>Alta</option>
                    <option>Media</option>
                    <option>Baja</option>
                  </Select>
                  <Select
                    label="Tipo de falla"
                    name="tipo_falla_id"
                    defaultValue={i.tipo_falla_id}
                  >
                    {c?.tipo_falla.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre}
                      </option>
                    ))}
                  </Select>
                </div>
                <Select
                  label="Espacio"
                  name="espacio_id"
                  defaultValue={i.espacio_id}
                >
                  {c?.espacio.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.clave} · {t.nombre}
                    </option>
                  ))}
                </Select>
                <Textarea
                  label="Motivo de la clasificación o cambio"
                  name="motivo"
                  placeholder="Ej. Afecta actividades académicas en horario de laboratorio"
                  required
                  minLength={3}
                  maxLength={1000}
                />
                <button className="button full" disabled={busy}>
                  Guardar clasificación
                </button>
              </form>
            </section>
          )}

          {isAssignVisible && (
            <section
              tabIndex={-1}
              id="asignar"
              className="panel form-panel case-section"
            >
              <div className="panel-title-row">
                <h2>{i.tecnico ? "Reasignar atención" : "Asignar atención"}</h2>
                {!showAssignDefault && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setAdminTool("")}
                  >
                    Cerrar
                  </button>
                )}
              </div>
              <p className="panel-subtitle">
                Al confirmar la asignación, el folio pasará a En proceso en la bandeja del técnico.
              </p>
              <form onSubmit={(e) => send(e, "asignaciones")}>
                <Select
                  label="Técnico responsable"
                  name="tecnico_id"
                  required
                  defaultValue=""
                >
                  <option value="">Selecciona un técnico</option>
                  {Array.isArray(tech) &&
                    tech.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre}
                      </option>
                    ))}
                </Select>
                <Textarea
                  label="Motivo de asignación"
                  name="motivo"
                  placeholder="Ej. Especialidad eléctrica y disponibilidad en turno matutino"
                  minLength={3}
                  maxLength={1000}
                  required
                />
                <button className="button primary full" disabled={busy}>
                  Confirmar asignación
                </button>
              </form>
            </section>
          )}

          {isInterveneVisible && (
            <section
              tabIndex={-1}
              id="intervenir"
              className="panel form-panel case-section"
            >
              <div className="panel-title-row">
                <h2>Registrar intervención</h2>
                {admin && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setAdminTool("")}
                  >
                    Cerrar
                  </button>
                )}
              </div>

              <div className="tech-progress-pills" aria-label="Requisitos de atención técnica">
                <span className={hasDiagnosis ? "done" : "pending"}>
                  {hasDiagnosis
                    ? "✓ Diagnóstico registrado"
                    : "1. Falta diagnóstico inicial"}
                </span>
                <span>2. Entrega de solución</span>
              </div>

              <div
                className="mode-cards"
                role="group"
                aria-label="Objetivo del registro"
              >
                <button
                  type="button"
                  className={
                    "mode-card" +
                    (interventionType !== "Solución" ? " active" : "")
                  }
                  aria-pressed={interventionType !== "Solución"}
                  onClick={() =>
                    setInterventionType(hasDiagnosis ? "Avance" : "Diagnóstico")
                  }
                >
                  <strong>Guardar avance o diagnóstico</strong>
                  <small>Mantiene el folio En proceso</small>
                </button>
                <button
                  type="button"
                  className={
                    "mode-card solution" +
                    (interventionType === "Solución" ? " active" : "")
                  }
                  aria-pressed={interventionType === "Solución"}
                  onClick={() => setInterventionType("Solución")}
                >
                  <strong>Enviar solución final</strong>
                  <small>Pasa a En revisión administrativa</small>
                </button>
              </div>

              {interventionType === "Solución" && !hasDiagnosis && (
                <div className="notice warning-box" role="status">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <div>
                    <strong>Primero registra un Diagnóstico.</strong> El sistema
                    solicita al menos un diagnóstico previo antes de enviar la
                    solución final.{" "}
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setInterventionType("Diagnóstico")}
                    >
                      Cambiar a Diagnóstico
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={(e) => send(e, "intervenciones")}>
                <div className="form-grid">
                  <Select
                    label="Tipo de intervención"
                    name="tipo"
                    value={interventionType}
                    onChange={(e) => setInterventionType(e.target.value)}
                  >
                    <option>Diagnóstico</option>
                    <option>Avance</option>
                    <option>Solución</option>
                    <option>Comentario</option>
                  </Select>
                  <Select
                    label="Visibilidad"
                    name="visibilidad"
                    value={visibility}
                    onChange={(event) => setVisibility(event.target.value)}
                    hint={
                      visibility === "Pública"
                        ? "También podrá leerla la persona que reportó la falla."
                        : "Visible para administración y el técnico con asignación vigente."
                    }
                  >
                    <option>Pública</option>
                    <option>Interna</option>
                  </Select>
                </div>

                <Textarea
                  label="Detalle de la intervención"
                  name="texto"
                  placeholder={
                    interventionType === "Diagnóstico"
                      ? "Describe la causa detectada al revisar el equipo o instalación…"
                      : interventionType === "Solución"
                        ? "Explica la reparación realizada y cómo comprobaste que ya funciona…"
                        : "Anota el avance realizado o material pendiente…"
                  }
                  required
                  maxLength={2000}
                />

                {admin && (
                  <Textarea
                    label="Motivo de intervención administrativa"
                    name="motivo"
                    placeholder="Justifica por qué interviene administración directamente"
                    required
                    minLength={3}
                  />
                )}

                <PhotoInput
                  photos={photos}
                  setPhotos={setPhotos}
                  onReading={setReading}
                />

                {busy && progress !== null && (
                  <p role="status">
                    {progress < 100
                      ? `Enviando fotografías · ${progress}%`
                      : "Fotografías enviadas. Guardando intervención…"}
                  </p>
                )}

                <div
                  className={
                    "intervention-effect" +
                    (interventionType === "Solución" ? " to-review" : "")
                  }
                >
                  {interventionType === "Solución"
                    ? "Al guardar, el reporte cambiará a En revisión para que Administración valide la reparación."
                    : "Al guardar, esta nota se suma al historial y el folio continúa En proceso en tu bandeja."}
                </div>

                <button
                  className={
                    "button full " +
                    (interventionType === "Solución" ? "primary" : "secondary")
                  }
                  disabled={busy || reading}
                >
                  Guardar intervención
                </button>
              </form>
            </section>
          )}

          {canAssign && (
            <details className="panel disclosure more-actions">
              <summary>Más acciones (cancelar o duplicado)</summary>
              <ActionForm
                title="Cancelar o vincular duplicado"
                actions={["cancelar", "duplicado"]}
                send={send}
                busy={busy}
              />
            </details>
          )}

          {!canClassify &&
            !canAssign &&
            !canIntervene &&
            !canReview &&
            !canClose &&
            !["Cerrado", "Cancelado"].includes(i.estado) && (
              <section className="panel status-aside-card">
                <span className="mini-label">ESTADO DE TU REPORTE</span>
                <h2>{turn.headline}</h2>
                <p className="muted">{turn.next}</p>
              </section>
            )}

          {["Cerrado", "Cancelado"].includes(i.estado) && (
            <div className="form-aside">
              <CheckCircle2 size={26} aria-hidden="true" />
              <h3>Seguimiento finalizado</h3>
              <p>
                El historial y las evidencias se conservan íntegros. Si se
                presenta una nueva falla en el espacio, registra una nueva
                incidencia.
              </p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}

const actionDescriptions = {
  aprobar: {
    short: "Aprobar solución",
    hint: "Autoriza la reparación y pasa a Resuelto",
    icon: ThumbsUp,
  },
  devolver: {
    short: "Devolver a atención",
    hint: "Regresa al técnico con observaciones",
    icon: RotateCcw,
  },
  cerrar: {
    short: "Sí, quedó solucionada",
    hint: "Confirma el funcionamiento y cierra el folio",
    icon: CheckCircle2,
  },
  inconformidad: {
    short: "No, la falla continúa",
    hint: "Reabre la incidencia para nueva atención",
    icon: RotateCcw,
  },
};

export function ActionForm({
  id,
  title,
  subtitle,
  actions,
  send,
  busy,
  highlight = false,
  wideReview = false,
  children,
}) {
  const [action, setAction] = useState(actions[0]);
  const currentAction = actions.includes(action) ? action : actions[0];
  const showCards = actions.every((a) => actionDescriptions[a]) && actions.length > 1;

  return (
    <section
      id={id}
      tabIndex={-1}
      className={
        "panel form-panel case-section" +
        (highlight ? " highlight-panel" : "") +
        (wideReview ? " review-panel" : "")
      }
    >
      <h2>{title}</h2>
      {subtitle && <p className="panel-subtitle">{subtitle}</p>}
      <div className={wideReview ? "review-workspace" : undefined}>
        {children && <div className="action-context">{children}</div>}
        <form
          onSubmit={(e) => {
            if (window.confirm("¿Confirmas esta acción?")) send(e, "acciones");
            else e.preventDefault();
          }}
        >
          {showCards && (
            <div
              className="decision-cards"
              role="group"
              aria-label="Seleccionar resolución"
            >
              {actions.map((a) => {
                const meta = actionDescriptions[a];
                const Icon = meta.icon;
                const active = currentAction === a;
                return (
                  <button
                    type="button"
                    key={a}
                    className={
                      "decision-card" +
                      (active ? " active" : "") +
                      (a === "devolver" || a === "inconformidad" ? " warn" : "")
                    }
                    aria-pressed={active}
                    onClick={() => setAction(a)}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <div>
                      <strong>{meta.short}</strong>
                      <small>{meta.hint}</small>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <Select
            label="Acción"
            name="accion"
            value={currentAction}
            onChange={(e) => setAction(e.target.value)}
          >
            {actions.map((a) => (
              <option key={a} value={a}>
                {actionLabels[a]}
              </option>
            ))}
          </Select>

          {currentAction === "duplicado" && (
            <Input
              label="Folio principal"
              name="principal_folio"
              type="text"
              placeholder="ITT-..."
              maxLength={30}
              required
            />
          )}

          <Textarea
            label="Motivo o verificación"
            name="motivo"
            placeholder={
              currentAction === "cerrar"
                ? "Ej. Comprobé en el salón que el equipo ya funciona correctamente."
                : currentAction === "inconformidad"
                  ? "Describe qué sigue fallando para orientar al técnico…"
                  : currentAction === "aprobar"
                    ? "Ej. Evidencia y reparación verificadas conforme al reporte."
                    : "Escribe el motivo de esta acción…"
            }
            required
            minLength={3}
            maxLength={1000}
          />
          <button className="button primary full" disabled={busy}>
            Confirmar acción
          </button>
        </form>
      </div>
    </section>
  );
}

const actionLabels = {
  aprobar: "Aprobar solución",
  devolver: "Devolver a atención",
  cerrar: "Confirmar cierre",
  inconformidad: "La falla continúa",
  cancelar: "Cancelar incidencia",
  duplicado: "Vincular y cancelar duplicado",
};
