import { ThemePicker } from "./ThemePicker.jsx";
import { useState, useEffect, useRef } from "react";
import {
  Routes,
  Route,
  NavLink,
  Link,
  Navigate,
  useLocation,
} from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  MapPin,
  Bell,
  ChartNoAxesColumn,
  Users,
  Settings,
  LogOut,
  Menu,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { api, post } from "../api";
import { ROLE_META } from "../constants.js";
import logo from "../assets/logo-itt.png";
import { ErrorBox } from "./ui.jsx";
import { Dashboard } from "../pages/Dashboard.jsx";
import { Incidents } from "../pages/Incidents.jsx";
import { NewIncident } from "../pages/NewIncident.jsx";
import { CampusMap } from "../pages/CampusMap.jsx";
import { Detail } from "../pages/Detail.jsx";
import { Notifications } from "../pages/Notifications.jsx";
import { Reports } from "../pages/Reports.jsx";
import { Accounts } from "../pages/Accounts.jsx";
import { Catalogs } from "../pages/Catalogs.jsx";
import { Audit } from "../pages/Audit.jsx";

const SECTION_TITLES = {
  "/dashboard": "Resumen",
  "/mis-incidencias": "Incidencias",
  "/nueva-incidencia": "Nuevo reporte",
  "/mapa": "Mapa del campus",
  "/notificaciones": "Notificaciones",
  "/reportes": "Reportes",
  "/administracion": "Usuarios",
  "/catalogos": "Catálogos y QR",
  "/auditoria": "Auditoría",
};

