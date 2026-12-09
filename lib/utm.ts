export interface UtmAttribution {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  utm_term: string;
  landingPath: string;
  capturedAt: number;
}

export const UTM_STORAGE_KEY = "cofoundue_utm_attribution";
export const UTM_SYNCED_PREFIX = "cofoundue_utm_synced:";
export const UTM_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 días

const MAX_PARAM_LEN = 64;
const MAX_PATH_LEN = 120;
const SAFE_PARAM_REGEX = /^[a-zA-Z0-9._-]+$/;

export function sanitizeUtmValue(raw: string | null | undefined, maxLen = MAX_PARAM_LEN): string {
  if (!raw) return "";
  const trimmed = raw.trim().slice(0, maxLen);
  if (!trimmed || !SAFE_PARAM_REGEX.test(trimmed)) return "";
  return trimmed;
}

export function sanitizeLandingPath(rawPath: string | null | undefined): string {
  if (!rawPath || typeof rawPath !== "string") return "/";
  const trimmed = rawPath.trim().split("?")[0].split("#")[0];
  if (!trimmed.startsWith("/")) return "/";
  return trimmed.slice(0, MAX_PATH_LEN) || "/";
}

/**
 * Extrae parámetros UTM válidos de una cadena de búsqueda (`window.location.search`).
 * Devuelve null si la URL no contiene ningún `utm_source` válido.
 */
export function extractUtmFromSearch(search: string, pathname = "/", now = Date.now()): UtmAttribution | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const utm_source = sanitizeUtmValue(params.get("utm_source"));
  if (!utm_source) return null;

  return {
    utm_source,
    utm_medium: sanitizeUtmValue(params.get("utm_medium")),
    utm_campaign: sanitizeUtmValue(params.get("utm_campaign")),
    utm_content: sanitizeUtmValue(params.get("utm_content")),
    utm_term: sanitizeUtmValue(params.get("utm_term")),
    landingPath: sanitizeLandingPath(pathname),
    capturedAt: now,
  };
}

function isValidStoredAttribution(data: unknown, now = Date.now()): data is UtmAttribution {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.utm_source !== "string" || !SAFE_PARAM_REGEX.test(obj.utm_source)) return false;
  if (typeof obj.capturedAt !== "number" || !Number.isFinite(obj.capturedAt)) return false;
  if (now - obj.capturedAt > UTM_TTL_MS || obj.capturedAt > now + 60_000) return false;
  return true;
}

/**
 * Lee la atribución UTM vigente desde localStorage (descartando registros expirados >30 días).
 */
export function getStoredUtmAttribution(now = Date.now()): UtmAttribution | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidStoredAttribution(parsed, now)) {
      window.localStorage.removeItem(UTM_STORAGE_KEY);
      return null;
    }
    return {
      utm_source: sanitizeUtmValue(parsed.utm_source),
      utm_medium: sanitizeUtmValue(parsed.utm_medium),
      utm_campaign: sanitizeUtmValue(parsed.utm_campaign),
      utm_content: sanitizeUtmValue(parsed.utm_content),
      utm_term: sanitizeUtmValue(parsed.utm_term),
      landingPath: sanitizeLandingPath(parsed.landingPath),
      capturedAt: parsed.capturedAt,
    };
  } catch {
    return null;
  }
}

/**
 * Captura los UTM presentes en la URL actual y los persiste en localStorage.
 * Si la URL actual no trae `utm_source`, conserva la atribución previa vigente.
 */
export function captureUtmFromCurrentUrl(now = Date.now()): UtmAttribution | null {
  if (typeof window === "undefined") return null;
  const extracted = extractUtmFromSearch(window.location.search, window.location.pathname, now);
  if (extracted) {
    try {
      window.localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(extracted));
    } catch {
      // Silenciar si localStorage está bloqueado (modo privado estricto)
    }
    return extracted;
  }
  return getStoredUtmAttribution(now);
}

/**
 * Devuelve el campus sugerido por la atribución UTM vigente para preseleccionar en `/perfil`.
 */
export function getSuggestedCampusFromUtm(): "Valencia" | "Alameda" | null {
  const stored = getStoredUtmAttribution();
  if (!stored) return null;
  const src = stored.utm_source.toLowerCase();
  if (src.includes("alameda")) return "Alameda";
  if (src.includes("turia") || src.includes("valencia")) return "Valencia";
  return null;
}

export function clearUtmSyncFlag(uid: string): void {
  if (typeof window === "undefined" || !uid) return;
  try {
    window.localStorage.removeItem(`${UTM_SYNCED_PREFIX}${uid}`);
    window.localStorage.removeItem(UTM_STORAGE_KEY);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

/**
 * Construye el payload seguro para escribir en `acquisition_events/{uid}`.
 */
export function buildAcquisitionPayload(uid: string, fallbackPath = "/") {
  const stored = getStoredUtmAttribution();
  return {
    uid,
    utm_source: stored?.utm_source || "direct",
    utm_medium: stored?.utm_medium || "",
    utm_campaign: stored?.utm_campaign || "",
    utm_content: stored?.utm_content || "",
    utm_term: stored?.utm_term || "",
    landingPath: stored?.landingPath || sanitizeLandingPath(fallbackPath),
  };
}
