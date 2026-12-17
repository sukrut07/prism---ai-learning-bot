export interface Notebook {id: string; title: string}
export class ApiError extends Error {
  constructor(public status: number, message: string, public details: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}
export async function api<T = unknown>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const form = data instanceof FormData;
  const response = await fetch('/api' + path, {
    method, credentials: 'same-origin',
    headers: {
      'X-Time-Zone': Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      ...(data && !form ? {'Content-Type': 'application/json'} : {}),
    },
    body: form ? data : JSON.stringify(data)
  }).catch(() => {
    throw new ApiError(0, 'Cannot reach PRISM. Check your connection and the API server.', null);
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const detail = result.detail;
    const field = Array.isArray(detail) ? detail[0] : undefined;
    const message = typeof detail === 'string' ? detail : field?.msg
      ? [field.loc?.at(-1),field.msg].filter(Boolean).join(' · ')
      : response.status >= 500 ? 'The API is unavailable. Check the server and try again.'
      : 'Request failed. Check your input and try again.';
    throw new ApiError(response.status, message, detail);
  }
  if (response.status === 204) return undefined as T;
  return response.json().catch(() => {
    throw new ApiError(502, 'Expected a JSON response from the API. Check the server and proxy.', null);
  });
}
