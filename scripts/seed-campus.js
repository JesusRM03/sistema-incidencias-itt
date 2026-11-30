import { existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile(".env");

const { pool, transaction } = await import("../server/db.js");
const { asegurarCatalogoCampus } = await import("../server/campus-catalog.js");

try {
  const resultado = await transaction(
    (c) => asegurarCatalogoCampus(c, { seedBaseCatalogs: true }),
    "catalogos",
  );
  if (resultado.omitido) {
    console.log(
      "Catálogo omitido: primero crea una cuenta administrativa (npm run db:bootstrap).",
    );
  } else {
    console.log(
      `Catálogo ITT sincronizado: +${resultado.edificiosCreados} edificios, +${resultado.espaciosCreados} espacios, ${resultado.coordenadasActualizadas} coordenadas ajustadas, +${resultado.qrsEmitidos} códigos QR.`,
    );
  }
} finally {
  await pool.end();
}
