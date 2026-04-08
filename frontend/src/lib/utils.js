import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const SESSION_KEY = "buycar_session_id";
const UTM_KEY = "buycar_utm_data";

export function getVisitorSessionId() {
  if (typeof window === "undefined") return "";
  const existing = window.localStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const generated = `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem(SESSION_KEY, generated);
  return generated;
}

export function getAttributionData() {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const utm = {
    utm_source: params.get("utm_source") || "",
    utm_medium: params.get("utm_medium") || "",
    utm_campaign: params.get("utm_campaign") || "",
    utm_content: params.get("utm_content") || "",
    utm_term: params.get("utm_term") || "",
  };
  const hasUtm = Object.values(utm).some(Boolean);
  if (hasUtm) {
    window.localStorage.setItem(UTM_KEY, JSON.stringify(utm));
    return utm;
  }
  try {
    const stored = window.localStorage.getItem(UTM_KEY);
    return stored ? JSON.parse(stored) : utm;
  } catch {
    return utm;
  }
}

export function buildLeadPayload(base = {}) {
  if (typeof window === "undefined") return base;
  return {
    ...base,
    session_id: getVisitorSessionId(),
    landing_page: `${window.location.pathname}${window.location.search}`,
    referrer: document.referrer || "",
    ...getAttributionData(),
  };
}

export async function trackVisitorEvent(apiBase, payload) {
  if (typeof window === "undefined" || !apiBase) return;
  const fullPayload = {
    session_id: getVisitorSessionId(),
    page: `${window.location.pathname}${window.location.search}`,
    referrer: document.referrer || "",
    ...getAttributionData(),
    ...payload,
  };
  try {
    await fetch(`${apiBase}/visitor-events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fullPayload),
      keepalive: true,
    });
  } catch {
  }
}
