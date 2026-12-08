import type { RequirementInput, RequirementListResponse, RequirementRecord } from "@/lib/requirements";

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
  return (response.status === 204 ? null : await response.json()) as T;
}

export function fetchRequirements(params: Record<string, string | number>, signal?: AbortSignal) {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  return request<RequirementListResponse>(`/api/requirements?${qs}`, { signal });
}

export function createRequirement(requirement: RequirementInput) {
  return request<RequirementRecord>("/api/requirements", { method: "POST", body: JSON.stringify(requirement) });
}

export function updateRequirement(id: string, requirement: RequirementInput) {
  return request<RequirementRecord>(`/api/requirements/${id}`, { method: "PATCH", body: JSON.stringify({ requirement }) });
}

/** Close as "Won" or "Dead", or pass null to reopen as Active. */
export function closeRequirement(id: string, outcome: "Won" | "Dead" | null) {
  return request<RequirementRecord>(`/api/requirements/${id}`, {
    method: "PATCH",
    body: JSON.stringify(outcome ? { close: outcome } : { reopen: true }),
  });
}

export function removeRequirement(id: string) {
  return request<null>(`/api/requirements/${id}`, { method: "DELETE" });
}
