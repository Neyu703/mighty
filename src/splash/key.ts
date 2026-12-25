import { DB_NAME } from "../config/app";

/** localStorage entry the inlined script reads; the database is not readable early enough. */
export const SPLASH_KEY = `${DB_NAME}:splash`;
