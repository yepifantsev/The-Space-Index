import type { JsonGuard } from './json-guards.ts'

const USER_AGENT =
  'The-Space-Index/0.0 (+https://github.com)'

const RETRYABLE_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504])

export interface FetchOptions {
  timeoutMs?: number
  headers?: Record<string, string>
  retryCount?: number
  retryDelayMs?: number
}

interface InternalFetchOptions extends FetchOptions {
  accept?: string
}

async function wait(milliseconds: number): Promise<void> {
  if (milliseconds > 0) await new Promise<void>((resolve) => setTimeout(resolve, milliseconds))
}

async function fetchWithRetry<T>(
  url: string,
  {
    timeoutMs = 20000,
    headers = {},
    accept = 'application/json',
    retryCount = 2,
    retryDelayMs = 250,
  }: InternalFetchOptions = {},
  parseResponse: (res: Response) => Promise<T>,
): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt <= retryCount; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: accept, ...headers },
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!res.ok) {
        const error = new Error(`HTTP ${res.status} ${res.statusText} for ${url}`)
        if (RETRYABLE_STATUS_CODES.has(res.status) && attempt < retryCount) {
          lastError = error
          await wait(retryDelayMs * (2 ** attempt))
          continue
        }
        throw error
      }
      return await parseResponse(res)
    } catch (error) {
      lastError = error
      if (attempt < retryCount) {
        await wait(retryDelayMs * (2 ** attempt))
        continue
      }
    }
  }
  const message = lastError instanceof Error ? lastError.message : String(lastError)
  throw new Error(`Request failed for ${url}: ${message}`, { cause: lastError })
}

/**
 * Fetch a URL and parse it as JSON, with a timeout and a descriptive error.
 */
export async function fetchJson<T>(
  url: string,
  guard: JsonGuard<T>,
  { timeoutMs = 20000, headers = {}, retryCount = 2, retryDelayMs = 250 }: FetchOptions = {},
): Promise<T> {
  return fetchWithRetry<T>(
    url,
    { timeoutMs, headers, accept: 'application/json', retryCount, retryDelayMs },
    async (res) => {
      const payload: unknown = await res.json()
      if (!guard(payload)) throw new TypeError(`Unexpected JSON payload for ${url}`)
      return payload
    },
  )
}

export async function fetchText(
  url: string,
  { timeoutMs = 20000, headers = {}, retryCount = 2, retryDelayMs = 250 }: FetchOptions = {},
): Promise<string> {
  return fetchWithRetry<string>(
    url,
    { timeoutMs, headers, accept: 'text/html', retryCount, retryDelayMs },
    (res) => res.text(),
  )
}
