const { chromium } = require("playwright");
const fs = require("fs");

(async () => {
  try {
    const browser = await chromium.connectOverCDP("http://localhost:9222");
    const context = browser.contexts()[0];
    const page = await context.newPage();

    await page.goto(
      "https://www.google.com/maps/search/Dental+Clinic+in+New+Delhi",
      { waitUntil: "domcontentloaded" },
    );
    await page.waitForTimeout(5000);

    const firstResultHTML = await page.evaluate(() => {
      const cards = document.querySelectorAll(".Nv2PK");
      if (cards.length > 0) return cards[0].outerHTML;
      return "No cards found";
    });

    fs.writeFileSync("debug_card.html", firstResultHTML);
    console.log(
      "Card saved to debug_card.html length: ",
      firstResultHTML.length,
    );

    await page.close();
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
