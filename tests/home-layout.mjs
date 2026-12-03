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
      await page.getByRole("link", { name: /Trải nghiệm SaaS với dữ liệu mẫu/ }).waitFor();
      await page.getByRole("link", { name: /Thử TRACEPASS/ }).waitFor();
      const supplyChain = page.getByRole("img", { name: "Mô phỏng mạng lưới dữ liệu chuỗi cung ứng" });
      if (await supplyChain.count() !== 1) throw new Error("The original five-stage SupplyNetwork must remain on the homepage");
      const footer = page.locator("footer.tp-home-footer");
      if (await footer.count() !== 1) throw new Error("Missing complete SaaS footer");
      for (const column of ["GIẢI PHÁP", "TÀI NGUYÊN", "NỀN TẢNG"]) {
        if (await footer.getByRole("heading", { name: column }).count() !== 1)
          throw new Error("Footer missing " + column);
      }
      for (const href of ["/dang-nhap", "/tong-quan?demo=1", "/cong-nha-cung-cap?demo=1", "/hop-tac?demo=1"]) {
        if (!(await footer.locator('a[href="' + href + '"]').count()))
          throw new Error("Footer link missing: " + href);
      }
      for (const id of ["giai-phap", "quy-trinh", "iso", "goi-dich-vu"]) {
        if ((await page.locator("#" + id).count()) !== 1) throw new Error("Missing section anchor #" + id);
      }
      const result = await page.evaluate(async () => {
        await document.fonts.ready;
        const h1 = document.querySelector("h1");
        const cta = document.querySelector('a[href="/quy-trinh?demo=1"].tp-home-action-primary');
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
      if (result.actionHref !== "/quy-trinh?demo=1") throw new Error("Primary CTA does not open SaaS demo workspace");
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
    await dark.getByRole("link", { name: /Trải nghiệm SaaS với dữ liệu mẫu/ }).waitFor();
    const style = await dark.evaluate(() => {
      const el = document.querySelector(".tp-home");
      return { background: el ? getComputedStyle(el).backgroundColor : "none",
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    if (style.overflow > 2 || style.background === "none") throw new Error("Dark preference causes page styling error " + JSON.stringify(style));
    console.log("PASS dark preference keeps readable consistent brand landing");
  } finally { await dark.close(); }

  // GreenBeauty Compass motion reference translated to TRACEPASS product nouns:
  // connected feature cards, moving SVG dashes, pulsing source points and hub.
  const flowPage = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    reducedMotion: "no-preference",
  });
  try {
    await flowPage.goto(base + "/", { waitUntil: "domcontentloaded" });
    const cards = flowPage.locator("a.tp-home-network-card");
    if (await cards.count() !== 4) throw new Error("Expected four connected buyer-supplier-QA-DPP cards");
    for (const link of ["#quy-trinh", "#giai-phap", "#iso", "/hop-tac"]) {
      if (!(await flowPage.locator('a.tp-home-network-card[href="' + link + '"]').count()))
        throw new Error("Missing working TRACEPASS network link " + link);
    }
    for (const term of ["Buyer · PO / LOT", "Supplier · chứng từ", "QA · ISO 105-C06", "DPP · QR"])
      await flowPage.getByText(term, { exact: true }).waitFor();
    const animated = await flowPage.evaluate(() => {
      const svg = document.querySelector(".tp-home-network-path-motion");
      const pulse = document.querySelector(".tp-home-network-signal");
      const card = document.querySelector(".tp-home-network-card");
      return {
        path: svg ? getComputedStyle(svg).animationName : "none",
        signal: pulse ? getComputedStyle(pulse).animationName : "none",
        card: card ? getComputedStyle(card).animationName : "none",
        icon: card?.querySelector("svg") ? getComputedStyle(card.querySelector("svg")).animationName : "none",
        hub: document.querySelectorAll(".tp-home-network-center").length,
      };
    });
    if (!animated.path.includes("tp-home-network-dash")
      || !animated.signal.includes("tp-home-network-signal")
      || !animated.card.includes("tp-home-network-card-breathe")
      || !animated.icon.includes("tp-home-network-float")
      || animated.hub !== 1)
      throw new Error("Connected reference-style motion missing: " + JSON.stringify(animated));

    const qaLink = flowPage.getByRole("link", { name: /QA · ISO 105-C06/ });
    await qaLink.hover();
    await qaLink.click();
    if (!new URL(flowPage.url()).hash.includes("iso"))
      throw new Error("Clicking ISO network card failed to navigate to ISO explanation");
    console.log("PASS: four stable ecosystem cards navigate to real TRACEPASS sections/workspace");

    await flowPage.emulateMedia({ reducedMotion: "reduce" });
    await flowPage.waitForFunction(() => {
      const card = document.querySelector(".tp-home-network-card");
      return card && getComputedStyle(card).animationName === "none";
    });
    const stopped = await flowPage.evaluate(() =>
      [...document.querySelectorAll(".tp-home-network-path-motion, .tp-home-network-signal, .tp-home-network-card, .tp-home-network-icon svg")]
      .every((el) => getComputedStyle(el).animationName === "none"));
    if (!stopped) throw new Error("Connected lines or nodes still animate in reduced-motion mode");
    console.log("PASS: animated network cards, dashed connectors, pulsing points and reduced-motion");
  } finally { await flowPage.close(); }

  // Default (non-reduced) motion: verify the soft floating product visuals
  // and scroll reveal work without suppressing content permanently.
  const motion = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    reducedMotion: "no-preference",
  });
  try {
    await motion.goto(base + "/", { waitUntil: "domcontentloaded" });
    await motion.getByRole("heading", { level: 1, name: /Từ yêu cầu của buyer/ }).waitFor();
    await motion.waitForFunction(() => document.querySelector(".tp-home")?.classList.contains("tp-home-motion-ready"));
    const visualMotion = await motion.evaluate(() => {
      const float = document.querySelector(".tp-home-desktop");
      const phone = document.querySelector(".tp-home-phone");
      const hero = document.querySelector(".tp-home-hero");
      const headline = document.querySelector(".tp-home-hero h1 span");
      return {
        desktop: float ? getComputedStyle(float).animationName : "none",
        phone: phone ? getComputedStyle(phone).animationName : "none",
        heroGradient: hero ? getComputedStyle(hero).backgroundImage : "none",
        headlineColor: headline ? getComputedStyle(headline).color : "",
      };
    });
    if (!visualMotion.desktop.includes("tp-home-levitate") ||
        !visualMotion.phone.includes("tp-home-phone-float") ||
        !visualMotion.heroGradient.includes("gradient") ||
        !visualMotion.headlineColor.startsWith("oklch")) {
      throw new Error("Soft motion or gradient missing: " + JSON.stringify(visualMotion));
    }
    const module = motion.locator(".tp-home-module").first();
    await module.scrollIntoViewIfNeeded();
    await motion.waitForFunction(() => document.querySelector(".tp-home-module")?.classList.contains("tp-home-visible"), { timeout: 20000 });
    const visible = await module.evaluate((node) => {
      const style = getComputedStyle(node);
      return { opacity: style.opacity, bounds: node.getBoundingClientRect().width };
    });
    if (visible.bounds <= 0) throw new Error("Revealed module is not laid out");
    await motion.emulateMedia({ reducedMotion: "reduce" });
    await motion.waitForFunction(() => {
      const root = document.querySelector(".tp-home");
      const section = document.querySelector(".tp-home-module");
      return root && section
        && !root.classList.contains("tp-home-motion-ready")
        && getComputedStyle(section).opacity === "1";
    }, undefined, { timeout: 5000 });
    const reduced = await motion.evaluate(() => {
      const desktop = document.querySelector(".tp-home-desktop");
      const heading = document.querySelector(".tp-home-module");
      return {
        animation: desktop ? getComputedStyle(desktop).animationName : "",
        opacity: heading ? getComputedStyle(heading).opacity : "",
      };
    });
    if (reduced.animation !== "none" || reduced.opacity !== "1")
      throw new Error("Reduced-motion accessibility fallback failed " + JSON.stringify(reduced));
    console.log("PASS soft animated laptop/phone, scroll reveal and reduced-motion fallback");
  } finally { await motion.close(); }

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
