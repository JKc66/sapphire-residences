const endpoint = import.meta.env.VITE_LEAD_ENDPOINT?.trim();

export async function submitInterest(
  { name, phone },
  { signal, url = endpoint, fetcher = globalThis.fetch, delay = globalThis.setTimeout } = {}
) {
  if (!url) {
    await new Promise((resolve) => delay(resolve, 450));
    return { ok: true, demo: true };
  }

  const response = await fetcher(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, phone }),
    signal,
  });

  if (!response.ok) throw new Error(`Lead submission failed with ${response.status}`);
  return { ok: true, demo: false };
}
