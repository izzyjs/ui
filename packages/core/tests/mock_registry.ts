/*
 * Tiny in-process HTTP server implementing the Izzy UI registry API (PRO.md §3) for tests.
 */
import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

export const VALID_KEY = 'izzy_pro_0123456789abcdef0123456789abcdef'
export const EXPIRED_KEY = 'izzy_pro_ffffffffffffffffffffffffffffffff'

const element = (name: string, tag: string) =>
  `import { IzzyElement, define } from '@izzyjs/ui/client/runtime'\nclass El extends IzzyElement {}\ndefine('${tag}', El)\n// ${name}\n`

export const PRO_ITEMS: Record<string, any> = {
  'calendar': {
    name: 'calendar',
    version: '0.2.0',
    tier: 'pro',
    deps: [],
    files: [
      {
        path: 'calendar.edge',
        target: 'views',
        content: '<div data-izzy="calendar"></div>\n',
      },
      {
        path: 'elements/calendar.js',
        target: 'js',
        content: element('calendar', 'izzy-x-calendar'),
      },
    ],
  },
  'date-picker': {
    name: 'date-picker',
    version: '0.2.0',
    tier: 'pro',
    deps: ['form-field', 'calendar'],
    files: [
      {
        path: 'date-picker.edge',
        target: 'views',
        content: '<div data-izzy="date-picker"></div>\n',
      },
      {
        path: 'elements/date-picker.js',
        target: 'js',
        content: element('date-picker', 'izzy-x-date-picker'),
      },
    ],
  },
  'select': {
    name: 'select',
    version: '0.2.0',
    tier: 'pro',
    deps: ['form-field'],
    files: [
      {
        path: 'select/index.edge',
        target: 'views',
        content: '<div data-izzy="select"></div>\n',
      },
      { path: 'select/option.edge', target: 'views', content: '<div role="option"></div>\n' },
      { path: 'elements/select.js', target: 'js', content: element('select', 'izzy-x-select') },
    ],
  },
  'timeline': {
    name: 'timeline',
    version: '0.2.0',
    tier: 'pro',
    deps: [],
    files: [
      { path: 'timeline/index.edge', target: 'views', content: '<ol data-izzy="timeline"></ol>\n' },
      {
        path: 'timeline/item.edge',
        target: 'views',
        content: '<li data-izzy="timeline-item"></li>\n',
      },
    ],
  },
  'stat': {
    name: 'stat',
    version: '0.2.0',
    tier: 'pro',
    deps: [],
    files: [{ path: '../../evil.edge', target: 'views', content: 'nope' }],
  },
}

export interface MockRegistry {
  url: string
  requests: { method: string; url: string; authorization?: string; body?: string }[]
  close(): Promise<void>
}

async function readBody(req: IncomingMessage) {
  let body = ''
  for await (const chunk of req) body += chunk
  return body
}

export async function startMockRegistry(
  options: { rateLimit?: boolean; legacy?: boolean } = {}
): Promise<MockRegistry> {
  const requests: MockRegistry['requests'] = []
  const server: Server = createServer(async (req, res) => {
    const body = req.method === 'POST' ? await readBody(req) : undefined
    requests.push({
      method: req.method!,
      url: req.url!,
      authorization: req.headers.authorization,
      body,
    })
    const send = (status: number, payload: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(payload))
    }
    if (options.rateLimit) return send(429, { error: 'Too many requests' })

    if (req.method === 'GET' && req.url === '/api/v1/registry/index.json') {
      return send(200, {
        version: '0.2.0',
        items: Object.values(PRO_ITEMS).map((item) => ({
          name: item.name,
          tier: 'pro',
          description: item.name,
          deps: item.deps,
        })),
      })
    }
    const pro = req.url?.match(/^\/api\/v1\/registry\/pro\/([a-z0-9-]+)\.json(\?layout=folders)?$/)
    if (req.method === 'GET' && pro) {
      if (req.headers.authorization !== `Bearer ${VALID_KEY}`) {
        // Deliberately echo the key back: the CLI must scrub it.
        const sent = req.headers.authorization?.replace(/^Bearer /, '') ?? ''
        return send(401, { error: `License key ${sent} is invalid or expired` })
      }
      const item = PRO_ITEMS[pro[1]]
      if (!item) return send(404, { error: `Unknown component "${pro[1]}"` })
      // A registry that predates the folder layout ignores the query and sends no `layout`.
      return send(200, pro[2] && !options.legacy ? { ...item, layout: 'folders' } : item)
    }
    if (req.method === 'POST' && req.url === '/api/v1/auth/verify') {
      const token = JSON.parse(body || '{}').token
      if (token !== VALID_KEY) return send(401, { error: 'Invalid license key' })
      return send(200, {
        ok: true,
        user: { email: 'dev@example.com', githubUsername: 'dev', fullName: 'Dev Example' },
        license: { status: 'active', expiresAt: '2027-12-31T00:00:00.000Z' },
      })
    }
    send(404, { error: 'Not found' })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return {
    url: `http://127.0.0.1:${port}`,
    requests,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  }
}
