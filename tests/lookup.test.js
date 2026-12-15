import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import billingHandler from '../api/billing-total.js'
import logsHandler from '../api/subscription-logs.js'
import { lookup } from '../server/lookup.js'

const query = { msisdn: '254700000001', offerCode: '001039337142' }
const logs = '/api/subscription-logs'
const billing = '/api/billing-total'

async function request(url, response, input = query) {
  const req = Object.assign(Readable.from([JSON.stringify(input)]), {
    url, method: 'POST', headers: { 'content-type': 'application/json' },
  })
  return invoke(lookup, req, response)
}

async function invoke(handler, req, response) {
  const result = {}
  await handler(req, {
    writeHead(status, headers) {
      result.status = status
      assert.equal(headers['Cache-Control'], 'no-store')
    },
    end(body) { result.body = JSON.parse(body) },
  }, async upstream => {
    result.upstream = upstream
    return response
  })
  return result
}

test('both Vercel functions accept parsed dashboard requests', async () => {
  const log = { ip: '192.0.2.1', agent: 'Test' }
  const total = { amount: 5, amountXTransactions: 15, transactionCount: 3 }
  const req = { method: 'POST', headers: { 'content-type': 'application/json' }, body: query }
  const subscription = await invoke(logsHandler, { ...req, url: logs }, Response.json({ logs: [log] }))
  const charges = await invoke(billingHandler, { ...req, url: billing + '?source=test' }, Response.json(total))
  assert.equal(subscription.status, 200)
  assert.deepEqual(subscription.body, log)
  assert.equal(charges.status, 200)
  assert.deepEqual(charges.body, total)
})

test('Vercel rejects malformed, oversized and invalid requests before calling either service', async () => {
  const req = { method: 'POST', url: logs, headers: { 'content-type': 'application/json' } }
  for (const [request, expected] of [
    [{ ...req, get body() { throw new SyntaxError() } }, 400],
    [{ ...req, body: { ...query, padding: 'a'.repeat(1024) } }, 413],
    [{ ...req, body: { ...query, offerCode: 'unknown' } }, 400],
    [{ ...req, method: 'GET' }, 405],
  ]) {
    const { status, upstream } = await invoke(logsHandler, request)
    assert.equal(status, expected)
    assert.equal(upstream, undefined)
  }
})

test('POST uses lowercase offercode and returns only the first IP and user agent', async () => {
  const first = { ip: '192.0.2.1', agent: 'First' }
  const { status, upstream, body } = await request(logs, Response.json({ logs: [
    { ...first, extra: 'excluded' }, { ip: '192.0.2.2', agent: 'Second' },
  ] }))
  assert.equal(status, 200)
  assert.equal(upstream.url, 'https://sub.zohari.tech/internal/v2/subscription-logs')
  assert.equal(upstream.method, 'POST')
  assert.deepEqual(await upstream.json(), { offercode: query.offerCode, msisdn: query.msisdn })
  assert.deepEqual(body, first)
})

test('billing sends the same subscriber and offer in the GET query and form body', async () => {
  const input = { msisdn: '707038251548', offerCode: '001039336500' }
  const data = { amount: 5, amountXTransactions: 90, transactionCount: 18 }
  const { status, upstream, body } = await request(billing, Response.json(data), input)
  assert.equal(status, 200)
  assert.equal(upstream.url.href, 'http://37.27.99.190:8080/public/v2/subscriber/billing-total?msisdn=707038251548&offerCode=001039336500')
  assert.equal(upstream.method, 'GET')
  assert.equal(upstream.headers['Content-Type'], 'application/x-www-form-urlencoded')
  assert.equal(upstream.body, upstream.url.searchParams.toString())
  assert.equal(upstream.headers['Content-Length'], Buffer.byteLength(upstream.body))
  assert.deepEqual(body, data)
})

test('zero charges and no transactions remain a valid record', async () => {
  const data = { amount: 0, amountXTransactions: 0, transactionCount: 0 }
  const { body, upstream } = await request(billing, Response.json(data))
  assert.equal(upstream.body, 'msisdn=254700000001&offerCode=001039337142')
  assert.deepEqual(body, data)
})

test('only billing maps a 404 to an empty result', async () => {
  const missing = await request(billing, new Response('Not found', { status: 404 }))
  assert.equal(missing.status, 200)
  assert.equal(missing.body, null)
  assert.equal((await request(logs, new Response(null, { status: 404 }))).status, 502)
  assert.equal((await request(billing, new Response(null, { status: 503 }))).status, 502)
})

test('empty responses are distinct from upstream errors', async () => {
  for (const [path, response] of [[logs, Response.json({ logs: [] })], [billing, new Response(null, { status: 204 })]]) {
    const { status, body } = await request(path, response)
    assert.equal(status, 200)
    assert.equal(body, null)
  }
  for (const [path, response] of [[logs, Response.json({})], [billing, Response.json({code: 200})], [logs, new Response('unavailable', {status: 503})]]) {
    const { status, body } = await request(path, response)
    assert.equal(status, 502)
    assert.equal(body, null)
  }
})

test('malformed numbers and unknown offers never reach upstream', async () => {
  for (const input of [{ ...query, msisdn: '123a' }, { ...query, msisdn: '' }, { ...query, offerCode: '1' }]) {
    const { status, upstream } = await request(logs, null, input)
    assert.equal(status, 400)
    assert.equal(upstream, undefined)
  }
})
