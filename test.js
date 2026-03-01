const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  console.log("Navigating to Google Maps...");
  await page.goto("https://www.google.com/maps?hl=en", {
    waitUntil: "domcontentloaded",
  });

  console.log("Entering query...");
  await page.fill("#searchboxinput", "Dental Clinic in New Delhi");
  await page.keyboard.press("Enter");

  console.log("Waiting for results...");
  try {
    await page.waitForSelector('.Nv2PK, .hfpxzc, [role="feed"]', {
      timeout: 15000,
    });
    console.log("Results loaded successfully!");

    const count = await page.evaluate(
      () => document.querySelectorAll(".Nv2PK, .hfpxzc").length,
    );
    console.log("Count found:", count);
  } catch (e) {
    console.log("Failed to load results:", e.message);
  }

  await browser.close();
})();
