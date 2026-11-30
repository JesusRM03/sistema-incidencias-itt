import { eventTitle } from "../eventTitles.js";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Check, CheckCheck } from "lucide-react";
import { post, date } from "../api";
import { useLoad } from "../hooks/useLoad.js";
import { ErrorBox, Empty, PageHead, Loading } from "../components/ui.jsx";

export function Notifications() {
  const { data, error, reload } = useLoad("/notificaciones"),
    [err, setErr] = useState(""),
    [busyAll, setBusyAll] = useState(false);

  const unreadItems = data?.filter((n) => !n.leida_en) || [];

  async function markAllRead() {
    if (!unreadItems.length || busyAll) return;
    setBusyAll(true);
    setErr("");
    try {
      await Promise.all(
        unreadItems.map((n) => post("/notificaciones/" + n.id + "/leer")),
      );
      window.dispatchEvent(new Event("itt-notifications-updated"));
      reload();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusyAll(false);
    }
  }

  return (
    <>
      <PageHead
        eyebrow="HISTORIAL Y AVISOS"
        title="Notificaciones"
        description="Toca cualquier aviso para ir directo al movimiento exacto dentro del expediente."
      >
        {unreadItems.length > 1 && (
          <button
            type="button"
            className="button"
            disabled={busyAll}
            onClick={markAllRead}
          >
            <CheckCheck size={17} aria-hidden="true" />
            {busyAll
              ? "Actualizando…"
              : `Marcar todas como leídas (${unreadItems.length})`}
          </button>
        )}
      </PageHead>
      <ErrorBox message={err} />
      <section className="panel">
        {data ? (
          data.length ? (
            data.map((n) => (
              <article
                className={"notification " + (!n.leida_en ? "unread" : "")}
                key={n.id}
              >
                <span className="notification-icon" aria-hidden="true">
                  <Bell size={19} />
                </span>
                <div>
                  <Link
                    to={
                      "/incidencias/" + n.incidencia_id + "#evento-" + n.evento_id
                    }
                  >
                    <strong>
                      {eventTitle(n.tipo)} · {n.folio}
                    </strong>
                  </Link>
                  <p>
                    {date(n.creado_en)}
                    {n.visibilidad === "Interna" ? " · Nota interna" : ""}
                  </p>
                </div>
                {n.leida_en ? (
                  <span className="muted">
                    <Check size={17} aria-hidden="true" /> Leída
                  </span>
                ) : (
                  <button
                    className="button small"
                    onClick={async () => {
                      try {
                        await post("/notificaciones/" + n.id + "/leer");
                        window.dispatchEvent(
                          new Event("itt-notifications-updated"),
                        );
                        reload();
                      } catch (e) {
                        setErr(e.message);
                      }
                    }}
                  >
                    Marcar como leída
                  </button>
                )}
              </article>
            ))
          ) : (
            <Empty
              title="Estás al día"
              description="Aquí aparecerán las novedades sobre el registro, la atención y el cierre de tus incidencias."
            />
          )
        ) : (
          <Loading error={error} />
        )}
      </section>
    </>
  );
}
