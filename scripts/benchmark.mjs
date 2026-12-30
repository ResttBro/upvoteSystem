#!/usr/bin/env node
/**
 * 简易只读接口压测脚本（Node 18+，无第三方依赖）
 * 用法：node scripts/benchmark.mjs [url] [durationSec] [concurrency]
 */
import http from 'node:http'

const url = new URL(process.argv[2] || 'http://localhost:8080/api/blog/list')
const durationSec = Number(process.argv[3] || 8)
const concurrency = Number(process.argv[4] || 50)

const agent = new http.Agent({ keepAlive: true, maxSockets: concurrency })

function requestOnce() {
  return new Promise((resolve) => {
    const start = process.hrtime.bigint()
    const req = http.get(
      {
        hostname: url.hostname,
        port: url.port || 80,
        path: url.pathname + url.search,
        agent,
        headers: { Accept: 'application/json' },
      },
      (res) => {
        res.resume()
        res.on('end', () => {
          const ms = Number(process.hrtime.bigint() - start) / 1e6
          resolve({ ok: res.statusCode === 200, status: res.statusCode, ms })
        })
      },
    )
    req.on('error', () => {
      const ms = Number(process.hrtime.bigint() - start) / 1e6
      resolve({ ok: false, status: 0, ms })
    })
    req.end()
  })
}

const latencies = []
const statusCounts = new Map()
let okCount = 0
let errorCount = 0
const deadline = Date.now() + durationSec * 1000

async function worker() {
  while (Date.now() < deadline) {
    const result = await requestOnce()
    latencies.push(result.ms)
    statusCounts.set(result.status, (statusCounts.get(result.status) || 0) + 1)
    if (result.ok) okCount += 1
    else errorCount += 1
  }
}

// 预热 1 秒，避免把连接建立与 JIT 预热算进结果
const warmupEnd = Date.now() + 1000
while (Date.now() < warmupEnd) await requestOnce()

const started = Date.now()
await Promise.all(Array.from({ length: concurrency }, () => worker()))
const elapsed = (Date.now() - started) / 1000

latencies.sort((a, b) => a - b)
const total = okCount + errorCount
const pct = (p) => latencies[Math.min(latencies.length - 1, Math.floor((latencies.length * p) / 100))] ?? 0

console.log(
  JSON.stringify(
    {
      url: url.href,
      durationSec: Number(elapsed.toFixed(2)),
      concurrency,
      total,
      ok: okCount,
      errors: errorCount,
      rps: Number((total / elapsed).toFixed(1)),
      latencyMs: {
        avg: Number((latencies.reduce((sum, v) => sum + v, 0) / (latencies.length || 1)).toFixed(2)),
        p50: Number(pct(50).toFixed(2)),
        p95: Number(pct(95).toFixed(2)),
        p99: Number(pct(99).toFixed(2)),
      },
      statusCodes: Object.fromEntries(statusCounts),
    },
    null,
    2,
  ),
)
agent.destroy()
