/*
 * Minimal client for the Izzy UI registry HTTP API (see PRO.md §3).
 * Error messages are written for humans and never contain the license key.
 */
import type { Tier } from './registry.js'

export interface RegistryIndexItem {
  name: string
  tier: Tier
  description: string
  deps: string[]
}

export interface RegistryIndex {
  version: string
  items: RegistryIndexItem[]
}

export interface RegistryFile {
  path: string
  target: 'views' | 'js'
  content: string
}

export interface ProItemPayload {
  name: string
  version: string
  tier: 'pro'
  /** `folders` when templates sit in a folder per family (`select/option.edge`). */
  layout?: 'folders'
  deps: string[]
  files: RegistryFile[]
}

export interface VerifyResult {
  ok: true
  user: { email: string; githubUsername?: string | null; fullName?: string | null }
  license: { status: string; expiresAt: string | null }
}

export type RegistryErrorCode =
  | 'E_IZZY_UNAUTHORIZED'
  | 'E_IZZY_NOT_FOUND'
  | 'E_IZZY_RATE_LIMITED'
  | 'E_IZZY_NETWORK'
  | 'E_IZZY_HTTP'
  | 'E_IZZY_INVALID_RESPONSE'

export class RegistryError extends Error {
  constructor(
    message: string,
    public code: RegistryErrorCode,
    public status?: number
  ) {
    super(message)
    this.name = 'RegistryError'
  }
}

export type FetchLike = typeof fetch

export class RegistryClient {
  readonly baseUrl: string

  constructor(
    baseUrl: string,
    private options: { key?: string; fetch?: FetchLike; timeoutMs?: number } = {}
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, '')
  }

  async index(): Promise<RegistryIndex> {
    const body = await this.#request('/api/v1/registry/index.json', { method: 'GET' }, false)
    if (!body || !Array.isArray(body.items)) {
      throw new RegistryError(
        `Unexpected response from ${this.baseUrl} (registry index)`,
        'E_IZZY_INVALID_RESPONSE'
      )
    }
    return body
  }

  async proItem(name: string): Promise<ProItemPayload> {
    const path = `/api/v1/registry/pro/${encodeURIComponent(name)}.json?layout=folders`
    const body = await this.#request(path, { method: 'GET' }, true, name)
    if (!body || body.name !== name || !Array.isArray(body.files) || !Array.isArray(body.deps)) {
      throw new RegistryError(
        `Unexpected response from ${this.baseUrl} for Pro component "${name}"`,
        'E_IZZY_INVALID_RESPONSE'
      )
    }
    if (body.layout !== 'folders') {
      throw new RegistryError(
        `${this.baseUrl} sent "${name}" in the old one-file-per-part layout, which this version of ` +
          `Izzy UI no longer installs. Try again later, or use @izzyjs/ui 0.2.`,
        'E_IZZY_INVALID_RESPONSE'
      )
    }
    return body
  }

  async verify(token: string): Promise<VerifyResult> {
    const body = await this.#request(
      '/api/v1/auth/verify',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token }),
      },
      false
    )
    if (!body || body.ok !== true || !body.user) {
      throw new RegistryError(
        `Unexpected response from ${this.baseUrl} (auth verify)`,
        'E_IZZY_INVALID_RESPONSE'
      )
    }
    return body
  }

  async #request(path: string, init: RequestInit, authenticated: boolean, item?: string) {
    const doFetch = this.options.fetch ?? globalThis.fetch
    const headers: Record<string, string> = {
      accept: 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    }
    if (authenticated && this.options.key) headers.authorization = `Bearer ${this.options.key}`

    let response: Response
    try {
      response = await doFetch(`${this.baseUrl}${path}`, {
        ...init,
        headers,
        signal: AbortSignal.timeout(this.options.timeoutMs ?? 15_000),
      })
    } catch (error) {
      const cause = (error as any)?.cause?.code ?? (error as Error)?.name ?? 'unknown error'
      throw new RegistryError(
        `Could not reach the Izzy UI registry at ${this.baseUrl} (${cause}). Check your connection or the registryUrl setting.`,
        'E_IZZY_NETWORK'
      )
    }

    let body: any = null
    try {
      body = await response.json()
    } catch {}
    const detail = body && typeof body.error === 'string' ? `: ${this.#scrub(body.error)}` : ''

    if (response.ok) {
      if (body === null) {
        throw new RegistryError(
          `Invalid JSON returned by ${this.baseUrl}${path}`,
          'E_IZZY_INVALID_RESPONSE'
        )
      }
      return body
    }
    if (response.status === 401 || response.status === 403) {
      throw new RegistryError(
        `The registry rejected your license key${detail}. It may be invalid, revoked or expired.`,
        'E_IZZY_UNAUTHORIZED',
        response.status
      )
    }
    if (response.status === 404) {
      throw new RegistryError(
        item
          ? `Pro component "${item}" was not found in the registry${detail}`
          : `Not found: ${path}${detail}`,
        'E_IZZY_NOT_FOUND',
        404
      )
    }
    if (response.status === 429) {
      throw new RegistryError(
        'Too many requests to the Izzy UI registry. Wait a minute and try again.',
        'E_IZZY_RATE_LIMITED',
        429
      )
    }
    throw new RegistryError(
      `The Izzy UI registry answered HTTP ${response.status}${detail}`,
      'E_IZZY_HTTP',
      response.status
    )
  }

  /** Server messages are echoed, but never with the key in them. */
  #scrub(message: string) {
    const key = this.options.key
    return key ? message.split(key).join('[redacted]') : message
  }
}
