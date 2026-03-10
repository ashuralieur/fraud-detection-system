/**
 * ForensicAI — Fraud Audit Intelligence
 * script.js — All application logic & interactivity
 */

// ─── Initial Seed Data ──────────────────────────────────────────────────────
const seedTransactions = [
  {
    date: "2025-06-01",
    accountId: "ACC-4471",
    vendor: "Meridian Supplies Ltd.",
    amount: 12450.00,
    risk: "high",
    reason: "Duplicate Invoice",
  },
  {
    date: "2025-06-03",
    accountId: "ACC-2290",
    vendor: "Nexus Payroll Services",
    amount: 98200.00,
    risk: "high",
    reason: "Ghost Employee",
  },
  {
    date: "2025-06-05",
    accountId: "ACC-8813",
    vendor: "Vantage Consulting Group",
    amount: 3750.50,
    risk: "medium",
    reason: "Benford's Law Violation",
  },
  {
    date: "2025-06-07",
    accountId: "ACC-3305",
    vendor: "BlueStar Logistics",
    amount: 820.00,
    risk: "low",
    reason: "Unusual Timing",
  },
  {
    date: "2025-06-09",
    accountId: "ACC-6672",
    vendor: "Pinnacle Tech Corp",
    amount: 47000.00,
    risk: "high",
    reason: "Round-Dollar Anomaly",
  },
  {
    date: "2025-06-11",
    accountId: "ACC-1194",
    vendor: "Solaris Media Inc.",
    amount: 1225.75,
    risk: "medium",
    reason: "Vendor Not Registered",
  },
];

// ─── Mock fraud transactions injected during scans ──────────────────────────
const fraudPool = [
  { vendor: "Phantom Invoices LLC",   reason: "Fictitious Vendor",         amount: 68500.00,  accountId: "ACC-9901" },
  { vendor: "GhostPay Solutions",     reason: "Ghost Employee",            amount: 102300.00, accountId: "ACC-5578" },
  { vendor: "Duplicate Billing Co.",  reason: "Duplicate Invoice",         amount: 23100.00,  accountId: "ACC-3347" },
  { vendor: "OffSheet Holdings",      reason: "Off-Book Transaction",      amount: 15750.00,  accountId: "ACC-7761" },
  { vendor: "Mirage Consulting Inc.", reason: "Benford's Law Violation",   amount: 8999.99,   accountId: "ACC-2231" },
  { vendor: "ShadowVend Corp",        reason: "Unapproved Payment",        amount: 44200.00,  accountId: "ACC-8845" },
  { vendor: "Inflated Receipts Ltd.", reason: "Expense Inflation",         amount: 31600.00,  accountId: "ACC-6612" },
  { vendor: "Fictitious Payroll Co.", reason: "Round-Dollar Anomaly",      amount: 50000.00,  accountId: "ACC-1193" },
];

// State
let totalTransactions = 1284;
let fraudCount        = 3;
let riskAccounts      = 19;
let fraudPoolIndex    = 0;
let scanCount         = 0;

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Format a number as USD currency string */
function formatAmount(n) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Return today's date as YYYY-MM-DD */
function todayStr() {
  return new Date().toISOString().split("T")[0];
}

/** Generate a random session ID string */
function genSessionId() {
  const hex = () => Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase().padStart(4, "0");
  return `FA-${hex()}-${hex()}`;
}

// ─── Render a single table row ───────────────────────────────────────────────
function buildRow(tx, isNew = false) {
  const tr = document.createElement("tr");

  // Apply CSS classes
  if (tx.risk === "high") tr.classList.add("high-risk");
  if (isNew)              tr.classList.add("new-row");

  // Badge config
  const badgeCfg = {
    high:   { cls: "badge-high",  icon: "fa-circle-exclamation", label: "High Risk"   },
    medium: { cls: "badge-med",   icon: "fa-triangle-exclamation",label: "Medium Risk" },
    low:    { cls: "badge-low",   icon: "fa-circle-check",        label: "Low Risk"    },
  };
  const b = badgeCfg[tx.risk] || badgeCfg.low;

  // Amount styling
  const amtClass = tx.risk === "high" ? "amount flagged" : "amount";

  tr.innerHTML = `
    <td>${tx.date}</td>
    <td>${tx.accountId}</td>
    <td class="main-col">${tx.vendor}</td>
    <td><span class="${amtClass}">$${formatAmount(tx.amount)}</span></td>
    <td>
      <span class="badge ${b.cls}">
        <i class="fa-solid ${b.icon}"></i> ${b.label}
      </span>
    </td>
    <td>${tx.reason}</td>
  `;

  return tr;
}

