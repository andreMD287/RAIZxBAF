"use client";

import { useEffect, useState } from "react";

/** Una sola lectura por visita, compartida por todo lo que muestra pesos. */
let pending: Promise<number | null> | null = null;

function loadRate(): Promise<number | null> {
  pending ??= fetch("/api/tasa")
    .then((response) => (response.ok ? response.json() : null))
    .then((body: { copPerUsd?: number } | null) => body?.copPerUsd ?? null)
    .catch(() => null);
  return pending;
}

/**
 * Pesos colombianos por dólar según la TRM de hoy, o null mientras se lee o si
 * no está disponible. Quien la usa muestra el equivalente solo cuando existe.
 */
export function useCopRate(): number | null {
  const [rate, setRate] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    loadRate().then((value) => {
      if (active) setRate(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return rate;
}
