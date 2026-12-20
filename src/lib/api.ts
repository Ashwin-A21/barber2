import type { Reservation, ReservationStatus, StudioConfig } from '../types';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'barber_admin_token_v1';

export function getAdminToken(): string {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminToken(token: string): void {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAdminToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function checkApiHealth(): Promise<{
  ok: boolean;
  dbConfigured?: boolean;
  authRequired?: boolean;
}> {
  try {
    return await request('/health');
  } catch {
    return { ok: false };
  }
}

export async function fetchBootstrap(): Promise<{
  config: StudioConfig | null;
  reservations: Reservation[];
  authRequired: boolean;
}> {
  return request('/bootstrap');
}

export async function loginAdmin(passcode: string): Promise<{ ok: boolean; token: string }> {
  const data = await request<{ ok: boolean; token: string }>('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
  setAdminToken(data.token);
  return data;
}

export async function pushStudioConfig(config: StudioConfig): Promise<void> {
  await request('/config', {
    method: 'PUT',
    body: JSON.stringify(config),
  });
}

export async function saveReservationApi(reservation: Reservation): Promise<Reservation> {
  return request<Reservation>('/reservations', {
    method: 'POST',
    body: JSON.stringify(reservation),
  });
}

export async function updateReservationStatusApi(
  id: string,
  status: ReservationStatus,
  adminNote?: string,
): Promise<Reservation> {
  return request<Reservation>(`/reservations/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, adminNote }),
  });
}

export async function cancelReservationApi(id: string): Promise<void> {
  await request(`/reservations/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
  });
}

export async function deleteReservationApi(id: string): Promise<void> {
  await request(`/reservations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function subscribeNewsletterApi(email: string): Promise<void> {
  await request('/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}