export function Shell({ user, onLogout }) {
  const location = useLocation();
  const opener = useRef(null),
    sidebar = useRef(null);
  const [menu, setMenu] = useState(false),
    [logoutError, setLogoutError] = useState(""),
    [unread, setUnread] = useState(0);
  const admin = user.rol_id === 3;
  const roleInfo = ROLE_META[user.rol_id] || ROLE_META[1];

  useEffect(() => {
    let active = true;
    function refreshNotices() {
      api("/notificaciones")
        .then((rows) => {
          if (active && Array.isArray(rows)) {
            setUnread(rows.filter((n) => !n.leida_en).length);
          }
        })
        .catch(() => {});
    }
    refreshNotices();
    window.addEventListener("itt-notifications-updated", refreshNotices);
    return () => {
      active = false;
      window.removeEventListener("itt-notifications-updated", refreshNotices);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!menu) return;
    const links = sidebar.current.querySelectorAll("a,button");
    links[0]?.focus();
    function keydown(e) {
      if (e.key === "Escape") setMenu(false);
      if (e.key !== "Tab") return;
      if (e.shiftKey && document.activeElement === links[0]) {
        e.preventDefault();
        links[links.length - 1].focus();
      }
      if (!e.shiftKey && document.activeElement === links[links.length - 1]) {
        e.preventDefault();
        links[0].focus();
      }
    }
    const onResize = () => {
      if (window.innerWidth > 800) setMenu(false);
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("keydown", keydown);
    const trigger = opener.current;
    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", keydown);
      trigger?.focus();
    };
  }, [menu]);

  const primaryLinks = [
    ["/dashboard", "Resumen", LayoutDashboard],
    [
      "/mis-incidencias",
      user.rol_id === 2 ? "Mi bandeja" : "Incidencias",
      ClipboardList,
    ],
    ["/mapa", "Mapa del campus", MapPin],
    ["/notificaciones", "Notificaciones", Bell],
  ];

  const adminLinks = admin
    ? [
        ["/reportes", "Reportes", ChartNoAxesColumn],
        ["/catalogos", "Catálogos y QR", Settings],
        ["/administracion", "Usuarios", Users],
        ["/auditoria", "Auditoría", ShieldCheck],
      ]
    : [];

  const currentSection = location.pathname.startsWith("/incidencias/")
    ? "Detalle de incidencia"
    : SECTION_TITLES[location.pathname] || "Infraestructura";

  async function logout() {
    if (!window.confirm("¿Quieres cerrar tu sesión?")) return;
    setLogoutError("");
    try {
      await post("/sesion/cerrar");
      onLogout();
    } catch (e) {
      setLogoutError(e.message);
    }
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#contenido">
        Ir al contenido
      </a>
      <aside
        id="menu-itt"
        ref={sidebar}
        className={"sidebar " + (menu ? "open" : "")}
      >
        <Link className="brand" to="/dashboard" onClick={() => setMenu(false)}>
          <img src={logo} alt="Escudo ITT" />
          <div>
            <strong>
              ITT<span>Infraestructura</span>
            </strong>
            <small>Gestión de incidencias</small>
          </div>
        </Link>
        {menu && (
          <button
            className="text-button drawer-close"
            onClick={() => setMenu(false)}
          >
            Cerrar menú
          </button>
        )}
        <nav aria-label="Navegación principal">
          <p className="nav-label">
            {admin ? "OPERACIÓN DIARIA" : "ESPACIO DE TRABAJO"}
          </p>
          {primaryLinks.map(([url, label, Icon]) => (
            <NavLink key={url} to={url} onClick={() => setMenu(false)}>
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
          {adminLinks.length > 0 && (
            <>
              <p className="nav-label">GESTIÓN Y ANÁLISIS</p>
              {adminLinks.map(([url, label, Icon]) => (
                <NavLink key={url} to={url} onClick={() => setMenu(false)}>
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile">
            <span className="avatar" aria-hidden="true">
              {user.nombre
                .split(" ")
                .slice(0, 2)
                .map((x) => x[0])
                .join("")}
            </span>
            <div>
              <strong>{user.nombre}</strong>
              <small>{roleInfo.shortRole} · {user.identificador}</small>
            </div>
          </div>
          <button className="sidebar-logout" type="button" onClick={logout}>
            <LogOut size={17} aria-hidden="true" />
            Cerrar sesión
          </button>
          <ErrorBox message={logoutError} />
        </div>
      </aside>
      {menu && (
        <button
          className="menu-scrim"
          onClick={() => setMenu(false)}
          tabIndex={-1}
          aria-label="Cerrar panel de navegación"
        />
      )}
      <div className="workspace" inert={menu}>
        <header className="topbar">
          <div className="row topbar-crumb">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMenu(!menu)}
              ref={opener}
              aria-controls="menu-itt"
              aria-expanded={menu}
              aria-label="Abrir menú"
            >
              <Menu size={22} />
            </button>
            <span>ITT</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong>{currentSection}</strong>
          </div>
          <div className="topbar-tools">
            <span className={"role-pill r-" + user.rol_id}>
              {roleInfo.badge}
            </span>
            {unread > 0 && (
              <Link
                className="unread-pill"
                to="/notificaciones"
                aria-label={`${unread} notificaciones sin leer`}
              >
                <Bell size={15} aria-hidden="true" />
                <span>{unread} sin leer</span>
              </Link>
            )}
            <ThemePicker />
            <span className="top-date">
              {new Date().toLocaleDateString("es-MX", {
                timeZone: "America/Mexico_City",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
        </header>
        <main id="contenido" className="main-content">
          <Routes>
            <Route path="/dashboard" element={<Dashboard user={user} />} />
            <Route
              path="/mis-incidencias"
              element={<Incidents user={user} />}
            />
            <Route
              path="/nueva-incidencia"
              element={<NewIncident key={user.id} userId={user.id} />}
            />
            <Route path="/incidencias/:id" element={<Detail user={user} />} />
            <Route path="/mapa" element={<CampusMap />} />
            <Route path="/notificaciones" element={<Notifications />} />
            <Route
              path="/reportes"
              element={admin ? <Reports /> : <Navigate to="/dashboard" />}
            />
            <Route
              path="/administracion"
              element={admin ? <Accounts /> : <Navigate to="/dashboard" />}
            />
            <Route
              path="/catalogos"
              element={admin ? <Catalogs /> : <Navigate to="/dashboard" />}
            />
            <Route
              path="/auditoria"
              element={admin ? <Audit /> : <Navigate to="/dashboard" />}
            />
            <Route
              path="*"
              element={
                <Navigate
                  to={
                    new URLSearchParams(location.search).has("qr")
                      ? "/nueva-incidencia" + location.search
                      : "/dashboard"
                  }
                  replace
                />
              }
            />
          </Routes>
          <footer className="page-footer">
            <span>ITT · Gestión de infraestructura</span>
            <span>Fechas en horario del centro de México</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
