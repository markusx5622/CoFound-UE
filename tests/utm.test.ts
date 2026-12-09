// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  extractUtmFromSearch,
  sanitizeUtmValue,
  sanitizeLandingPath,
  captureUtmFromCurrentUrl,
  getStoredUtmAttribution,
  getSuggestedCampusFromUtm,
  buildAcquisitionPayload,
  UTM_STORAGE_KEY,
  UTM_TTL_MS,
} from "../lib/utm";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe("UTM Attribution Utility", () => {
  const originalWindow = globalThis.window;
  let mockLocation: { search: string; pathname: string };

  beforeEach(() => {
    const localStorage = createMemoryStorage();
    mockLocation = { search: "", pathname: "/" };
    vi.stubGlobal("window", {
      localStorage,
      location: mockLocation,
    });
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      vi.unstubAllGlobals();
    } else {
      vi.stubGlobal("window", originalWindow);
    }
  });

  it("extrae correctamente los UTM de los carteles de Turia y Alameda", () => {
    const turia = extractUtmFromSearch(
      "?utm_source=campus_turia&utm_medium=poster&utm_campaign=launch_11d",
      "/",
      1000
    );
    expect(turia).toEqual({
      utm_source: "campus_turia",
      utm_medium: "poster",
      utm_campaign: "launch_11d",
      utm_content: "",
      utm_term: "",
      landingPath: "/",
      capturedAt: 1000,
    });

    const alameda = extractUtmFromSearch(
      "?utm_source=campus_alameda&utm_medium=poster&utm_campaign=launch_11d",
      "/",
      2000
    );
    expect(alameda?.utm_source).toBe("campus_alameda");
    expect(alameda?.utm_medium).toBe("poster");
    expect(alameda?.utm_campaign).toBe("launch_11d");
  });

  it("descarta valores con caracteres inválidos y devuelve null sin utm_source", () => {
    expect(extractUtmFromSearch("?utm_medium=poster", "/")).toBeNull();
    expect(sanitizeUtmValue("<script>alert(1)</script>")).toBe("");
    expect(sanitizeUtmValue("  campus_turia  ")).toBe("campus_turia");
    expect(sanitizeLandingPath("https://evil.com")).toBe("/");
    expect(sanitizeLandingPath("/dashboard?foo=bar#hash")).toBe("/dashboard");
  });

  it("persiste en localStorage, conserva atribución previa si no hay UTM nuevo y sugiere campus", () => {
    const now = Date.now();
    mockLocation.search = "?utm_source=campus_alameda&utm_medium=poster&utm_campaign=launch_11d";
    const first = captureUtmFromCurrentUrl(now);
    expect(first?.utm_source).toBe("campus_alameda");
    expect(getSuggestedCampusFromUtm()).toBe("Alameda");

    // Navegación posterior sin query params conserva la atribución
    mockLocation.search = "";
    const persisted = captureUtmFromCurrentUrl(now + 1000);
    expect(persisted?.utm_source).toBe("campus_alameda");

    // Nuevo escaneo en Turia actualiza la atribución antes de registrarse
    mockLocation.search = "?utm_source=campus_turia&utm_medium=poster&utm_campaign=launch_11d";
    const updated = captureUtmFromCurrentUrl(now + 2000);
    expect(updated?.utm_source).toBe("campus_turia");
    expect(getSuggestedCampusFromUtm()).toBe("Valencia");
  });

  it("descarta atribuciones expiradas (>30 días)", () => {
    const now = Date.now();
    window.localStorage.setItem(
      UTM_STORAGE_KEY,
      JSON.stringify({
        utm_source: "campus_turia",
        utm_medium: "poster",
        utm_campaign: "launch_11d",
        utm_content: "",
        utm_term: "",
        landingPath: "/",
        capturedAt: now - UTM_TTL_MS - 1000,
      })
    );

    expect(getStoredUtmAttribution(now)).toBeNull();
  });

  it("construye el payload de Firestore con UTM guardado o 'direct' por defecto", () => {
    expect(buildAcquisitionPayload("uid_1", "/")).toEqual({
      uid: "uid_1",
      utm_source: "direct",
      utm_medium: "",
      utm_campaign: "",
      utm_content: "",
      utm_term: "",
      landingPath: "/",
    });

    mockLocation.search = "?utm_source=campus_alameda&utm_medium=poster&utm_campaign=launch_11d";
    captureUtmFromCurrentUrl(Date.now());
    expect(buildAcquisitionPayload("uid_2", "/dashboard")).toEqual({
      uid: "uid_2",
      utm_source: "campus_alameda",
      utm_medium: "poster",
      utm_campaign: "launch_11d",
      utm_content: "",
      utm_term: "",
      landingPath: "/",
    });
  });
});
