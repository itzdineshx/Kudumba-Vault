import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

const DEMO_DIR = path.resolve("demo");
fs.mkdirSync(DEMO_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: DEMO_DIR,
      size: { width: 1920, height: 1080 },
    },
  });

  const page = await context.newPage();
  const video = page.video();

  // 1. Login Page
  await page.goto("http://localhost:8080/login", { waitUntil: "networkidle" });
  await sleep(1500);

  // Sign in as Arjun Kumar
  await page.fill("#email", "arjun.kumar.2026@gmail.com");
  await sleep(400);
  await page.fill("#password", "FamilyVault@2026");
  await sleep(600);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard", { timeout: 15000 });
  await sleep(2000);

  // 2. Upload Page
  await page.click('a[href="/upload"]');
  await page.waitForURL("**/upload");
  await sleep(1200);

  // 3. Documents Page + Search + PIN Unlock + Modal
  await page.click('a[href="/documents"]');
  await page.waitForURL("**/documents");
  await sleep(1200);

  const searchInput = page.locator('input[aria-label="Search documents"]');
  if (await searchInput.isVisible()) {
    await searchInput.fill("Passport");
    await sleep(1000);
  }

  // Click first document card
  const firstCard = page.locator("h3", { hasText: "Passport - Arjun Kumar" }).first();
  if (await firstCard.isVisible()) {
    await firstCard.click();
    await sleep(1000);
    // Unlock with PIN 2580 if VerificationGate appears
    const pinInput = page.locator('input[type="password"]').first();
    if (await pinInput.isVisible().catch(() => false)) {
      await pinInput.fill("2580");
      await sleep(400);
      await page.keyboard.press("Enter");
      await sleep(1500);
    }
    await sleep(1500);
    await page.keyboard.press("Escape");
    await sleep(800);
  }

  // 4. Sharing Page
  await page.click('a[href="/sharing"]');
  await page.waitForURL("**/sharing");
  await sleep(1800);

  // 5. Members Page
  await page.click('a[href="/members"]');
  await page.waitForURL("**/members");
  await sleep(1800);

  // 6. Recovery Page + Simulation
  await page.click('a[href="/recovery"]');
  await page.waitForURL("**/recovery");
  await sleep(1000);
  const simBtn = page.getByRole("button", { name: /Start Recovery Simulation/i });
  if (await simBtn.isVisible().catch(() => false)) {
    await simBtn.click();
    await sleep(3000);
  }

  // 7. Alerts Page
  await page.click('a[href="/alerts"]');
  await page.waitForURL("**/alerts");
  await sleep(1800);

  // 8. Settings Page
  await page.click('a[href="/settings"]');
  await page.waitForURL("**/settings");
  await sleep(1500);

  // 9. Sign Out
  await page.getByRole("button", { name: /Sign Out/i }).click();
  await page.waitForURL("**/login");
  await sleep(1200);

  await context.close();
  await browser.close();

  const recordedPath = await video.path();
  const targetPath = path.join(DEMO_DIR, "kudumba-vault-youtube-demo-1080p.webm");
  if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
  fs.renameSync(recordedPath, targetPath);
  console.log("SAVED_1080P_VIDEO:", targetPath);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
