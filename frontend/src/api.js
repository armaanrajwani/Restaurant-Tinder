const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export async function api(path, { token, method = 'GET', body, signal } = {}) {
  const response = await fetch(base + path, {
    method,
    signal,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const detail = data?.detail;
    const message = typeof detail === 'string' ? detail : detail?.[0]?.msg;
    throw Object.assign(new Error(message || 'The server could not complete this request.'), { status: response.status });
  }
  return data;
}

export function readLocal(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`dishr-${key}`)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function storeLocal(key, value) {
  localStorage.setItem(`dishr-${key}`, JSON.stringify(value));
}
