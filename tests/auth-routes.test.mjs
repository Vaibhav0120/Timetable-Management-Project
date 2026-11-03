import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { setTimeout as delay } from "node:timers/promises"
import { test } from "node:test"

test("production auth routes protect schedules and accept public callbacks", { timeout: 30_000 }, async (t) => {
  const port = 3782
  const origin = `http://127.0.0.1:${port}`
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "ignore", "pipe"],
  })
  let errors = ""
  server.stderr.setEncoding("utf8").on("data", (chunk) => { errors += chunk })
  t.after(() => server.kill())

  const request = (path) => fetch(origin + path, {
    redirect: "manual",
    signal: AbortSignal.timeout(3000),
  })

  for (let attempt = 0; attempt < 80; attempt++) {
    if (server.exitCode !== null) assert.fail(errors || "Next.js exited during startup")
    try {
      await request("/login")
      break
    } catch (error) {
      if (attempt === 79) throw error
      await delay(200)
    }
  }

  for (const path of ["/login", "/signup", "/forgot-password", "/reset-password", "/privacy"]) {
    const response = await request(path)
    assert.equal(response.status, 200, path)
    await response.body.cancel()
  }

  for (const [path, target] of [
    ["/", "/login"],
    ["/timetable/123?code=sensitive", "/login"],
    ["/auth/callback", "/login?error=auth_failed"],
    ["/auth/callback?type=recovery", "/forgot-password?error=auth_failed"],
  ]) {
    const response = await request(path)
    assert.equal(response.status, 307, path)
    const redirect = new URL(response.headers.get("location"), origin)
    assert.equal(redirect.pathname + redirect.search, target, path)
    assert.match(response.headers.get("cache-control"), /no-store/)
    await response.body.cancel()
  }
})
