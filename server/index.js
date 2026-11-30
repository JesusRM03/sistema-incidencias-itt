import { app } from "./app.js";
import { sincronizarCatalogoInicial } from "./campus-catalog.js";

try {
  const sync = await sincronizarCatalogoInicial();
  if (sync && (sync.edificiosCreados || sync.espaciosCreados)) {
    console.log(
      `Catálogo ITT actualizado al iniciar (+${sync.edificiosCreados} edificios, +${sync.espaciosCreados} espacios).`,
    );
  }
} catch (error) {
  console.warn("Aviso al verificar catálogo inicial:", error.message);
}

const port = Number(process.env.PORT || 3001);
// La apertura a la red local es explícita y sólo debe usarse en una red privada.
const host = process.env.BIND_HOST || "127.0.0.1";
const server = app.listen(port, host, () => {
  console.log(`API ITT escuchando en ${host}:${server.address().port}`);
  if (host === "0.0.0.0")
    console.log("Demostración LAN: abre APP_ORIGIN en el celular conectado a la misma red.");
});
