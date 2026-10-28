#!/usr/bin/env node
// Records the demo of docs/demo/script.md on the running store UI as a backup video for the defense: the questions are
// typed into the chat, the "Hành trình xử lý" panel is opened after each answer, and the demo ends with a test order.
// A caption at the bottom says what each step shows.
//
//   node scripts/catalog/demo-video.mjs                # questions the rules answer without the model (0 model calls)
//   node scripts/catalog/demo-video.mjs --with-model   # also question 4 (free sentence) and 7 (policy): about 2 calls
//
// Needs the demo stack (scripts/catalog/demo-ui.sh up; with CATALOG_NO_MODEL=1 a model turn fails instead of spending a
// call) and Google Chrome. Uses the storefront's Playwright (`pnpm --dir apps/storefront exec playwright install ffmpeg`
// once). Places one test order in the demo database. Output: data/catalog/demo-video/demo-<time>.webm, plus .mp4 when
// ffmpeg is on the PATH (git-ignored).
import fs from "node:fs"
import path from "node:path"
import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..")
const { chromium } = createRequire(path.join(ROOT, "apps/storefront/package.json"))("@playwright/test")
const STORE = "http://localhost:8000/us"
const withModel = process.argv.includes("--with-model")
const ledgerFile = path.join(ROOT, "ai-evals/budget/gateway-ledger.jsonl")
const ledger = () => fs.readFileSync(ledgerFile, "utf8").split("\n").filter(Boolean).length
const outDir = path.join(ROOT, "data/catalog/demo-video")
const size = { width: 1280, height: 800 }

/** A caption bar at the bottom of the page (re-added after each navigation). */
async function caption(page, text) {
  await page.evaluate((value) => {
    let bar = document.getElementById("demo-caption")
    if (!bar) {
      bar = document.createElement("div")
      bar.id = "demo-caption"
      bar.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:99999;padding:10px 18px;font:500 17px/1.4 " +
        "system-ui,sans-serif;color:#fff;background:rgba(15,23,42,.88);pointer-events:none"
      document.body.appendChild(bar)
      // Next's dev-mode badge is not part of the shop.
      const style = document.createElement("style")
      style.textContent = "nextjs-portal{display:none!important}"
      document.head.appendChild(style)
    }
    bar.textContent = value
  }, text)
}

/** Types a question (null: send what a suggestion button put in the box), waits for the answer, then opens the turn
 * trace for a moment. */
async function ask(page, text, note, { trace = true, read = 6000 } = {}) {
  await caption(page, note)
  if (text !== null) {
    const box = page.locator("#chat-message")
    await box.click()
    await box.fill("")
    await box.pressSequentially(text, { delay: 35 })
  }
  await page.getByRole("button", { name: "Gửi", exact: true }).click()
  const status = page.getByRole("status").filter({ hasText: "Đang xử lý" })
  await status.waitFor({ state: "visible", timeout: 10000 }).catch(() => {})
  await status.waitFor({ state: "hidden", timeout: 60000 })
  await page.waitForTimeout(read)
  if (trace) {
    const panel = page.getByText("Hành trình xử lý lượt vừa rồi")
    if (await panel.count()) {
      await panel.last().scrollIntoViewIfNeeded()
      await panel.last().click()
      await page.waitForTimeout(4500)
      await panel.last().click()
    }
  }
}

