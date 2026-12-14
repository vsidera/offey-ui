import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { lookup } from './lookup.js'

const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || (dev ? 5173 : 3000))
const host = process.env.HOST || '127.0.0.1'
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' }

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  if (req.url.startsWith('/api/')) return lookup(req, res)
  if (vite) return vite.middlewares(req, res)
  const path = req.url.split('?')[0]
  const file = path === '/' ? '/index.html' : path
  if (/^\/(index\.html|offey-logo\.png|assets\/[\w.-]+)$/.test(file)) {
    try {
      const data = await readFile(new URL('../dist' + file, import.meta.url))
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' })
      return res.end(data)
    } catch { /* Missing asset */ }
  }
  res.writeHead(404).end()
})

const vite = dev && await (await import('vite')).createServer({
  server: { middlewareMode: true, hmr: { server } },
})
let candidate = port
server.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error
  if (dev && !process.env.PORT && candidate < port + 10) {
    console.log(`Port ${candidate} is busy. Trying ${candidate + 1}…`)
    server.listen(++candidate, host)
    return
  }
  console.error(`Port ${candidate} is busy. Set PORT to a free port and try again.`)
  process.exit(1)
})
server.once('listening', () => {
  console.log(`Offey Media running at http://${host}:${server.address().port}`)
})
server.listen(candidate, host)
