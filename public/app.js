let currentLeads = [];

async function startScrape() {
  const niche = document.getElementById("niche").value;
  const location = document.getElementById("location").value;
  const btn = document.getElementById("scrapeBtn");
  const statusEl = document.getElementById("status");
  const errorEl = document.getElementById("error");
  const statsEl = document.getElementById("stats");
  const resultsEl = document.getElementById("results");

  if (!niche || !location) {
    showError("Please enter both niche and location");
    return;
  }

  // Reset UI
  btn.disabled = true;
  btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg> Scraping in progress (may take a few mins)...`;
  statusEl.style.display = "block";
  statusEl.innerText = `Connecting to your active Microsoft Edge session... (Please ensure you launched Edge with --remote-debugging-port=9222)`;
  errorEl.style.display = "none";
  statsEl.style.display = "none";
  resultsEl.style.display = "none";
  document.getElementById("leadsList").innerHTML = "";

  try {
    const response = await fetch("http://localhost:5000/scrape", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ niche, location }),
    });

    if (!response.ok) {
      if (response.headers.get("content-type")?.includes("application/json")) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to scrape");
      } else {
        throw new Error(
          `Server returned ${response.status} ${response.statusText}`,
        );
      }
    }

    const data = await response.json();
    currentLeads = data.leads || [];

    // Apply immediate filters if any
    applyFilters();
  } catch (err) {
    showError(err.message);
    statusEl.style.display = "none";
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg> Start Scraping`;
  }
}

// Re-apply filters whenever dropdowns change
document
  .getElementById("filterRating")
  .addEventListener("change", applyFilters);
document
  .getElementById("filterWebsite")
  .addEventListener("change", applyFilters);

function applyFilters() {
  if (currentLeads.length === 0) return;

  const minRating = parseFloat(document.getElementById("filterRating").value);
  const websiteFilter = document.getElementById("filterWebsite").value;

  const filteredLeads = currentLeads.filter((lead) => {
    // Rating filter
    if (lead.rating < minRating) return false;

    // Website filter
    const hasWebsite = lead.website && lead.website !== "No Website";
    if (websiteFilter === "without" && hasWebsite) return false;
    if (websiteFilter === "with" && !hasWebsite) return false;

    return true;
  });

  displayLeads(filteredLeads);
  updateStats(filteredLeads);
}

function displayLeads(leads) {
  const container = document.getElementById("leadsList");
  container.innerHTML = "";

  document.getElementById("status").style.display = "none";
  document.getElementById("stats").style.display = "grid";
  document.getElementById("results").style.display = "block";

  if (leads.length === 0) {
    container.innerHTML = `<div class="panel" style="text-align:center; padding: 40px; color: var(--text-muted);">No leads found matching your criteria. Try adjusting filters or search terms.</div>`;
    return;
  }

  leads.forEach((lead) => {
    // Score logic
    let scoreObj = { class: "score-low", label: "Low", value: lead.score || 0 };
    if (lead.score >= 7)
      scoreObj = {
        class: "score-high",
        label: "Hot Lead",
        value: lead.score || 0,
      };
    else if (lead.score >= 4)
      scoreObj = { class: "score-med", label: "Warm", value: lead.score || 0 };

    // Website logic
    const hasWeb = lead.website && lead.website !== "No Website";
    const webAction = hasWeb
      ? `<a href="${lead.website}" target="_blank" class="btn-outline primary" rel="noopener">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg> View Website
         </a>`
      : `<button class="btn-outline danger" disabled>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg> No Website
         </button>`;

    // Map Link on Name
    const mapHref =
      lead.mapsLink && lead.mapsLink !== "No link"
        ? lead.mapsLink
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lead.name + " " + lead.address)}`;

    const card = document.createElement("div");
    card.className = "lead-card";
    card.innerHTML = `
      <div class="lead-score-wrap">
        <div class="lead-score ${scoreObj.class}">${scoreObj.value}</div>
        <span class="score-label">${scoreObj.label}</span>
      </div>
      
      <div class="lead-main">
        <h3><a href="${mapHref}" target="_blank" class="link-profile" rel="noopener" title="Open in Google Maps">${lead.name}</a></h3>
        <div class="lead-address">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink: 0; margin-top: 2px;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
          <span>${lead.address}</span>
        </div>
      </div>

      <div class="lead-meta">
        <div class="meta-item">
          <div class="rating-badge">⭐ ${lead.rating}</div>
          <span style="color: var(--text-muted); font-size: 13px;">(${lead.reviews} reviews)</span>
        </div>
        <div class="meta-item">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
          <span style="font-weight: 500;">${lead.phone}</span>
        </div>
      </div>

      <div class="lead-actions">
        ${webAction}
      </div>
    `;
    container.appendChild(card);
  });
}

function updateStats(leads) {
  document.getElementById("totalLeads").innerText = leads.length;
  document.getElementById("noWebsite").innerText = leads.filter(
    (l) => l.website === "No Website",
  ).length;
  document.getElementById("highScore").innerText = leads.filter(
    (l) => (l.score || 0) >= 7,
  ).length;
}

function showError(msg) {
  const errorEl = document.getElementById("error");
  errorEl.innerText = msg;
  errorEl.style.display = "block";
}

function downloadCSV() {
  if (currentLeads.length === 0) return;

  const minRating = parseFloat(document.getElementById("filterRating").value);
  const websiteFilter = document.getElementById("filterWebsite").value;

  const leadsToExport = currentLeads.filter((lead) => {
    if (lead.rating < minRating) return false;
    const hasWebsite = lead.website && lead.website !== "No Website";
    if (websiteFilter === "without" && hasWebsite) return false;
    if (websiteFilter === "with" && !hasWebsite) return false;
    return true;
  });

  const headers = [
    "Score",
    "Name",
    "Rating",
    "Reviews",
    "Website",
    "Phone",
    "Address",
    "Profile Link",
  ];
  const rows = leadsToExport.map((lead) => [
    lead.score || 0,
    `"${lead.name.replace(/"/g, '""')}"`,
    lead.rating,
    lead.reviews,
    lead.website,
    lead.phone,
    `"${lead.address.replace(/"/g, '""')}"`,
    lead.mapsLink || "No link",
  ]);

  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `leads_export_${new Date().getTime()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
