const { chromium } = require("playwright");
const fs = require("fs");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  console.log("Navigating to Google Maps...");
  await page.goto("https://www.google.com/maps?hl=en", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(5000);

  await page.screenshot({ path: "screenshot.png" });
  console.log("Took screenshot!");

  const title = await page.title();
  const url = page.url();
  console.log("Title:", title);
  console.log("URL:", url);

  const text = await page.evaluate(() =>
    document.body.innerText.substring(0, 500),
  );
  console.log("Text:", text.replace(/\n/g, " "));

  await browser.close();
})();
