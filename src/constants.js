export const STATES = [
  "Pendiente",
  "En proceso",
  "En revisión",
  "Resuelto",
  "Cerrado",
  "Cancelado",
];

export const LIFECYCLE_STEPS = [
  { state: "Pendiente", short: "1. Recepción", actor: "Administración" },
  { state: "En proceso", short: "2. Reparación", actor: "Personal técnico" },
  { state: "En revisión", short: "3. Validación", actor: "Administración" },
  { state: "Resuelto", short: "4. Confirmación", actor: "Reportante" },
  { state: "Cerrado", short: "5. Cerrado", actor: "Concluido" },
];

export const ROLE_META = {
  1: {
    badge: "Rol: Reportante",
    shortRole: "Reportante",
    summary: "Reporta fallas en el campus y confirma cuando queden solucionadas.",
    steps: [
      "Elige el edificio y salón desde el catálogo, el mapa interactivo o escaneando su código QR.",
      "Describe qué falla (mínimo 20 caracteres) y adjunta fotografías opcionales.",
      "Cuando tu folio pase a Resuelto, entra a confirmar el cierre o indicar si la falla continúa.",
    ],
  },
  2: {
    badge: "Rol: Personal técnico",
    shortRole: "Personal técnico",
    summary: "Atiende las incidencias asignadas, documenta el diagnóstico y entrega la solución.",
    steps: [
      "Abre Mi bandeja y prioriza los reportes con prioridad Alta o mayor antigüedad.",
      "Registra primero un Diagnóstico (público o nota interna) y los avances necesarios.",
      "Al concluir la reparación, registra una Solución para enviarla a validación administrativa.",
    ],
  },
  3: {
    badge: "Rol: Administración",
    shortRole: "Administración",
    summary: "Clasifica reportes nuevos, asigna personal técnico y valida soluciones antes del cierre.",
    steps: [
      "Revisa los folios Pendientes para definir su prioridad y asignar un técnico activo.",
      "Valida los folios En revisión comparando el reporte inicial contra la evidencia técnica.",
      "Gestiona edificios, pines del mapa, etiquetas QR, cuentas y reportes estadísticos.",
    ],
  },
};

export function getTurnInfo(incident, user) {
  const isAdmin = user?.rol_id === 3;
  const isAssignedTech =
    user?.rol_id === 2 && Number(incident.tecnico_id) === Number(user.id);
  const isOwner = Number(incident.reportante_id) === Number(user?.id);

  switch (incident.estado) {
    case "Pendiente":
      return {
        actor: "Administración",
        mine: Boolean(isAdmin),
        headline: isAdmin
          ? "Tu turno · Asignar técnico responsable"
          : "En turno de Administración",
        next: isAdmin
          ? "Verifica la clasificación/prioridad y asigna un técnico activo para iniciar la atención."
          : "Administración revisará tu reporte y asignará al personal técnico correspondiente.",
      };
    case "En proceso":
      return {
        actor: incident.tecnico ? `Técnico (${incident.tecnico})` : "Personal técnico",
        mine: Boolean(isAssignedTech),
        headline: isAssignedTech
          ? "Tu turno · Diagnosticar y reparar"
          : `En reparación · ${incident.tecnico || "Personal técnico"}`,
        next: isAssignedTech
          ? "Registra primero el diagnóstico o avances en bitácora y, al terminar, entrega la solución a revisión."
          : "El personal técnico asignado atiende la falla y documenta el diagnóstico y la reparación.",
      };
    case "En revisión":
      return {
        actor: "Administración",
        mine: Boolean(isAdmin),
        headline: isAdmin
          ? "Tu turno · Validar solución técnica"
          : "En validación administrativa",
        next: isAdmin
          ? "Compara el reporte inicial con la solución propuesta para aprobarla o devolverla a atención."
          : "El técnico entregó una solución y Administración verifica la evidencia antes de marcarla resuelta.",
      };
    case "Resuelto":
      return {
        actor: "Reportante",
        mine: Boolean(isOwner),
        headline: isOwner
          ? "¡Tu turno! Confirma si quedó solucionado"
          : "Esperando confirmación del reportante",
        next: isOwner
          ? "Comprueba en el espacio que la falla quedó resuelta para cerrar el folio, o reporta si el problema persiste."
          : "La solución fue aprobada; falta que la persona reportante confirme el cierre definitivo.",
      };
    case "Cerrado":
      return {
        actor: "Finalizado",
        mine: false,
        headline: "Incidencia cerrada y verificada",
        next: "El ciclo concluyó satisfactoriamente. El historial y las fotografías permanecen disponibles para consulta.",
      };
    case "Cancelado":
    default:
      return {
        actor: "Finalizado",
        mine: false,
        headline: "Incidencia cancelada",
        next: "El folio se canceló conservando el motivo y la trazabilidad en el historial.",
      };
  }
}

export function getRowActionLabel(incident, user) {
  if (!user) return "Ver detalle";
  if (user.rol_id === 3 && incident.estado === "Pendiente") return "Asignar";
  if (user.rol_id === 3 && incident.estado === "En revisión") return "Validar";
  if (
    user.rol_id === 2 &&
    Number(incident.tecnico_id) === Number(user.id) &&
    incident.estado === "En proceso"
  ) {
    return "Atender";
  }
  if (
    Number(incident.reportante_id) === Number(user.id) &&
    incident.estado === "Resuelto"
  ) {
    return "Confirmar";
  }
  return "Ver detalle";
}
