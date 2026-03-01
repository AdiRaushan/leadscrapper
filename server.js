const express = require("express");
const cors = require("cors");
const { scrapeBusinesses } = require("./scraper");
const { scoreLead } = require("./scoring");
const { createObjectCsvWriter } = require("csv-writer");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// Ensure exports directory exists
if (!fs.existsSync("exports")) {
  fs.mkdirSync("exports");
}

app.post("/scrape", async (req, res) => {
  const filters = req.body;

  // Validate input
  if (!filters.niche || !filters.location) {
    return res.status(400).json({ error: "Niche and location are required" });
  }

  try {
    console.log(`Starting scrape for ${filters.niche} in ${filters.location}`);

    let leads = await scrapeBusinesses(filters);

    if (leads.length === 0) {
      return res.status(404).json({ error: "No businesses found" });
    }

    leads = leads.map((lead) => {
      const score = scoreLead(lead);
      return { ...lead, score };
    });

    leads.sort((a, b) => b.score - a.score);

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `exports/leads_${timestamp}.csv`;

    const csvWriter = createObjectCsvWriter({
      path: filename,
      header: Object.keys(leads[0]).map((key) => ({ id: key, title: key })),
    });

    await csvWriter.writeRecords(leads);

    console.log(`Scraped ${leads.length} leads, saved to ${filename}`);

    res.json({
      success: true,
      count: leads.length,
      leads,
      downloadUrl: `/download/${path.basename(filename)}`,
    });
  } catch (err) {
    console.error("Scraping error:", err);
    res.status(500).json({ error: "Scraping failed: " + err.message });
  }
});

// Add download endpoint
app.get("/download/:filename", (req, res) => {
  const filepath = path.join(__dirname, "exports", req.params.filename);
  res.download(filepath);
});

app.listen(5000, () =>
  console.log("🚀 Server running on http://localhost:5000"),
);
