import { FaultIcon } from "./FaultIcon.jsx";
import { useId } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, ArrowRight, AlertCircle } from "lucide-react";
import { STATES, getTurnInfo, getRowActionLabel } from "../constants.js";

export function Field({ label, children, hint, error }) {
  const rid = useId();
  return (
    <div className="field">
      <label htmlFor={rid}>{label}</label>
      {typeof children === "function"
        ? children(rid, {
            "aria-invalid": error ? true : undefined,
            "aria-describedby": error
              ? rid + "-error"
              : hint
                ? rid + "-hint"
                : undefined,
          })
        : children}
      {error && (
        <small className="field-error" id={rid + "-error"} role="alert">
          {error}
        </small>
      )}
      {hint && <small id={rid + "-hint"}>{hint}</small>}
    </div>
  );
}

export function Input({ label, hint, error, ...props }) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(rid, validation) => <input id={rid} {...validation} {...props} />}
    </Field>
  );
}

export function Select({ label, children, error, hint, ...props }) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(rid, validation) => (
        <select id={rid} {...validation} {...props}>
          {children}
        </select>
      )}
    </Field>
  );
}

export function Textarea({ label, error, hint, minCount, value, ...props }) {
  let computedHint = hint;
  if (minCount && typeof value === "string") {
    const trimmed = value.trim().length;
    const remaining = minCount - trimmed;
    const countText =
      trimmed === 0
        ? `Escribe al menos ${minCount} caracteres.`
        : remaining > 0
          ? `Faltan ${remaining} caracteres (mínimo ${minCount}).`
          : `Longitud lista (${trimmed} caracteres).`;
    computedHint = hint ? `${hint} · ${countText}` : countText;
  }
  return (
    <Field label={label} error={error} hint={computedHint}>
      {(rid, validation) => (
        <textarea id={rid} value={value} {...validation} {...props} />
      )}
    </Field>
  );
}

export function ErrorBox({ message }) {
  return message ? (
    <div className="notice error" role="alert">
      <AlertCircle size={18} />
      <span>{message}</span>
    </div>
  ) : null;
}

export function Badge({ state }) {
  return (
    <span className={"badge s-" + STATES.indexOf(state)}>
      <i />
      {state}
    </span>
  );
}

export function Empty({
  title = "Todavía no hay registros",
  description = "Los registros aparecerán aquí cuando estén disponibles.",
  action = null,
}) {
  return (
    <div className="empty">
      <ClipboardList size={28} />
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export function PageHead({ eyebrow, title, description, children }) {
  return (
    <div className="page-head">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      <div className="head-actions">{children}</div>
    </div>
  );
}

export function Loading({ error }) {
  return error ? (
    <ErrorBox message={error} />
  ) : (
    <p className="muted loading" role="status">
      Cargando información…
    </p>
  );
}

export function Stat({ label, value, note, icon: Icon }) {
  return (
    <article className="stat">
      <div className="stat-label">
        {label}
        {Icon && <Icon size={18} />}
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function priorityClass(priority) {
  if (priority === "Alta") return "high";
  if (priority === "Media") return "medium";
  if (priority === "Baja") return "low";
  return "";
}

export function IncidentTable({
  rows,
  list,
  rememberPosition,
  user,
  emptyTitle,
  emptyDescription,
  emptyAction,
}) {
  return rows.length ? (
    <div onClickCapture={rememberPosition}>
      <div className="incident-cards">
        {rows.map((i) => {
          const turn = getTurnInfo(i, user);
          const actionLabel = getRowActionLabel(i, user);
          return (
            <Link
              className={"incident-card" + (turn.mine ? " mine" : "")}
              key={i.id}
              to={"/incidencias/" + i.id}
              state={list ? { list } : null}
            >
              <span className="card-heading">
                <strong>{i.folio}</strong>
                <Badge state={i.estado} />
              </span>
              <span className="fault-label">
                <FaultIcon name={i.tipo} />
                {i.tipo}
              </span>
              <span>
                {i.espacio_clave} · {i.edificio}
              </span>
              <small>
                {i.prioridad || "Prioridad por revisar"} ·{" "}
                {i.tecnico || "Sin asignar"}
              </small>
              <span className="card-footer">
                <span className={"turn-tag" + (turn.mine ? " mine" : "")}>
                  {turn.mine ? "Tu turno" : `Turno: ${turn.actor}`}
                </span>
                <span className="card-cta">
                  {actionLabel} <ArrowRight size={14} aria-hidden="true" />
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      <div className="table-scroll incident-desktop">
        <table>
          <thead>
            <tr>
              <th>Folio y descripción</th>
              <th>Ubicación</th>
              <th>Estado y turno</th>
              <th>Prioridad</th>
              <th>Responsable</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => {
              const turn = getTurnInfo(i, user);
              const actionLabel = getRowActionLabel(i, user);
              return (
                <tr key={i.id} className={turn.mine ? "row-mine" : undefined}>
                  <td>
                    <Link
                      state={list ? { list } : null}
                      className="folio"
                      to={"/incidencias/" + i.id}
                    >
                      {i.folio}
                    </Link>
                    <small className="fault-label">
                      <FaultIcon name={i.tipo} />
                      {i.tipo}
                    </small>
                    <span className="table-description">{i.descripcion}</span>
                  </td>
                  <td>
                    <strong>{i.espacio_clave}</strong>
                    <small className="cell-sub">{i.edificio}</small>
                  </td>
                  <td>
                    <Badge state={i.estado} />
                    <small className={"turn-tag" + (turn.mine ? " mine" : "")}>
                      {turn.mine ? "Tu turno" : `Turno: ${turn.actor}`}
                    </small>
                  </td>
                  <td>
                    <span className={"priority " + priorityClass(i.prioridad)}>
                      {i.prioridad || "Por revisar"}
                    </span>
                  </td>
                  <td>
                    {i.tecnico || <span className="muted">Sin asignar</span>}
                  </td>
                  <td>
                    <Link
                      className={
                        "button small table-open" +
                        (turn.mine ? " primary" : "")
                      }
                      state={list ? { list } : null}
                      to={"/incidencias/" + i.id}
                    >
                      {actionLabel} <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  ) : (
    <Empty
      title={emptyTitle}
      description={emptyDescription}
      action={emptyAction}
    />
  );
}

export function BarGroup({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <section className="panel chart-panel">
      <h2>{title}</h2>
      {rows.length ? (
        rows.map((r) => (
          <div className="bar-row" key={r.nombre}>
            <div>
              <span>{r.nombre}</span>
              <strong>{r.total}</strong>
            </div>
            <div className="bar-track">
              <div style={{ width: (r.total / max) * 100 + "%" }} />
            </div>
          </div>
        ))
      ) : (
        <p className="muted">Sin datos para los filtros.</p>
      )}
    </section>
  );
}
