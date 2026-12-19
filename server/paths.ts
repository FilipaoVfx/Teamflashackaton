import path from "node:path";

/** Directorio de datos JSON y fotos subidas: ./data (o DATA_DIR si se define). */
export const DATA_DIR = process.env.DATA_DIR || path.resolve("data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