// ─── Populate table with seed data ───────────────────────────────────────────
function initTable() {
  const tbody = document.getElementById("tx-body");
  tbody.innerHTML = "";

  seedTransactions.forEach(tx => {
    tbody.appendChild(buildRow(tx));
  });

  updateRowCount();
}

// ─── Update row count display ────────────────────────────────────────────────
function updateRowCount() {
  const rows = document.getElementById("tx-body").querySelectorAll("tr").length;
  document.getElementById("row-count").textContent = `Showing ${rows} records`;
}

// ─── Live clock ─────────────────────────────────────────────────────────────
function startClock() {
  function tick() {
    const now = new Date();
    const hh  = String(now.getHours()).padStart(2, "0");
    const mm  = String(now.getMinutes()).padStart(2, "0");
    const ss  = String(now.getSeconds()).padStart(2, "0");
    document.getElementById("live-time").textContent = `${hh}:${mm}:${ss}`;
  }
  tick();
  setInterval(tick, 1000);
}

// ─── Sidebar active state ────────────────────────────────────────────────────
function setActive(el) {
  document.querySelectorAll(".nav-link").forEach(a => a.classList.remove("active"));
  el.classList.add("active");
}

// ─── Update metric counters with animation ───────────────────────────────────
function animateCounter(elementId, newValue) {
  const el = document.getElementById(elementId);
  const current = parseInt(el.textContent.replace(/,/g, ""), 10);
  const diff     = newValue - current;
  const steps    = 20;
  const stepVal  = diff / steps;
  let   count    = 0;

  const timer = setInterval(() => {
    count++;
    const next = Math.round(current + stepVal * count);
    el.textContent = next.toLocaleString("en-US");
    if (count >= steps) {
      el.textContent = newValue.toLocaleString("en-US");
      clearInterval(timer);
    }
  }, 30);
}

// ─── Main Fraud Scan function ────────────────────────────────────────────────
function runFraudScan() {
  const btn         = document.getElementById("scan-btn");
  const scanBanner  = document.getElementById("scan-banner");
  const foundBanner = document.getElementById("found-banner");
  const foundMsg    = document.getElementById("found-msg");
  const tbody       = document.getElementById("tx-body");
  const badgeEl     = document.getElementById("badge-count");

  // Reset banners
  scanBanner.classList.remove("show");
  foundBanner.classList.remove("show");

  // Disable button & show scanning state
  btn.disabled = true;
  btn.innerHTML = `<i class="fa-solid fa-circle-notch spin"></i> Scanning…`;

  scanBanner.classList.add("show");

  // Scroll to banner smoothly
  scanBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });

  // Simulate async scan delay (1.8 – 2.4 s)
  const delay = 1800 + Math.random() * 600;

  setTimeout(() => {
    // ── Pick next fraud transaction from pool (cycle) ──
    const fraud   = fraudPool[fraudPoolIndex % fraudPool.length];
    fraudPoolIndex++;
    scanCount++;

    const newTx = {
      date:      todayStr(),
      accountId: fraud.accountId,
      vendor:    fraud.vendor,
      amount:    fraud.amount,
      risk:      "high",
      reason:    fraud.reason,
    };

    // Insert new row at TOP of table
    const newRow = buildRow(newTx, true);
    tbody.insertBefore(newRow, tbody.firstChild);

    // Update counters
    totalTransactions += Math.floor(Math.random() * 15) + 5;
    fraudCount        += 1;
    riskAccounts      += 1;

    animateCounter("total-tx",      totalTransactions);
    animateCounter("fraud-count",   fraudCount);
    animateCounter("risk-accounts", riskAccounts);

    // Update badge
    badgeEl.textContent = fraudCount;

    // Update delta text
    document.getElementById("total-delta").textContent = `+${Math.floor(Math.random() * 30 + 10)} this session`;
    document.getElementById("fraud-delta").textContent  = `${fraudCount} active flags detected`;

    // Update session ID
    document.getElementById("scan-id").textContent = `SESSION: ${genSessionId()}`;

    updateRowCount();

    // Swap banners
    scanBanner.classList.remove("show");
    foundMsg.textContent = `⚠ Fraudulent transaction detected — ${fraud.vendor} flagged for "${fraud.reason}". Row added below.`;
    foundBanner.classList.add("show");
    foundBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });

    // Re-enable button
    btn.disabled = false;
    btn.innerHTML = `<i class="fa-solid fa-radar"></i> Run Fraud Scan`;

    // Auto-hide found banner after 6 seconds
    setTimeout(() => foundBanner.classList.remove("show"), 6000);

  }, delay);
}

// ─── Init ────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  initTable();
  startClock();
  document.getElementById("scan-id").textContent = `SESSION: ${genSessionId()}`;
});
