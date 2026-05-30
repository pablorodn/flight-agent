import { getEnv } from "../../config/env.js";

export function buildHeaders(): Record<string, string> {
  const env = getEnv();
  return {
    Authorization: `Bearer ${env.DUFFEL_ACCESS_TOKEN}`,
    "Duffel-Version": env.DUFFEL_API_VERSION,
    Accept: "application/json",
    "Content-Type": "application/json",
    "Accept-Encoding": "gzip",
  };
}

export async function duffelFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const env = getEnv();
  const url = `${env.DUFFEL_BASE_URL}${path}`;
  const headers = buildHeaders();

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(
      `Duffel API error: ${response.status} ${response.statusText}`
    );
  }

  const json = (await response.json()) as { data: T };
  return json.data;
}
