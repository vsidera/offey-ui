import http from 'node:http'
import https from 'node:https'
import { msisdnPattern, offerCodes } from '../src/offers.js'

function firstLog(body) {
  if (!Array.isArray(body?.logs)) throw new Error('Invalid logs')
  if (!body.logs.length) return null
  const { ip, agent } = body.logs[0]
  if (typeof ip !== 'string' || typeof agent !== 'string') throw new Error('Invalid log')
  return { ip, agent }
}

function billingTotal(body) {
  if (body === null) return null
  const { amount, amountXTransactions, transactionCount } = body
  if (!Number.isFinite(amount) || !Number.isFinite(amountXTransactions) ||
      !Number.isSafeInteger(transactionCount) || transactionCount < 0) {
    throw new Error('Invalid billing response')
  }
  return { amount, amountXTransactions, transactionCount }
}

// This API uses a form body on GET, which the Fetch API disallows.
function sendBilling({ url, method, headers, body }, { signal }) {
  const transport = url.protocol === 'https:' ? https : http
  return new Promise((resolve, reject) => {
    const req = transport.request(url, { method, headers, signal }, res => {
      const status = res.statusCode
      if (status !== 200) {
        res.resume()
        resolve({ status, ok: status === 204 })
        return
      }
      resolve(new Response(res))
    })
    req.on('error', reject)
    req.end(body)
  })
}

const services = {
  '/api/subscription-logs': {
    request: ({ msisdn, offerCode }) => new Request('https://sub.zohari.tech/internal/v2/subscription-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ offercode: offerCode, msisdn }),
    }),
    send: fetch,
    parse: firstLog,
  },
  '/api/billing-total': {
    request: ({ msisdn, offerCode }) => {
      const url = new URL(process.env.BILLING_TOTAL_URL || 'http://37.27.99.190:8080/public/v2/subscriber/billing-total')
      const params = new URLSearchParams({ msisdn, offerCode })
      for (const [key, value] of params) url.searchParams.set(key, value)
      const body = params.toString()
      return {
        url, method: 'GET', body,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(body),
        },
      }
    },
    send: sendBilling,
    missingStatus: 404,
    parse: billingTotal,
  },
}

export async function lookup(req, res, send) {
  function reply(status, payload) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(payload))
  }
  const service = services[req.url.split('?')[0]]
  if (!service) return reply(404, null)
  if (req.method !== 'POST') return reply(405, null)
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415, null)
  let input
  try {
    if (Number(req.headers['content-length']) > 1024) return reply(413, null)
    // Vercel supplies parsed JSON. The standalone Node server supplies a stream.
    input = req.body
    if (input === undefined) {
      let raw = ''
      for await (const chunk of req) {
        raw += chunk
        if (Buffer.byteLength(raw) > 1024) return reply(413, null)
      }
      input = JSON.parse(raw)
    } else if (Buffer.byteLength(JSON.stringify(input)) > 1024) {
      return reply(413, null)
    }
    if (typeof input?.msisdn !== 'string' || !msisdnPattern.test(input.msisdn) || !offerCodes.includes(input.offerCode)) {
      return reply(400, null)
    }
  } catch {
    return reply(400, null)
  }
  try {
    const response = await (send ?? service.send)(service.request(input), { signal: AbortSignal.timeout(15000) })
    if (response.status === service.missingStatus) return reply(200, null)
    if (!response.ok) return reply(502, null)
    const result = response.status === 204 ? null : service.parse(await response.json())
    reply(200, result)
  } catch (error) {
    reply(error.name === 'TimeoutError' ? 504 : 502, null)
  }
}
