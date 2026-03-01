const { scrapeBusinesses } = require("./scraper");

(async () => {
  try {
    console.log("Starting test...");
    const leads = await scrapeBusinesses({
      niche: "Dental Clinic",
      location: "Mumbai",
    });
    console.log(`Found ${leads.length} leads.`);
    console.log(leads.slice(0, 2));
  } catch (error) {
    console.error("Test failed:", error);
  }
})();
