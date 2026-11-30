import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardList,
  Wrench,
  ScanLine,
  FileCheck,
  Plus,
  ArrowUpRight,
  ArrowRight,
  Clock,
  MapPin,
  Sparkles,
  X,
  CheckCircle2,
  Settings,
  ChartNoAxesColumn,
  Bell,
} from "lucide-react";
import { ROLE_META } from "../constants.js";
import { useLoad } from "../hooks/useLoad.js";
import { PageHead, Loading, IncidentTable } from "../components/ui.jsx";

function RoleGuide({ user }) {
  const storageKey = "itt:guia-rol:" + user.rol_id;
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  });
  const meta = ROLE_META[user.rol_id] || ROLE_META[1];

  function toggle(hide) {
    setDismissed(hide);
    try {
      if (hide) localStorage.setItem(storageKey, "1");
      else localStorage.removeItem(storageKey);
    } catch {
      /* Funciona sin almacenamiento local. */
    }
  }

  if (dismissed) {
    return (
      <div className="guide-restore">
        <button
          type="button"
          className="text-button"
          onClick={() => toggle(false)}
        >
          <Sparkles size={14} aria-hidden="true" /> Ver primeros pasos de mi rol ({meta.shortRole})
        </button>
      </div>
    );
  }

  return (
    <section className="onboarding-banner" aria-label="Primeros pasos según tu rol">
      <div className="onboarding-head">
        <div>
          <span className="mini-label">PRIMEROS PASOS · {meta.shortRole.toUpperCase()}</span>
          <h2>¿Qué puedes hacer desde aquí?</h2>
        </div>
        <button
          type="button"
          className="button small"
          onClick={() => toggle(true)}
        >
          <X size={14} aria-hidden="true" /> Ocultar guía
        </button>
      </div>
      <ol className="onboarding-steps">
        {meta.steps.map((step, index) => (
          <li key={index}>
            <span aria-hidden="true">{index + 1}</span>
            <p>{step}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Dashboard({ user }) {
  const tech = user.rol_id === 2;
  const admin = user.rol_id === 3;
  const staffFilter = tech ? "tecnico_id=" + user.id : "";
  const { data, error } = useLoad("/incidencias?" + staffFilter);
  if (!data) return <Loading error={error} />;

  const count = (state) =>
    data.porEstado.find((row) => row.nombre === state)?.total || 0;

  const pendingAssign = count("Pendiente");
  const pendingReview = count("En revisión");
  const inProgress = count("En proceso");
  const pendingConfirm = count("Resuelto");

  const shortcuts = admin
    ? [
        [
          "Pendientes de asignar",
          "Pendiente",
          Clock,
          "Definir prioridad y técnico",
          pendingAssign > 0,
        ],
        [
          "Soluciones por revisar",
          "En revisión",
          FileCheck,
          "Validar entrega técnica",
          pendingReview > 0,
        ],
        [
          "En atención",
          "En proceso",
          Wrench,
          "Con técnico asignado",
          false,
        ],
        [
          "Por confirmar cierre",
          "Resuelto",
          CheckCircle2,
          "En espera del reportante",
          false,
        ],
      ]
    : tech
      ? [
          [
            "En reparación",
            "En proceso",
            Wrench,
            "Tu turno: diagnóstico y solución",
            inProgress > 0,
          ],
          [
            "En revisión",
            "En revisión",
            FileCheck,
            "En validación administrativa",
            false,
          ],
          [
            "Mis asignaciones",
            "",
            ClipboardList,
            "Total bajo tu responsabilidad",
            false,
          ],
        ]
      : [
          [
            "Escanear QR",
            "qr",
            ScanLine,
            "Identificar salón al instante",
            false,
          ],
          [
            "Por confirmar",
            "Resuelto",
            CheckCircle2,
            "Tu turno: confirmar si quedó bien",
            pendingConfirm > 0,
          ],
          [
            "Mis reportes",
            "",
            ClipboardList,
            "Todos mis folios registrados",
            false,
          ],
        ];

  const bottomActions = admin
    ? [
        [
          "/catalogos",
          "Catálogos, pines y QR",
          "Administra los 42 edificios, ajusta pines en el mapa y descarga etiquetas.",
          Settings,
        ],
        [
          "/reportes",
          "Estadísticas y CSV",
          "Consulta tiempos medios de resolución, fallas frecuentes y exporta reportes.",
          ChartNoAxesColumn,
        ],
      ]
    : tech
      ? [
          [
            "/mis-incidencias?orden=prioridad",
            "Priorizar mi bandeja",
            "Ordena tus asignaciones empezando por prioridad Alta y mayor antigüedad.",
            Wrench,
          ],
          [
            "/mapa",
            "Ubicar edificio o laboratorio",
            "Consulta el plano interactivo del campus para localizar el espacio asignado.",
            MapPin,
          ],
        ]
      : [
          [
            "/mapa",
            "Ubicar espacio en el mapa",
            "Explora los edificios y aulas del ITT para levantar un reporte preciso.",
            MapPin,
          ],
          [
            "/notificaciones",
            "Revisar avances y avisos",
            "Consulta las respuestas públicas del equipo técnico y administración.",
            Bell,
          ],
        ];

  return (
    <>
      <PageHead
        eyebrow={ROLE_META[user.rol_id]?.badge.toUpperCase() || "TU CAMPUS, EN ORDEN"}
        title={
          admin
            ? "Panorama del campus"
            : `Hola, ${user.nombre.split(" ")[0]}`
        }
        description={
          admin
            ? "Clasifica reportes pendientes, asigna técnicos y valida las soluciones entregadas."
            : tech
              ? "Atiende tus asignaciones activas, registra diagnósticos y entrega soluciones a revisión."
              : "Reporta fallas de infraestructura en segundos y da seguimiento puntual a cada folio."
        }
      >
        {admin ? (
          <>
            {pendingAssign > 0 && (
              <Link
                className="button secondary"
                to="/mis-incidencias?estado=Pendiente"
              >
                <Clock size={17} aria-hidden="true" /> Asignar pendientes ({pendingAssign})
              </Link>
            )}
            <Link className="button primary" to="/nueva-incidencia">
              <Plus size={18} aria-hidden="true" /> Nueva incidencia
            </Link>
          </>
        ) : tech ? (
          <>
            <Link
              className="button primary"
              to={"/mis-incidencias?orden=prioridad&" + staffFilter}
            >
              <Wrench size={17} aria-hidden="true" /> Atender mi bandeja ({inProgress})
            </Link>
            <Link className="button" to="/nueva-incidencia">
              <Plus size={17} aria-hidden="true" /> Reportar falla
            </Link>
          </>
        ) : (
          <>
            <Link className="button" to="/mapa">
              <MapPin size={17} aria-hidden="true" /> Mapa del campus
            </Link>
            <Link className="button primary" to="/nueva-incidencia">
              <Plus size={18} aria-hidden="true" /> Nueva incidencia
            </Link>
          </>
        )}
      </PageHead>

      <RoleGuide user={user} />

      {!admin && !tech && pendingConfirm > 0 && (
        <div className="turn-callout urgent" role="status">
          <div>
            <strong>
              Tienes {pendingConfirm}{" "}
              {pendingConfirm === 1
                ? "reporte resuelto pendiente"
                : "reportes resueltos pendientes"}{" "}
              de tu confirmación
            </strong>
            <p>
              Revisa si la reparación quedó lista en el espacio para cerrar el folio o indicar que la falla continúa.
            </p>
          </div>
          <Link className="button primary" to="/mis-incidencias?estado=Resuelto">
            Confirmar ahora <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}

      {admin && (pendingAssign > 0 || pendingReview > 0) && (
        <div className="turn-callout" role="status">
          <div>
            <strong>Acciones prioritarias de administración</strong>
            <p>
              Hay {pendingAssign} por asignar y {pendingReview} con solución lista para tu visto bueno.
            </p>
          </div>
          <div className="row">
            {pendingReview > 0 && (
              <Link className="button secondary small" to="/mis-incidencias?estado=En+revisi%C3%B3n">
                Validar soluciones ({pendingReview})
              </Link>
            )}
            {pendingAssign > 0 && (
              <Link className="button small" to="/mis-incidencias?estado=Pendiente">
                Ver pendientes ({pendingAssign})
              </Link>
            )}
          </div>
        </div>
      )}

      <section className="role-home" aria-label="Accesos de trabajo">
        {shortcuts.map(([label, state, Icon, hint, highlight]) => {
          const query = new URLSearchParams(staffFilter);
          if (state && state !== "qr") query.set("estado", state);
          const scan = state === "qr";
          return (
            <Link
              key={label}
              className={"role-shortcut" + (highlight ? " attention" : "")}
              to={
                scan
                  ? "/nueva-incidencia?escanear=1"
                  : "/mis-incidencias" + (query.toString() ? "?" + query : "")
              }
            >
              <div className="shortcut-top">
                <span className="shortcut-icon">
                  <Icon size={20} aria-hidden="true" />
                </span>
                {scan ? (
                  <ArrowUpRight size={20} aria-hidden="true" />
                ) : (
                  <strong>{state ? count(state) : data.total}</strong>
                )}
              </div>
              <span className="shortcut-title">{label}</span>
              <small className="shortcut-hint">{hint}</small>
            </Link>
          );
        })}
      </section>

      <section className="panel" style={{ marginTop: "16px" }}>
        <div className="section-head">
          <div>
            <h2>{tech ? "Mis asignaciones recientes" : "Actividad reciente"}</h2>
            <p>
              {admin
                ? "Últimos folios registrados en el campus y su estado actual."
                : tech
                  ? "Folios asignados a tu cuenta para diagnóstico y reparación."
                  : "Tus reportes más recientes y quién los está atendiendo."}
            </p>
          </div>
          <Link
            className="text-link"
            to={"/mis-incidencias" + (staffFilter ? "?" + staffFilter : "")}
          >
            Ver todos <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <IncidentTable rows={data.items.slice(0, 5)} user={user} />
      </section>

      <div className="bottom-guides">
        {bottomActions.map(([url, title, copy, Icon], idx) => (
          <Link key={url} to={url}>
            <span className="guide-number" aria-hidden="true">
              0{idx + 1}
            </span>
            <div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </div>
            <Icon size={18} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </>
  );
}
