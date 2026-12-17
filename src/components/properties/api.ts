import type { PropertySaveInput, PropertyListResponse, PropertyRecord } from "@/lib/properties";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: init?.body ? { "Content-Type": "application/json", ...init.headers } : init?.headers,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error ?? `Request failed (${response.status}).`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export function fetchProperties(params: Record<string, string | number>, signal?: AbortSignal) {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  return request<PropertyListResponse>(`/api/properties?${qs}`, { signal });
}

export function createProperty(property: PropertySaveInput) {
  return request<PropertyRecord>("/api/properties", { method: "POST", body: JSON.stringify(property) });
}

export function updateProperty(id: string, patch: Record<string, unknown>) {
  return request<PropertyRecord>(`/api/properties/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
}

export function deleteProperty(id: string) {
  return request<void>(`/api/properties/${id}`, { method: "DELETE" });
}
