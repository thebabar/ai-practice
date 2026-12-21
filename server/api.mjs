// Runs the Vercel-style handlers in api/ as a plain Node server (used on C2).
// Apache serves dist/ and proxies /api/* here. Binds to localhost only.
// Secrets (CLERK_SECRET_KEY, ANTHROPIC_API_KEY) come from the environment:
// on C2, pm2 starts this with `node --env-file=...` (see ops/ecosystem.config.cjs).

import http from 'node:http'
import verifyKey from '../api/verify-key.js'
import chatUser from '../api/chat-user.js'
import chatPro from '../api/chat-pro.js'

const HOST = process.env.HOST || '127.0.0.1'
const PORT = Number(process.env.PORT || 3020)
const MAX_BODY = 1024 * 1024 // 1 MB, matches Apache LimitRequestBody

const routes = {
  '/api/verify-key': verifyKey,
  '/api/chat-user': chatUser,
  '/api/chat-pro': chatPro,
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let tooLarge = false
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY) tooLarge = true
      else chunks.push(chunk)
    })
    req.on('end', () => (tooLarge ? reject(httpError(413, 'Request body too large')) : resolve(Buffer.concat(chunks).toString('utf8'))))
    req.on('error', reject)
  })
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status })
}

// Same helpers Vercel adds to the Node response object.
function addVercelHelpers(res) {
  res.status = (code) => {
    res.statusCode = code
    return res
  }
  res.json = (obj) => {
    if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify(obj))
    return res
  }
  return res
}

const server = http.createServer(async (req, res) => {
  addVercelHelpers(res)
  const path = (req.url || '/').split('?')[0]

  if (path === '/api/healthz') return res.status(200).json({ ok: true })

  const handler = routes[path]
  if (!handler) return res.status(404).json({ error: 'Not found' })

  try {
    const raw = await readBody(req)
    // Vercel parses JSON bodies and rejects malformed ones with 400.
    const isJson = (req.headers['content-type'] || '').includes('application/json')
    if (isJson && raw) {
      try {
        req.body = JSON.parse(raw)
      } catch {
        return res.status(400).json({ error: 'Invalid JSON body' })
      }
    } else {
      req.body = raw || undefined
    }
    await handler(req, res)
  } catch (err) {
    const status = err.status || 500
    if (status === 500) console.error(`[api] ${req.method} ${path}:`, err)
    if (!res.headersSent) res.status(status).json({ error: status === 500 ? 'Internal error' : err.message })
    else res.end()
  }
})

// Chat streams can run up to 60 s (Vercel maxDuration); allow a margin.
server.requestTimeout = 120_000
server.listen(PORT, HOST, () => console.log(`[api] listening on http://${HOST}:${PORT}`))