fs.mkdirSync(outDir, { recursive: true })
const start = ledger()
// The window must be as large as the recorded frame: headless Chrome's default window (720 px high) would cut the
// bottom of the page, where the caption is, and pad the video with grey.
const browser = await chromium.launch({ channel: "chrome", args: [`--window-size=${size.width},${size.height}`] })
const context = await browser.newContext({ viewport: size, recordVideo: { dir: outDir, size }, locale: "vi-VN" })
const page = await context.newPage()
page.setDefaultTimeout(60000)
let failed = null
try {
  await page.goto(STORE)
  await caption(page, "Cửa hàng demo trên Medusa: 240 sản phẩm thời trang có ảnh. Tồn kho là dữ liệu tổng hợp, chính sách là tài liệu demo.")
  await page.waitForTimeout(4000)
  await page.goto(`${STORE}/assistant`)
  await page.locator("#chat-message").waitFor()

  await ask(page, "áo sơ mi nam size M dưới 30 đô",
    "Câu 1. Luật đọc trọn câu hỏi nên không gọi LLM; Medusa đọc giá, size, tồn kho. Giá kèm ≈ VND theo tỷ giá demo.")
  await ask(page, "con mau xanh khong",
    "Câu 2. Hỏi tiếp, gõ không dấu: giữ điều kiện cũ (áo sơ mi nam, size M, dưới 30 USD), chỉ thêm màu xanh.")
  await ask(page, "thế còn cho nữ thì sao", "Câu 2. Đổi nam sang nữ, các điều kiện khác giữ nguyên.")
  await ask(page, "so sánh cái 1 và 2", "Câu 3. \"So sánh nhanh\" dựng từ dữ liệu Medusa: chênh giá, giống và khác nhau.")
  if (withModel) {
    await ask(page, "mình là nữ, cần một bộ đầm đi đám cưới bạn thân, kín đáo một chút, dưới 40 đô",
      "Câu 4. Câu tự do: luật nhường cho Coordinator LLM (bước tím trong Hành trình), luật phía sau vẫn chạy.")
  }
  await ask(page, "tôi cao 1m6 nặng 50kg mặc size gì", "Câu 5. Tư vấn size theo bảng size của cửa hàng.")
  const pants = page.getByLabel("Gợi ý hỏi tiếp").getByRole("button", { name: /^Quần nam/ })
  if (await pants.count()) {
    await caption(page, "Câu 5. Bấm gợi ý: số đo được nhớ ở lượt sau.")
    await pants.first().click()
    await ask(page, null, "Câu 5. Số đo được nhớ, gợi ý quần nam đúng size.")
  } else {
    await ask(page, "quần nam", "Câu 5. Số đo được nhớ, gợi ý quần nam đúng size.")
  }
  await ask(page, "giày thể thao nam", "Câu 6. Cửa hàng không bán giày: nói rõ phạm vi thay vì đưa sản phẩm na ná.")
  if (withModel) {
    await ask(page, "chính sách đổi trả thế nào", "Câu 7. Support trả lời bằng LLM, có trích nguồn chính sách demo.")
  }

  await page.goto(`${STORE}/store`)
  await caption(page, "Câu 8. Từ trang sản phẩm, hỏi trợ lý về đúng sản phẩm đang xem.")
  await page.locator('a[href*="/products/"]').first().click()
  await page.getByTestId("ask-assistant-about-product").waitFor()
  await caption(page, "Câu 8. Từ trang sản phẩm, hỏi trợ lý về đúng sản phẩm đang xem.")
  await page.waitForTimeout(3000)
  await page.getByTestId("ask-assistant-about-product").click()
  await page.locator("#chat-message").waitFor()
  await ask(page, "Mẫu này còn size nào?", "Câu 8. Medusa kiểm id sản phẩm đang xem: chỉ trả lời về sản phẩm đó.")

  await caption(page, "Câu 9. Thêm vào giỏ từ thẻ (size hết hàng bị khóa); giỏ hàng và đơn hàng là của Medusa.")
  const add = page.getByRole("button", { name: "Thêm vào giỏ" }).and(page.locator(":enabled")).first()
  await add.scrollIntoViewIfNeeded()
  await page.waitForTimeout(1500)
  await add.click()
  const added = page.getByRole("status").filter({ hasText: "Đã thêm vào giỏ." })
  await added.waitFor()
  await page.waitForTimeout(1500)
  await added.getByRole("link", { name: "Xem giỏ hàng" }).click()
  await page.getByTestId("checkout-button").waitFor()
  await caption(page, "Câu 9. Giỏ hàng: tổng kèm ≈ VND; thanh toán vẫn bằng USD.")
  await page.waitForTimeout(3500)
  await page.getByTestId("checkout-button").click()
  await page.getByTestId("shipping-first-name-input").waitFor()
  await caption(page, "Câu 9. Thanh toán thử: địa chỉ, giao hàng, thanh toán thủ công (không thu tiền).")
  await page.getByTestId("shipping-first-name-input").fill("An")
  await page.getByTestId("shipping-last-name-input").fill("Nguyễn")
  await page.getByTestId("shipping-address-input").fill("1 Đường Demo")
  await page.getByTestId("shipping-postal-code-input").fill("10001")
  await page.getByTestId("shipping-city-input").fill("New York")
  await page.getByTestId("shipping-country-select").selectOption("us")
  await page.getByTestId("shipping-email-input").fill("demo@example.com")
  await page.waitForTimeout(1000)
  await page.getByTestId("submit-address-button").click()
  await page.getByText("Giao hàng tiêu chuẩn").first().click()
  await page.waitForTimeout(1000)
  await page.getByTestId("submit-delivery-option-button").click()
  await page.getByText("Thanh toán thủ công (thử nghiệm)").first().click()
  await page.waitForTimeout(1000)
  await page.getByTestId("submit-payment-button").click()
  await page.getByTestId("submit-order-button").click()
  await page.getByTestId("order-complete-container").waitFor()
  await caption(page, "Đơn thử đã được Medusa tạo. Hết phần demo.")
  await page.waitForTimeout(5000)
} catch (error) {
  failed = error
} finally {
  await page.screenshot({ path: path.join(outDir, "last-frame.png") }).catch(() => {})
  await context.close()
  await browser.close()
}

const video = await page.video()?.path()
const stamp = new Date().toISOString().replace(/[:.]/g, "").slice(0, 15)
const webm = path.join(outDir, `demo-${stamp}${failed ? "-failed" : ""}.webm`)
if (video) fs.renameSync(video, webm)
let mp4 = null
try {
  mp4 = webm.replace(/\.webm$/, ".mp4")
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", webm, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", mp4])
} catch {
  mp4 = null
}
const calls = ledger() - start
console.log(JSON.stringify({ ok: !failed, video: path.relative(ROOT, mp4 ?? webm), modelCalls: calls }))
if (failed) {
  console.error(`stopped: ${failed.message.split("\n")[0]} (last frame: data/catalog/demo-video/last-frame.png)`)
  process.exitCode = 1
} else if (!withModel && calls > 0) {
  console.error(`warning: ${calls} model call(s) without --with-model`)
}
