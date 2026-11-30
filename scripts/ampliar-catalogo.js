// Called under the demo seed transaction and its named lock.
import { asegurarCatalogoCampus } from "../server/campus-catalog.js";

export async function ampliarCatalogo(c) {
  return asegurarCatalogoCampus(c, { seedBaseCatalogs: false });
}
