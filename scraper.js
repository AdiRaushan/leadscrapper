const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

async function scrapeBusinesses(filters) {
  let browser;
  let context;
  let page;

  try {
    // Connect to the ACTIVE running instance of Brave via debugging port
    browser = await chromium.connectOverCDP("http://localhost:9222");

    // Get the first context (the user's main browser session)
    context = browser.contexts()[0];

    // ALWAYS create a fresh new tab so we don't interfere with or crash on an existing locked tab
    page = await context.newPage();

    // Bring our new tab to the front
    await page.bringToFront();
  } catch (err) {
    if (
      err.message.includes("ECONNREFUSED") ||
      err.message.includes("localhost:9222")
    ) {
      throw new Error(
        "COULD NOT CONNECT TO MICROSOFT EDGE! 🛑\n\n" +
          "You must start Edge with the remote debugging port enabled. " +
          "Please fully close Edge, then run it from your PowerShell like this:\n\n" +
          '& "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" --remote-debugging-port=9222\n\n' +
          "Keep that Edge window open, and then try scraping again!",
      );
    }
    throw err;
  }

  const { niche, location } = filters;
  const searchQuery = `${niche} in ${location}`;
  const searchUrl = `https://www.google.com/maps/search/${encodeURIComponent(searchQuery)}`;

  console.log(`🧭 Navigating directly to: ${searchUrl}`);

  try {
    // 1. Go to the search URL, try to wait for dom, but don't crash if it hangs
    try {
      await page.goto(searchUrl, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
    } catch (e) {
      console.log(
        "Navigation timeout reached, proceeding with whatever loaded.",
      );
    }

    // 2. Wait a fixed amount of time for the page to visually render
    console.log(
      "⏳ Waiting 10 seconds for Google Maps to render the results list (Please login if prompted)...",
    );
    await page.waitForTimeout(10000);

    // Click 'Accept all' if consent banner shows up
    try {
      const consentButtons = await page.$$("button");
      for (const btn of consentButtons) {
        const text = await btn.innerText();
        if (["Accept all", "Agree", "I agree"].includes(text?.trim())) {
          console.log(`Clicking consent button: ${text}`);
          await btn.click();
          await page.waitForTimeout(3000);
          break;
        }
      }
    } catch (e) {}

    // 3. Scroll to load more results.
    await autoScroll(page);

    // 4. Extract data
    const businesses = await page.evaluate(() => {
      const results = [];
      const cards = document.querySelectorAll(
        'a[href*="/maps/place/"], .Nv2PK',
      );

      console.log(`Debug: Found ${cards.length} potential cards on page`);

      cards.forEach((card) => {
        try {
          const container =
            card.closest(".Nv2PK") || card.parentElement?.parentElement || card;
          const fullText = container.innerText || "";
          const lines = fullText
            .split("\n")
            .map((l) => l.trim())
            .filter((l) => l);

          if (lines.length === 0) return;

          let name = card.getAttribute("aria-label") || lines[0];
          if (!name || name.length < 2) return;

          // Find Maps Link
          let mapsLink = card.href || "";
          if (!mapsLink) {
            const anchor = container.querySelector('a[href*="/maps/place/"]');
            if (anchor) mapsLink = anchor.href;
          }

          // 1. Better Rating & Reviews Extraction
          const ratingMatch = fullText.match(/(\d\.\d)\s*\(([\d,]+)\)/);
          const rating = ratingMatch ? parseFloat(ratingMatch[1]) : 0;
          const reviews = ratingMatch
            ? parseInt(ratingMatch[2].replace(/,/g, ""))
            : 0;

          // 2. Phone Extraction (Handles localized compact DOM and fullText fallback)
          let phone = "";
          // Check for the specific Indian/Compact phone span class
          const phoneSpan =
            container.querySelector("span.UsdlK") ||
            container.querySelector('button[aria-label*="Phone"]');
          if (phoneSpan && phoneSpan.innerText) {
            phone = phoneSpan.innerText.trim();
          }

          // Strict Regex Fallback across the entire card text
          if (!phone || phone.length < 5) {
            const phoneMatch = fullText.match(
              /(?:\+?\d{1,3}[\s-]?)?(?:\d{10}|\d{3,5}[\s-]?\d{3,4}[\s-]?\d{3,4})/,
            );
            if (phoneMatch) phone = phoneMatch[0].trim();
          }

          // 3. Website Extraction
          let website = "No Website";
          const websiteEl = container.querySelector(
            'a[data-value="Website"], a[href*="website"], a[aria-label*="Website"]',
          );
          if (websiteEl && websiteEl.href) {
            website = websiteEl.href;
          } else {
            // Sometimes it's a generic link in the card that isn't the Maps link/Directions
            const externalLink = Array.from(
              container.querySelectorAll("a"),
            ).find(
              (a) =>
                a.href &&
                !a.href.includes("google.com/maps") &&
                !a.href.includes("directions"),
            );
            if (externalLink) website = externalLink.href;
          }

          // 4. Address cleanup
          let address =
            lines.find(
              (l) =>
                l.length > 15 &&
                !l.includes(name) &&
                !l.includes(rating.toString()) &&
                !l.includes("Website") &&
                !l.includes("Opens") &&
                !l.includes("Closed"),
            ) || "Address not found";

          if (address.includes("·")) {
            address = address.split("·").pop().trim();
          }

          // Final cleanups
          const nameClean = name
            .replace(/Phone|Website|Directions|Save|Share/gi, "")
            .trim();

          if (nameClean && !results.some((r) => r.name === nameClean)) {
            results.push({
              name: nameClean,
              rating: rating,
              reviews: reviews,
              website: website,
              address: address,
              phone: phone || "Phone not found",
              mapsLink: mapsLink || "No link",
              scrapedAt: new Date().toISOString(),
            });
          }
        } catch (e) {}
      });

      return results;
    });

    console.log(`✅ Extracted ${businesses.length} businesses from the page`);
    return businesses;
  } catch (error) {
    console.error("❌ Scraping error occurred:", error.message);
    return [];
  } finally {
    const pages = await context.pages();
    for (const p of pages) {
      if (p !== page) await p.close();
    }
    await page.close();
    await context.close();
  }
}

async function autoScroll(page) {
  console.log("📜 Starting deep scroll algorithm to extract maximum leads...");
  try {
    // Wait until the feed is actually visible before trying to scroll it
    await page.waitForSelector('[role="feed"]', { timeout: 10000 });
  } catch (e) {
    console.log("No feed container found or it took too long.");
    return;
  }

  await page.evaluate(async () => {
    const scrollable = document.querySelector('[role="feed"]');
    if (!scrollable) return;

    let previousHeight = scrollable.scrollHeight;
    let unchangedAttempts = 0;
    const maxUnchangedAttempts = 5; // How many times height hasn't changed before we assume we're done
    const maxTotalScrolls = 80; // HARD limit to prevent infinite loops (80 * ~10 results = ~800 leads max)
    let totalScrolls = 0;

    return new Promise((resolve) => {
      const scrollTimer = setInterval(() => {
        // Scroll to the absolute bottom of the container
        scrollable.scrollTop = scrollable.scrollHeight;
        totalScrolls++;

        // Have we reached the literal end of Google's list?
        // "You've reached the end of the list." container usually contains the text
        const endOfListFound =
          Array.from(document.querySelectorAll(".HjBfq")).some(
            (el) =>
              el.innerText.includes("end of the list") ||
              el.innerText.includes("reach the end"),
          ) ||
          document.body.innerText.includes(
            "You've reached the end of the list",
          );

        if (endOfListFound) {
          console.log("End of list marker found.");
          clearInterval(scrollTimer);
          resolve();
          return;
        }

        const currentHeight = scrollable.scrollHeight;
        if (currentHeight === previousHeight) {
          unchangedAttempts++;
          if (
            unchangedAttempts >= maxUnchangedAttempts ||
            totalScrolls >= maxTotalScrolls
          ) {
            clearInterval(scrollTimer);
            resolve();
          }
        } else {
          // Height increased (new items loaded), reset the unchanged counter
          previousHeight = currentHeight;
          unchangedAttempts = 0;
        }
      }, 1500); // Wait 1.5 seconds between scrolls to allow Google to load the network request
    });
  });
}

module.exports = { scrapeBusinesses };
