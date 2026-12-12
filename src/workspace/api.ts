export interface Notebook {id: string; title: string}
export async function api<T = unknown>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const form = data instanceof FormData;
  const response = await fetch('/api' + path, {
    method, credentials: 'same-origin',
    headers: data && !form ? {'Content-Type': 'application/json'} : {},
    body: form ? data : JSON.stringify(data)
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw Object.assign(new Error(typeof result.detail === 'string' ? result.detail : 'Request failed. Check your input and try again.'), {status:response.status});
  }
  return response.json();
}
