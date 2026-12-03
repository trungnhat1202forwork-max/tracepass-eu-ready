import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const widths = [320, 375, 768, 1280, 1920];
const browser = await chromium.launch({ headless: true });
mkdirSync("artifacts", { recursive: true });

try {
  for (const width of widths) {
    const height = width <= 768 ? 812 : 900;
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      locale: "vi-VN",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    try {
      const response = await page.goto(base + "/", { waitUntil: "domcontentloaded" });
      if (!response || response.status() !== 200) throw new Error("home HTTP " + response?.status());
      await page.getByRole("heading", { level: 1, name: /Từ yêu cầu của buyer đến hộ chiếu số sản phẩm/ }).waitFor();
      await page.getByRole("link", { name: /Bắt đầu với TRACEPASS/ }).waitFor();
      await page.getByRole("link", { name: /Vào workspace/ }).waitFor();
      for (const id of ["giai-phap", "quy-trinh", "iso", "goi-dich-vu"]) {
        if ((await page.locator("#" + id).count()) !== 1) throw new Error("Missing section anchor #" + id);
      }
      const result = await page.evaluate(async () => {
        await document.fonts.ready;
        const h1 = document.querySelector("h1");
        const cta = document.querySelector('a[href="/dang-nhap"].tp-home-action-primary');
        const imgs = Array.from(document.querySelectorAll(".tp-home img"));
        return {
          screenWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          pageHeight: document.documentElement.scrollHeight,
          h1Bottom: h1?.getBoundingClientRect().bottom ?? -1,
          ctaBottom: cta?.getBoundingClientRect().bottom ?? -1,
          failedImages: imgs.filter((img) => !img.complete || img.naturalWidth <= 0).map((img) => img.getAttribute("src")),
          oldDemoCta: document.body.innerText.includes("Thử demo SME"),
          badClaims: /(EU readiness 82%|5 mắt xích đang đồng bộ|10000\+|10x faster)/i.test(document.body.innerText),
          actionHref: cta?.getAttribute("href") ?? null,
        };
      });
      if (result.documentWidth > result.screenWidth + 2)
        throw new Error("Horizontal overflow at " + width + ": " + JSON.stringify(result));
      if (result.failedImages.length) throw new Error("Images failed: " + result.failedImages.join(", "));
      if (result.oldDemoCta || result.badClaims) throw new Error("Homepage has leftover demo CTA or invented performance metrics");
      if (result.actionHref !== "/dang-nhap") throw new Error("Primary CTA not linked to real Auth");
      if (width === 1280 && (result.h1Bottom > height || result.ctaBottom > height))
        throw new Error("1280 x 900: hero heading/action below fold: " + JSON.stringify(result));
      if (errors.length) throw new Error("Page JS errors: " + errors.join(" | "));
      if (width === 375 || width === 1280) {
        await page.screenshot({
          path: "artifacts/home-" + width + ".png",
          fullPage: true,
          animations: "disabled",
        });
      }
      console.log("PASS home layout " + width + " px " + JSON.stringify(result));
    } finally {
      await context.close();
    }
  }

  // Dark OS preference: our brand homepage deliberately retains its light palette.
  // Verify product content and links remain visible without a broken style override.
  const dark = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  try {
    await dark.goto(base + "/", { waitUntil: "domcontentloaded" });
    await dark.getByRole("heading", { level: 1, name: /Từ yêu cầu của buyer/ }).waitFor();
    await dark.getByRole("link", { name: /Bắt đầu với TRACEPASS/ }).waitFor();
    const style = await dark.evaluate(() => {
      const el = document.querySelector(".tp-home");
      return { background: el ? getComputedStyle(el).backgroundColor : "none",
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    if (style.overflow > 2 || style.background === "none") throw new Error("Dark preference causes page styling error " + JSON.stringify(style));
    console.log("PASS dark preference keeps readable consistent brand landing");
  } finally { await dark.close(); }

  // Keyboard-only: first Tab should reveal skip link; Escape/back remain native.
  const kb = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await kb.goto(base + "/", { waitUntil: "domcontentloaded" });
    await kb.keyboard.press("Tab");
    const focusedSkip = await kb.evaluate(() => document.activeElement?.textContent?.trim());
    if (focusedSkip !== "Bỏ qua điều hướng") {
      throw new Error("Skip navigation link not reachable on first keyboard Tab: " + focusedSkip);
    }
    await kb.keyboard.press("Enter");
    const hash = new URL(kb.url()).hash;
    if (hash !== "#noi-dung") throw new Error("Skip navigation did not reach main: " + hash);
    console.log("PASS keyboard skip link + native anchor navigation");
  } finally { await kb.close(); }

  // 200%-equivalent content space: 1280px screen with ~640 CSS px available.
  const zoom = await browser.newPage({ viewport: { width: 640, height: 800 }, deviceScaleFactor: 2 });
  try {
    await zoom.goto(base + "/", { waitUntil: "domcontentloaded" });
    const dx = await zoom.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (dx > 2) throw new Error("200% equivalent 640 CSS px overflowing " + dx + "px");
    console.log("PASS 200% equivalent reflow width 640 CSS px");
  } finally { await zoom.close(); }
} finally {
  await browser.close();
}
