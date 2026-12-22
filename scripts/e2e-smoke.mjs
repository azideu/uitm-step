import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer()
    srv.unref()
    srv.on('error', reject)
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address()
      const port = typeof addr === 'object' && addr ? addr.port : 0
      srv.close((err) => (err ? reject(err) : resolve(port)))
    })
  })
}

async function waitForHealth(baseUrl, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs
  let lastError = null
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/health`)
      if (res.status === 200) {
        return res
      }
      lastError = new Error(`Unexpected status ${res.status}`)
    } catch (err) {
      lastError = err
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(
    `Server failed to become healthy within ${timeoutMs}ms: ${lastError}`,
  )
}

function assertSecurityHeaders(res, routeLabel) {
  assert.equal(
    res.headers.get('x-content-type-options'),
    'nosniff',
    `${routeLabel}: missing X-Content-Type-Options: nosniff`,
  )
  assert.equal(
    res.headers.get('x-frame-options'),
    'DENY',
    `${routeLabel}: missing X-Frame-Options: DENY`,
  )
  assert.equal(
    res.headers.get('referrer-policy'),
    'strict-origin-when-cross-origin',
    `${routeLabel}: missing Referrer-Policy`,
  )
  assert.ok(
    res.headers.get('content-security-policy'),
    `${routeLabel}: missing Content-Security-Policy`,
  )
}

async function main() {
  const port = await getFreePort()
  const tempDataDir = await fs.mkdtemp(
    path.join(os.tmpdir(), 'uitm-step-e2e-'),
  )
  const baseUrl = `http://127.0.0.1:${port}`

  let serverLogs = ''
  const child = spawn(process.execPath, ['server.mjs'], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      PORT: String(port),
      SESSION_SECRET: 'e2e-smoke-secret-key-at-least-32-chars',
      PGLITE_DATA_DIR: tempDataDir,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  child.stdout.on('data', (chunk) => {
    serverLogs += chunk.toString()
  })
  child.stderr.on('data', (chunk) => {
    serverLogs += chunk.toString()
  })

  try {
    // 1. Health endpoint & DB bootstrap check
    const healthRes = await waitForHealth(baseUrl)
    assertSecurityHeaders(healthRes, '/api/health')
    const healthJson = await healthRes.json()
    assert.equal(healthJson.status, 'ok')
    assert.equal(healthJson.db, 'connected')
    assert.ok(healthJson.timestamp)

    // 2. Core SSR routes
    const homeRes = await fetch(`${baseUrl}/`)
    assert.equal(homeRes.status, 200, 'GET / should return 200')
    assertSecurityHeaders(homeRes, '/')
    const homeHtml = await homeRes.text()
    assert.match(homeHtml, /UiTM STEP/, 'GET / should render UiTM STEP')

    const marketRes = await fetch(`${baseUrl}/marketplace`)
    assert.equal(marketRes.status, 200, 'GET /marketplace should return 200')
    assertSecurityHeaders(marketRes, '/marketplace')
    const marketHtml = await marketRes.text()
    assert.match(marketHtml, /Marketplace|Web Development Fixes/i)

    const guidesRes = await fetch(`${baseUrl}/guides`)
    assert.equal(guidesRes.status, 200, 'GET /guides should return 200')
    const guidesHtml = await guidesRes.text()
    assert.match(guidesHtml, /Student Seller &amp; Buyer Guides|Guides/i)

    const pricingRes = await fetch(`${baseUrl}/guides/pricing`)
    assert.equal(pricingRes.status, 200, 'GET /guides/pricing should return 200')
    const pricingHtml = await pricingRes.text()
    assert.match(pricingHtml, /Pricing 101/)

    for (const authRoute of [
      '/login',
      '/register',
      '/verify-email',
      '/forgot-password',
    ]) {
      const res = await fetch(`${baseUrl}${authRoute}`)
      assert.equal(res.status, 200, `GET ${authRoute} should return 200`)
      assertSecurityHeaders(res, authRoute)
    }

    // 3. Protected onboarding route redirects unauthenticated visitor to /login
    const completeRegRes = await fetch(`${baseUrl}/complete-registration`, {
      redirect: 'manual',
    })
    assert.ok(
      completeRegRes.status === 302 || completeRegRes.status === 307,
      `GET /complete-registration should redirect (got ${completeRegRes.status})`,
    )
    assert.match(completeRegRes.headers.get('location') || '', /\/login/)

    // 4. Static asset serving
    const assetRes = await fetch(`${baseUrl}/images/STEP.svg`)
    assert.equal(assetRes.status, 200, 'GET /images/STEP.svg should return 200')
    assertSecurityHeaders(assetRes, '/images/STEP.svg')
    assert.match(assetRes.headers.get('content-type') || '', /image\/svg\+xml/)

    // 5. Path traversal defense
    const traversalRes = await fetch(`${baseUrl}/..%2Fpackage.json`)
    assert.ok(
      [400, 403, 404].includes(traversalRes.status),
      `Path traversal should be blocked (got ${traversalRes.status})`,
    )
    const traversalBody = await traversalRes.text()
    assert.doesNotMatch(traversalBody, /"dependencies"/)

    // 6. Oversized request body guard (413)
    const oversizedStatus = await new Promise((resolve, reject) => {
      const req = http.request(
        `${baseUrl}/api/health`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': String(11 * 1024 * 1024),
          },
        },
        (res) => {
          res.resume()
          res.on('end', () => resolve(res.statusCode))
        },
      )
      req.on('error', reject)
      req.end('{}')
    })
    assert.equal(
      oversizedStatus,
      413,
      `Oversized Content-Length should return 413 (got ${oversizedStatus})`,
    )

    // 7. Unknown route renders clean not-found page (never 500)
    const notFoundRes = await fetch(`${baseUrl}/definitely-not-a-real-route`)
    assert.ok(
      notFoundRes.status === 404 || notFoundRes.status === 200,
      `Unknown route should not 500 (got ${notFoundRes.status})`,
    )
    const notFoundHtml = await notFoundRes.text()
    assert.match(notFoundHtml, /Notice not found|not found/i)

    console.log('[e2e-smoke] all production HTTP checks passed')
  } catch (err) {
    console.error('[e2e-smoke] FAILED:', err)
    if (serverLogs) {
      console.error('--- server logs ---\n' + serverLogs)
    }
    process.exitCode = 1
  } finally {
    if (!child.killed) {
      child.kill('SIGTERM')
      await new Promise((resolve) => {
        const t = setTimeout(() => {
          child.kill('SIGKILL')
          resolve()
        }, 3000)
        child.once('exit', () => {
          clearTimeout(t)
          resolve()
        })
      })
    }
    await fs.rm(tempDataDir, { recursive: true, force: true })
  }
}

await main()
