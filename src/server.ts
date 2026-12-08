import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLISHED_SHEET_BASE =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vS4T9NneH0_lTmSJKOGjxGtqe9Rc9kBV7JPeDpReCalCUbSgS-_nLCfZFjqeF2cWwm4A2YrbWhKodHG';

const BIENESTOMETRO_APPS_SCRIPT_URL = (
  process.env.BIENESTOMETRO_APPS_SCRIPT_URL || ''
).trim();

const VALID_ARCHETYPES = new Set([
  'LA AGOTADA',
  'LA DESCONECTADA',
  'EN PAUSA',
  'EN RECONSTRUCCIÓN',
  'FLORECIENDO',
]);

// Registro en memoria de la sesión del servidor mientras el CSV publicado de Google Sheets actualiza su caché
const sessionSubmittedEmails = new Set<string>();

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function computeArchetypeFromScore(score: number): string {
  if (score <= 8) return 'LA AGOTADA';
  if (score <= 11) return 'LA DESCONECTADA';
  if (score <= 14) return 'EN PAUSA';
  if (score <= 18) return 'EN RECONSTRUCCIÓN';
  return 'FLORECIENDO';
}

function parseCsvRows(csvText: string): string[][] {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell.trim() !== ''));
}

async function findBienestometroSheetCsvUrl(): Promise<string | null> {
  try {
    const pubHtmlRes = await fetch(`${PUBLISHED_SHEET_BASE}/pubhtml?_ts=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!pubHtmlRes.ok) return null;
    const html = await pubHtmlRes.text();

    const regex = /items\.push\(\{[^}]*name:\s*"([^"]+)"[^}]*gid:\s*"([0-9]+)"/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(html)) !== null) {
      const sheetName = normalizeKey(match[1]).replace(/[\s_-]+/g, '');
      const gid = match[2];
      if (sheetName === 'bienestometro') {
        return `${PUBLISHED_SHEET_BASE}/pub?gid=${gid}&single=true&output=csv`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function isEmailAlreadyInBienestometroSheet(
  normalizedEmail: string
): Promise<boolean> {
  if (sessionSubmittedEmails.has(normalizedEmail)) {
    return true;
  }

  try {
    const csvUrl = await findBienestometroSheetCsvUrl();
    if (!csvUrl) return false;

    const separator = csvUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${csvUrl}${separator}_ts=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return false;

    const csvText = await res.text();
    const rows = parseCsvRows(csvText);
    if (rows.length < 2) return false;

    const headers = rows[0].map((h) => normalizeKey(h));
    const emailIdx = headers.findIndex(
      (h) => h.includes('email') || h.includes('correo') || h.includes('mail')
    );

    for (const row of rows.slice(1)) {
      if (emailIdx >= 0) {
        const cell = (row[emailIdx] ?? '').trim().toLowerCase();
        if (cell === normalizedEmail) {
          sessionSubmittedEmails.add(normalizedEmail);
          return true;
        }
      } else {
        for (const cell of row) {
          if (cell.trim().toLowerCase() === normalizedEmail) {
            sessionSubmittedEmails.add(normalizedEmail);
            return true;
          }
        }
      }
    }
    return false;
  } catch {
    return false;
  }
}

function isAllowedAppsScriptUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'script.google.com' &&
      parsed.pathname.startsWith('/macros/s/')
    );
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '256kb' }));

  app.get('/api/bienestometro/check', async (req, res) => {
    const rawEmail = typeof req.query.email === 'string' ? req.query.email : '';
    const normalizedEmail = rawEmail.trim().toLowerCase();

    if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
      res.status(400).json({ error: 'Correo electrónico inválido.' });
      return;
    }

    const alreadySubmitted = await isEmailAlreadyInBienestometroSheet(normalizedEmail);
    res.json({ alreadySubmitted });
  });

  app.post('/api/bienestometro/submit', async (req, res) => {
    const body = req.body as {
      nombre?: unknown;
      email?: unknown;
      puntaje?: unknown;
      arquetipo?: unknown;
    };

    const nombre =
      typeof body.nombre === 'string' ? body.nombre.trim().slice(0, 120) : '';
    const email =
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase().slice(0, 180)
        : '';
    const puntaje =
      typeof body.puntaje === 'number' && Number.isFinite(body.puntaje)
        ? Math.round(body.puntaje)
        : NaN;

    if (nombre.length < 2) {
      res.status(400).json({ error: 'Ingresa un nombre válido.' });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
      return;
    }

    if (!Number.isInteger(puntaje) || puntaje < 5 || puntaje > 25) {
      res.status(400).json({ error: 'Puntaje de evaluación inválido.' });
      return;
    }

    const computedArchetype = computeArchetypeFromScore(puntaje);
    const submittedArchetype =
      typeof body.arquetipo === 'string' && VALID_ARCHETYPES.has(body.arquetipo.trim())
        ? body.arquetipo.trim()
        : computedArchetype;

    const arquetipo =
      submittedArchetype === computedArchetype ? submittedArchetype : computedArchetype;

    const alreadySubmitted = await isEmailAlreadyInBienestometroSheet(email);
    if (alreadySubmitted) {
      res.json({ ok: true, alreadySubmitted: true, forwarded: false });
      return;
    }

    let forwarded = false;
    if (BIENESTOMETRO_APPS_SCRIPT_URL) {
      if (!isAllowedAppsScriptUrl(BIENESTOMETRO_APPS_SCRIPT_URL)) {
        console.error(
          '[Bienestometro] BIENESTOMETRO_APPS_SCRIPT_URL tiene un formato no permitido.'
        );
        res.status(500).json({
          error:
            'La configuración del endpoint de Google Apps Script no es válida en el servidor.',
        });
        return;
      }

      try {
        const scriptRes = await fetch(BIENESTOMETRO_APPS_SCRIPT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'follow',
          body: JSON.stringify({
            nombre,
            email,
            puntaje,
            arquetipo,
            sheet: 'Bienestometro',
          }),
        });

        if (!scriptRes.ok) {
          res.status(502).json({
            error:
              'No pudimos registrar tu respuesta en Google Sheets en este momento. Intenta nuevamente.',
          });
          return;
        }
        forwarded = true;
      } catch (error) {
        console.error('[Bienestometro] Error enviando a Google Apps Script:', error);
        res.status(502).json({
          error:
            'Hubo un problema al conectar con el servicio de envío de correo. Intenta nuevamente.',
        });
        return;
      }
    } else {
      console.warn(
        '[Bienestometro] BIENESTOMETRO_APPS_SCRIPT_URL no configurada; la respuesta quedó validada sin envío externo hasta configurar el Web App de Google Apps Script.'
      );
    }

    sessionSubmittedEmails.add(email);
    // Nunca devolver puntaje ni arquetipo en la respuesta al cliente
    res.json({ ok: true, alreadySubmitted: false, forwarded });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kichi BAZAR server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
