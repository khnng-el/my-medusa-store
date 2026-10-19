import { test, expect, Page, BrowserContext } from "@playwright/test"
import { appendFileSync } from "node:fs"
import { createDecipheriv } from "node:crypto"
const config = JSON.parse(process.env.AI_BROWSER_TEST_CONFIG!)
const path = `${config.origin}/vn/assistant`
const control = async (action = "counts") => {
  const r = await fetch(`${config.controlUrl}/${action}`, {
    method: action === "counts" ? "GET" : "POST",
    signal: AbortSignal.timeout(10000),
    headers: { authorization: `Bearer ${config.controlToken}` },
  })
  if (!r.ok) throw new Error("UI_TEST_CONTROL_FAILED")
  return r.json()
}
async function login(context: BrowserContext) {
  await context.addCookies([
    { name: "_medusa_jwt", value: config.owner, url: config.origin, httpOnly: true, sameSite: "Lax" },
  ])
}
async function open(page: Page) {
  await page.goto(path)
  await page.getByRole("button", { name: "Bắt đầu trò chuyện" }).click()
  await expect(page.getByLabel("Nhu cầu của bạn")).toBeEnabled()
}
async function send(page: Page, message: string, rev: number) {
  await page.getByLabel("Nhu cầu của bạn").fill(message)
  await page.getByRole("button", { name: "Gửi", exact: true }).click()
  await expect(page.getByText(`Lượt ${rev}/60`, { exact: false })).toBeVisible({ timeout: 20000 })
  await expect(page.getByLabel("Nhu cầu của bạn")).toBeEnabled()
}
test.afterEach(async ({}, info) => {
  appendFileSync(
    `${config.output}/browser-cases.jsonl`,
    JSON.stringify({
      case: info.title,
      status: info.status,
      retry: info.retry,
      level: "Chrome-Next-Medusa-PG-Python-scripted",
    }) + "\n",
  )
})
test("assistant starts without a catalog seed in dev", async ({ page }) => {
  await page.goto(path)
  await expect(page.getByRole("heading", { name: "Trợ lý mua sắm" })).toBeVisible()
  await expect(page.getByText("Đăng nhập để quản lý sở thích.", { exact: false })).toBeVisible()
})
test("search, follow-up, comparison, policy and current cards with escaped sources", async ({ page }) => {
  await open(page)
  await send(page, "tìm áo cotton size M", 1)
  await expect(page.getByTestId("product-card")).toHaveCount(1)
  await expect(
    page.getByLabel("Dữ liệu đã đọc lại từ Medusa").getByText("Tổng cho 2: 500000 VND", { exact: true }),
  ).toBeVisible()
  await send(page, "tiếp theo với nhu cầu cũ", 2)
  await expect(page.getByTestId("product-card")).toHaveCount(1)
  await send(page, "so sánh các áo", 3)
  await expect(page.getByTestId("product-card")).toHaveCount(2)
  await expect(
    page.getByLabel("Dữ liệu đã đọc lại từ Medusa").getByText("Chưa xác định tình trạng hàng", { exact: false }),
  ).toBeVisible()
  await send(page, "đổi trả thế nào", 4)
  await expect(page.getByText("Nguồn returns · v1 · Minh họa", { exact: true })).toBeVisible()
  expect(await page.locator("script").filter({ hasText: "window.uiInjected=1" }).count()).toBe(0)
  expect(await page.evaluate(() => Boolean((window as unknown as { uiInjected?: boolean }).uiInjected))).toBe(false)
  await expect(page.locator('a[href^="javascript:"], a[href^="https://evil.test"]')).toHaveCount(0)
  await page.screenshot({ path: `${config.output}/chat-desktop.png`, fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: `${config.output}/chat-mobile.png`, fullPage: true })
})
test("reload and delete keep a single durable history and clear pending storage", async ({ page }) => {
  await open(page)
  await send(page, "tìm áo cotton size M", 1)
  await page.reload()
  await expect(page.getByLabel("Lịch sử trò chuyện").getByText("tìm áo cotton size M", { exact: true })).toBeVisible()
  await expect(page.getByText("Lượt 1/60", { exact: false })).toBeVisible()
  page.on("dialog", (d) => d.accept())
  await page.getByRole("button", { name: "Xóa phiên", exact: true }).click()
  await expect(page.getByRole("button", { name: "Bắt đầu trò chuyện" })).toBeVisible()
  expect(await page.evaluate(() => sessionStorage.getItem("ai-ui-pending-v1"))).toBe(null)
  expect((await page.context().cookies()).some((c) => c.name === "_ai_ui_session")).toBe(false)
})
test("lost action response recovers same request after reload without another model call", async ({ page }) => {
  await open(page)
  let dropped = false
  await page.route(path, async (route) => {
    if (route.request().method() === "POST" && route.request().postData()?.includes("tìm áo") && !dropped) {
      dropped = true
      await route.fetch()
      await route.abort("failed")
    } else await route.continue()
  })
  await page.getByLabel("Nhu cầu của bạn").fill("tìm áo cotton size M")
  await page.getByRole("button", { name: "Gửi", exact: true }).click()
  await expect(page.getByText("UI_NETWORK", { exact: true })).toBeVisible({ timeout: 20000 })
  const pending = await page.evaluate(() => sessionStorage.getItem("ai-ui-pending-v1"))
  expect(Boolean(pending)).toBe(true)
  const counts = await control()
  await page.reload()
  expect(await page.evaluate(() => sessionStorage.getItem("ai-ui-pending-v1"))).toBe(pending)
  await page.getByRole("button", { name: "Thử lại cùng lượt" }).click()
  await expect(page.getByText("Đã lấy lại kết quả đã lưu; không tạo lượt mới.", { exact: true })).toBeVisible()
  expect(await control()).toEqual(counts)
  await expect(page.getByLabel("Lịch sử trò chuyện").getByText("tìm áo cotton size M", { exact: true })).toHaveCount(1)
})
test("slow, empty, failed retry and raw HTML remain controlled", async ({ page }) => {
  await open(page)
  await page.getByLabel("Nhu cầu của bạn").fill("chờ xử lý")
  await page.getByRole("button", { name: "Gửi", exact: true }).click()
  await expect(page.getByText("Đang xử lý…", { exact: true })).toBeVisible()
  await expect(page.getByLabel("Nhu cầu của bạn")).toBeDisabled()
  await expect(page.getByText("Lượt 1/60", { exact: false })).toBeVisible({ timeout: 20000 })
  await send(page, "không tìm thấy", 2)
  await expect(page.getByText("Không có sản phẩm để hiển thị cho lượt này.")).toBeVisible()
  await send(page, "kiểm tra html", 3)
  await expect(
    page
      .getByLabel("Lịch sử trò chuyện")
      .getByText('<img src=x onerror="window.uiInjected=1"> javascript:alert(1) https://evil.test', { exact: true }),
  ).toBeVisible()
  await expect(page.getByLabel("Lịch sử trò chuyện").locator("img,script,a")).toHaveCount(0)
  await page.getByLabel("Nhu cầu của bạn").fill("lỗi thử nghiệm")
  await page.getByRole("button", { name: "Gửi", exact: true }).click()
  await expect(page.getByText("upstream", { exact: true })).toBeVisible({ timeout: 20000 })
  const counts = await control()
  await page.getByRole("button", { name: "Thử lại cùng lượt" }).click()
  await expect(page.getByText("TURN_TERMINAL", { exact: true })).toBeVisible()
  expect(await control()).toEqual(counts)
  await expect(page.getByRole("button", { name: "Thử lại cùng lượt" })).toBeDisabled()
  page.on("dialog", (d) => d.accept())
  await page.getByRole("button", { name: "Bỏ lượt lỗi" }).click()
  await expect(page.getByLabel("Nhu cầu của bạn")).toBeDisabled()
  await page.getByRole("button", { name: "Tải lại phiên" }).click()
  await expect(page.getByLabel("Nhu cầu của bạn")).toBeEnabled()
})
test("lost initial action body offers reload and recovers the issued cookie without another session", async ({
  page,
}) => {
  await page.goto(path)
  await page.route(path, async (route) => {
    if (route.request().method() !== "POST") return route.continue()
    await route.fetch()
    await route.abort("failed")
  })
  await page.getByRole("button", { name: "Bắt đầu trò chuyện" }).click()
  await expect(page.getByRole("alert").filter({ hasText: "UI_NETWORK" })).toBeVisible()
  const beforeReload = await control()
  await page.unroute(path)
  await page.getByRole("button", { name: "Tải lại trang" }).click()
  // route.fetch delivers Set-Cookie before dropping the action body. Reload
  // must read that issued session instead of creating a second one.
  await expect(page.getByLabel("Nhu cầu của bạn")).toBeEnabled()
  expect(await control()).toEqual(beforeReload)
})
test("customer opt-in/edit/disable/delete, reload and CAS conflict", async ({ page, context }) => {
  await login(context)
  await page.goto(path)
  await expect(page.getByRole("button", { name: "Bật và lưu sở thích" })).toBeDisabled()
  await page.getByRole("checkbox", { name: "M", exact: true }).check()
  await page.getByRole("checkbox", { name: "Tôi đồng ý lưu sở thích", exact: false }).check()
  await page.getByRole("button", { name: "Bật và lưu sở thích" }).click()
  await expect(page.getByTestId("preference-state")).toContainText("Đang bật")
  await page.reload()
  await expect(page.getByRole("checkbox", { name: "M", exact: true })).toBeChecked()
  const other = await context.newPage()
  await other.goto(path)
  await page.getByRole("checkbox", { name: "Xanh dương", exact: true }).check()
  await page.getByRole("button", { name: "Lưu thay đổi" }).click()
  await expect(page.getByText("Đã cập nhật sở thích.", { exact: true })).toBeVisible()
  await other.getByRole("checkbox", { name: "Đỏ", exact: true }).check()
  await other.getByRole("button", { name: "Lưu thay đổi" }).click()
  await expect(other.getByRole("alert").filter({ hasText: "MEMORY_CONFLICT" })).toBeVisible()
  await other.getByRole("button", { name: "Tải lại sở thích" }).click()
  await expect(other.getByRole("checkbox", { name: "Xanh dương", exact: true })).toBeChecked()
  await page.screenshot({ path: `${config.output}/preferences-desktop.png`, fullPage: true })
  await page.getByRole("button", { name: "Tắt ghi nhớ" }).click()
  await expect(page.getByTestId("preference-state")).toContainText("Đang tắt")
  await page.getByRole("checkbox", { name: "Tôi đồng ý lưu sở thích", exact: false }).check()
  await page.getByRole("button", { name: "Bật và lưu sở thích" }).click()
  await expect(page.getByTestId("preference-state")).toContainText("Đang bật")
  page.on("dialog", (d) => d.accept())
  await page.getByRole("button", { name: "Xóa sở thích" }).click()
  await expect(page.getByTestId("preference-state")).toContainText("Đang tắt")
  await page.reload()
  await expect(page.getByRole("checkbox", { name: "M", exact: true })).not.toBeChecked()
  await other.close()
})
test("customer identity change and server expiry require explicit new session", async ({ page, context }) => {
  await open(page)
  await login(context)
  await page.reload()
  await expect(page.getByText("UI_SESSION_INVALID", { exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Bắt đầu trò chuyện" })).toHaveCount(0)
  page.on("dialog", (d) => d.accept())
  await page.getByRole("button", { name: "Bỏ liên kết phiên cũ" }).click()
  await page.getByRole("button", { name: "Bắt đầu trò chuyện" }).click()
  await expect(page.getByLabel("Nhu cầu của bạn")).toBeEnabled()
  await control("expire")
  await page.getByRole("button", { name: "Tải lại phiên" }).click()
  await expect(page.getByText("SESSION_EXPIRED", { exact: true })).toBeVisible()
  await expect(page.getByLabel("Nhu cầu của bạn")).toBeDisabled()
  await page.getByRole("button", { name: "Bỏ liên kết phiên cũ" }).click()
  await expect(page.getByRole("button", { name: "Bắt đầu trò chuyện" })).toBeVisible()
})
test("DOM, action/RSC responses and storage contain no private credentials or memory subject", async ({
  page,
  context,
}) => {
  await login(context)
  const bodies: string[] = []
  page.on("response", async (response) => {
    if (response.url() === path) {
      try {
        bodies.push(await response.text())
      } catch {}
    }
  })
  await open(page)
  await send(page, "tìm áo cotton size M", 1)
  await page.reload()
  const data = await page.evaluate(() => ({
    html: document.documentElement.outerHTML,
    local: Object.entries(localStorage),
    session: Object.entries(sessionStorage),
    cookies: document.cookie,
  }))
  const cookie = (await context.cookies()).find((c) => c.name === "_ai_ui_session")!
  // Decode only the owned fixture cookie in this Node test process. Never save
  // the capability or raw responses as an artifact.
  const bytes = new Uint8Array(Buffer.from(cookie.value, "base64url"))
  const decipher = createDecipheriv(
    "aes-256-gcm",
    new Uint8Array(Buffer.from(config.cookieKey, "hex")),
    bytes.subarray(0, 12),
  )
  decipher.setAAD(new Uint8Array(Buffer.from("medusa-ai-ui-session-v1")))
  decipher.setAuthTag(bytes.subarray(12, 28))
  const capability = JSON.parse(
    Buffer.concat([new Uint8Array(decipher.update(bytes.subarray(28))), new Uint8Array(decipher.final())]).toString(),
  ).capability
  const secrets = [config.owner, config.cookieKey, config.controlToken, cookie.value, capability]
  const diagnostic = secrets.flatMap((secret, index) =>
    [data.html, JSON.stringify(bodies)].flatMap((raw, part) => {
      const at = raw.indexOf(secret)
      if (at < 0) return []
      let context = raw.slice(Math.max(0, at - 100), at + secret.length + 100)
      for (const s of secrets) context = context.split(s).join("[redacted]")
      context = context.replace(/[A-Za-z0-9_-]{32,}/g, "[redacted-id]")
      return [{ category: index, part, context }]
    }),
  )
  appendFileSync(`${config.output}/browser-privacy-diagnostic.jsonl`, JSON.stringify({ diagnostic }) + "\n")
  const checks = [
    config.owner,
    config.cookieKey,
    config.controlToken,
    "aipref_",
    "x-ai-session-capability",
    "shopping-memory-v1",
    cookie.value,
    "Bearer ",
    capability,
  ].map((denied, index) => ({
    category: index,
    dom: JSON.stringify(data).includes(denied),
    rsc: JSON.stringify(bodies).includes(denied),
  }))
  appendFileSync(`${config.output}/browser-privacy.jsonl`, JSON.stringify({ checks }) + "\n")
  for (const check of checks) expect(check.dom || check.rsc, `private category ${check.category}`).toBe(false)
  expect(cookie.httpOnly).toBe(true)
  expect(cookie.sameSite).toBe("Strict")
  expect(cookie.secure).toBe(false) // Owned HTTP test only; production requires HTTPS/Secure.
})
test("foreign and absent Origin cannot create sessions through server actions", async ({ page }) => {
  await page.goto(path)
  let action = ""
  page.on("request", (request) => {
    if (request.method() === "POST" && request.headers()["next-action"]) action = request.headers()["next-action"]
  })
  await page.getByRole("button", { name: "Bắt đầu trò chuyện" }).click()
  await expect(page.getByLabel("Nhu cầu của bạn")).toBeEnabled()
  const before = await control()
  expect(Boolean(action)).toBe(true)
  for (const origin of ["https://evil.test", ""]) {
    const r = await fetch(path, {
      method: "POST",
      headers: {
        "next-action": action,
        "content-type": "text/plain;charset=UTF-8",
        ...(origin ? { Origin: origin } : {}),
      },
      body: JSON.stringify(["vn"]),
    })
    const text = await r.text()
    expect(r.status >= 400 || text.includes("UI_ORIGIN_DENIED")).toBe(true)
  }
  expect(await control()).toEqual(before)
})
