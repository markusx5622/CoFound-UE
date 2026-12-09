"use client";

import { useEffect } from "react";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import {
  buildAcquisitionPayload,
  captureUtmFromCurrentUrl,
  UTM_SYNCED_PREFIX,
} from "@/lib/utm";

async function syncAcquisitionEventForUser(uid: string): Promise<void> {
  if (typeof window === "undefined" || !uid) return;

  const syncedKey = `${UTM_SYNCED_PREFIX}${uid}`;
  try {
    if (window.localStorage.getItem(syncedKey) === "1") return;
  } catch {
    // Continuar aunque localStorage no esté disponible
  }

  const basePayload = buildAcquisitionPayload(uid, window.location.pathname);

  try {
    await setDoc(doc(db, "acquisition_events", uid), {
      ...basePayload,
      createdAt: serverTimestamp(),
    });
    try {
      window.localStorage.setItem(syncedKey, "1");
    } catch {
      // Ignorar
    }
  } catch (error: unknown) {
    // Si el documento ya existía (allow update: if false devuelve permission-denied),
    // marcamos igualmente como sincronizado para evitar reintentos en futuras cargas.
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
    if (code === "permission-denied") {
      try {
        window.localStorage.setItem(syncedKey, "1");
      } catch {
        // Ignorar
      }
    }
  }
}

/**
 * Captura parámetros UTM al entrar en cualquier página pública y los persiste
 * en Firestore (`acquisition_events/{uid}`) en cuanto el usuario autentica su correo.
 */
export default function UtmTracker() {
  const { user, loading } = useAuth();

  useEffect(() => {
    captureUtmFromCurrentUrl();
  }, []);

  useEffect(() => {
    if (loading || !user || !user.emailVerified) return;
    captureUtmFromCurrentUrl();
    void syncAcquisitionEventForUser(user.uid);
  }, [user, loading]);

  return null;
}
