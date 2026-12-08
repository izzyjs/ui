/*
 * Storage of the Izzy UI Pro license key used by `izzy:login`, `izzy:add` and friends.
 * The key is never printed: use `maskKey()` when something has to be shown.
 */
import { mkdir, readFile, rm, writeFile, chmod } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export const DEFAULT_REGISTRY_URL = 'https://ui.izzyjs.com'
export const PRICING_URL = 'https://ui.izzyjs.com/pricing'
export const LICENSE_KEY_PATTERN = /^izzy_pro_[0-9a-f]{32}$/

export interface StoredAuth {
  registryUrl: string
  key: string
}

export interface ResolvedKey {
  key: string
  source: 'env' | 'file'
  /** Registry the key was stored for (file only). */
  registryUrl?: string
}

type Env = Record<string, string | undefined>

/** `~/.config/izzy-ui/auth.json` (honours `XDG_CONFIG_HOME`). */
export function authFilePath(env: Env = process.env): string {
  const base = env.XDG_CONFIG_HOME || join(homedir(), '.config')
  return join(base, 'izzy-ui', 'auth.json')
}

export function isValidKeyFormat(key: string): boolean {
  return LICENSE_KEY_PATTERN.test(key)
}

/** Only the last 4 characters survive, e.g. `izzy_pro_…1a2b`. */
export function maskKey(key: string): string {
  return `izzy_pro_…${key.slice(-4)}`
}

export function normalizeRegistryUrl(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

/** `IZZY_REGISTRY_URL` > `registryUrl` from `config/izzy.ts` > default. */
export function resolveRegistryUrl(configured?: string, env: Env = process.env): string {
  return normalizeRegistryUrl(env.IZZY_REGISTRY_URL || configured || DEFAULT_REGISTRY_URL)
}

export async function readAuth(env: Env = process.env): Promise<StoredAuth | null> {
  try {
    const parsed = JSON.parse(await readFile(authFilePath(env), 'utf-8'))
    if (parsed && typeof parsed.key === 'string' && parsed.key) {
      return { key: parsed.key, registryUrl: String(parsed.registryUrl ?? DEFAULT_REGISTRY_URL) }
    }
  } catch {}
  return null
}

export async function writeAuth(auth: StoredAuth, env: Env = process.env): Promise<string> {
  const file = authFilePath(env)
  await mkdir(dirname(file), { recursive: true, mode: 0o700 })
  await writeFile(file, JSON.stringify(auth, null, 2) + '\n', { mode: 0o600 })
  await chmod(file, 0o600)
  return file
}

export async function deleteAuth(env: Env = process.env): Promise<boolean> {
  const existing = await readAuth(env)
  await rm(authFilePath(env), { force: true })
  return existing !== null
}

/** `IZZY_LICENSE_KEY` overrides the stored key (useful on CI). */
export async function resolveLicenseKey(env: Env = process.env): Promise<ResolvedKey | null> {
  const fromEnv = env.IZZY_LICENSE_KEY?.trim()
  if (fromEnv) return { key: fromEnv, source: 'env' }
  const stored = await readAuth(env)
  if (stored) return { key: stored.key, source: 'file', registryUrl: stored.registryUrl }
  return null
}
