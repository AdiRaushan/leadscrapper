const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto("https://www.google.com/maps?hl=en", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(3000);

  const inputs = await page.evaluate(() => {
    return Array.from(document.querySelectorAll("input")).map((el) => ({
      id: el.id,
      name: el.name,
      placeholder: el.placeholder,
      class: el.className,
    }));
  });
  console.log("Inputs on page:", JSON.stringify(inputs, null, 2));

  await browser.close();
})();
