import path from "node:path";

/** Where uploaded images live. Defaults to ./uploads; set UPLOAD_DIR to point at a mounted volume. */
export const UPLOAD_DIR = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.join(process.cwd(), "uploads");
