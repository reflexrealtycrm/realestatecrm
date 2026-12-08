import type { ContactInput, ContactListResponse, ContactRecord } from "@/lib/contacts";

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

export function fetchContacts(params: Record<string, string | number>, signal?: AbortSignal) {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  return request<ContactListResponse>(`/api/contacts?${qs}`, { signal });
}

export function createContact(contact: ContactInput) {
  return request<ContactRecord>("/api/contacts", { method: "POST", body: JSON.stringify(contact) });
}

export function updateContact(id: string, contact: ContactInput) {
  return request<ContactRecord>(`/api/contacts/${id}`, { method: "PATCH", body: JSON.stringify({ contact }) });
}

export function removeContact(id: string) {
  return request<null>(`/api/contacts/${id}`, { method: "DELETE" });
}
