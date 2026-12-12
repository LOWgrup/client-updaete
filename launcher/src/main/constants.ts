/**
 * Azure-App (Client-ID) für den Microsoft-Login.
 * Anleitung zum Erstellen: README → "Microsoft-Login einrichten".
 * For testing it can be overridden with the LOW_MS_CLIENT_ID environment variable.
 */
export const MS_CLIENT_ID = process.env.LOW_MS_CLIENT_ID ?? process.env.EZCLIENT_MS_CLIENT_ID ?? '2b594d19-f5df-470e-94db-6a95be4ef2e9';

/**
 * Standard-Cosmetics-Server des fertigen Launchers (eigener Cloudflare Worker, README → Tutorial 2).
 * Leer = keiner; Spieler können ihn auch in den Einstellungen eintragen.
 */
export const API_URL = '';

/** Cosmetics-Server auf dem eigenen PC (start-backend.bat) – nimmt der Launcher beim Entwickeln. */
export const LOCAL_API_URL = 'http://127.0.0.1:8777';
