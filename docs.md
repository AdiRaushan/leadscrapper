# Lead Scraper Pro - Documentation

This application is an automated Google Maps Lead Scraper designed to run locally, extract business information (Names, Phone Numbers, Websites, Addresses, Ratings), and export it to a clean CSV format.

## Architecture

- **Frontend**: HTML, JS, TailwindCSS (`public/index.html`, `public/app.js`)
- **Backend Server**: Node.js & Express (`server.js`)
- **Scraping Engine**: Playwright connecting to a live Microsoft Edge session (`scraper.js`)
- **Scoring System**: Custom lead scoring logic calculating a score 1-10 based on reviews and presence of website (`scoring.js`)

---

## 🚀 How to Run the Application

Because Google Maps aggressively blocks automated scrapers, this application bypasses bot detection by **attaching directly to your active Microsoft Edge session**. This ensures you are fully logged into Google and your internet fingerprint looks exactly like a real human.

### Step 1: Launch Microsoft Edge in "Remote Debugging" Mode

You MUST start Microsoft Edge from your terminal so the scraper can talk to it. It cannot just be opened normally.

1.  **Fully close** all open Microsoft Edge windows.
2.  Open **PowerShell** or Command Prompt.
3.  Paste and run this exact command:

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --remote-debugging-port=9222
```

4.  Edge will open normally. Leave this window open in the background.

### Step 2: Start the Local Server

1.  Open a new terminal in your project directory (`leadscrapper`).
2.  Run the Node server:

```bash
node server.js
```

3.  The console should say: `Server running on http://localhost:5000`

### Step 3: Start Scraping

1.  Open your browser (Edge or Chrome) and navigate to `http://localhost:5000`.
2.  Select your desired filters (Niche, City, Minimum Rating, Website constraints).
3.  Click **Start Scraping**.
4.  Switch to the Edge window you opened in Step 1. You will see it automatically open a new tab, navigate to Google Maps, scroll down to the bottom of the list, and extract all the listings!

---

## 🛠 Troubleshooting

**"Cannot connect to Microsoft Edge / ECONNREFUSED"**

- **Cause**: You didn't run the PowerShell command, or another browser (like Brave/Chrome) is secretly squatting on Port 9222 in your background processes.
- **Fix**: Run this PowerShell command to force close conflicting browsers: `Stop-Process -Name "msedge", "brave", "chrome" -Force -ErrorAction SilentlyContinue`, then try Step 1 again.

**"Target page, context or browser has been closed"**

- **Cause**: You closed the Edge tab while Playwright was trying to read it.
- **Fix**: Leave the auto-opened Google Maps tab completely alone while it says "Scraping in progress" on the dashboard.

**"It's only scraping 60 results and stopping!"**

- **Cause**: Google Maps limits extreme scrolling on weak connections or blocked IPs.
- **Fix**: The scraper's custom algorithm handles this by waiting and repeatedly checking for the end of the feed. If it consistently stops early, refresh the page and ensure your internet connection is stable.

---

## 🔮 Future Upgrades

A system architecture plan has been drawn up to implement a "Dual-Engine Mode". This will allow the user to toggle between this heavy Playwright Scraper and a faster, official Google Places API backend (`apiSearch.js`) simply by flicking a switch on the dashboard.
