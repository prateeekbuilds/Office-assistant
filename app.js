/**
 * ============================================================================
 * REGISTER — GST & ITR OFFICE ASSISTANT
 * Core Application Engine & Indian Statutory Tax Rules
 * ============================================================================
 */

(function () {
  "use strict";

  // ==========================================================================
  // 1. STATUTORY INDIAN TAX CONSTANTS & STATE DIRECTORY
  // ==========================================================================
  const GST_STATES = {
    "01": { name: "Jammu & Kashmir", cat: 2 },
    "02": { name: "Himachal Pradesh", cat: 2 },
    "03": { name: "Punjab", cat: 2 },
    "04": { name: "Chandigarh", cat: 2 },
    "05": { name: "Uttarakhand", cat: 2 },
    "06": { name: "Haryana", cat: 2 },
    "07": { name: "Delhi", cat: 2 },
    "08": { name: "Rajasthan", cat: 2 },
    "09": { name: "Uttar Pradesh", cat: 2 },
    "10": { name: "Bihar", cat: 2 },
    "11": { name: "Sikkim", cat: 2 },
    "12": { name: "Arunachal Pradesh", cat: 2 },
    "13": { name: "Nagaland", cat: 2 },
    "14": { name: "Manipur", cat: 2 },
    "15": { name: "Mizoram", cat: 2 },
    "16": { name: "Tripura", cat: 2 },
    "17": { name: "Meghalaya", cat: 2 },
    "18": { name: "Assam", cat: 2 },
    "19": { name: "West Bengal", cat: 2 },
    "20": { name: "Jharkhand", cat: 2 },
    "21": { name: "Odisha", cat: 2 },
    "22": { name: "Chhattisgarh", cat: 1 },
    "23": { name: "Madhya Pradesh", cat: 1 },
    "24": { name: "Gujarat", cat: 1 },
    "26": { name: "Dadra & Nagar Haveli and Daman & Diu", cat: 1 },
    "27": { name: "Maharashtra", cat: 1 },
    "29": { name: "Karnataka", cat: 1 },
    "30": { name: "Goa", cat: 1 },
    "31": { name: "Lakshadweep", cat: 1 },
    "32": { name: "Kerala", cat: 1 },
    "33": { name: "Tamil Nadu", cat: 1 },
    "34": { name: "Puducherry", cat: 1 },
    "35": { name: "Andaman & Nicobar Islands", cat: 1 },
    "36": { name: "Telangana", cat: 1 },
    "37": { name: "Andhra Pradesh", cat: 1 },
    "38": { name: "Ladakh", cat: 2 }
  };

  const PAN_ENTITY_TYPES = {
    "C": "Company (Pvt Ltd / Ltd)",
    "P": "Individual / Proprietorship",
    "H": "HUF (Hindu Undivided Family)",
    "F": "Partnership Firm / LLP",
    "A": "AOP (Association of Persons)",
    "T": "Trust",
    "B": "BOI (Body of Individuals)",
    "L": "Local Authority",
    "J": "Artificial Juridical Person",
    "G": "Government Agency"
  };

  const DEFAULT_CHECKLIST_TEMPLATES = {
    gst_regular: [
      "Sales Register & B2B/B2C Tax Invoices",
      "Purchase Register & Raw Material Bills",
      "GSTR-2B ITC Statement Download & Books Tally",
      "Bank Statements with Narration / UPI Tally",
      "Credit & Debit Notes (Sales & Purchase)",
      "E-way Bill Register Reconciliation"
    ],
    gst_qrmp: [
      "Quarterly Sales Invoices (Month 1, 2 & 3)",
      "Monthly B2B Invoices for IFF Upload",
      "Purchase Invoices & GSTR-2B Statement",
      "PMT-06 Monthly Challan Payment Receipts"
    ],
    gst_composition: [
      "Quarterly Turnover Sales Summary",
      "Inward Supplies Subject to Reverse Charge (RCM)",
      "Bank Statement for Current Quarter",
      "CMP-08 Challan Payment Acknowledgement"
    ],
    itr_salaried: [
      "Form 16 (Part A & Part B) from Employer",
      "Annual Information Statement (AIS) & TIS",
      "Form 26AS Tax Credit Statement",
      "Savings Bank & Fixed Deposit (FD) Interest Certificates",
      "Housing Loan Principal & Interest Certificate",
      "Chapter VI-A Deductions Proof (80C, 80D Mediclaim, 80G)",
      "Capital Gain / Mutual Fund / Demat Annual Statement"
    ],
    itr_business: [
      "Profit & Loss Account and Balance Sheet",
      "Bank Statements for all current & savings accounts",
      "GSTR-9 / GSTR-3B Annual Turnover Reconciliation",
      "Form 26AS / AIS / TIS for TDS Reconciliation",
      "Depreciation Schedule on Fixed Assets",
      "Cash Book Summary & Loan Confirmation Accounts"
    ]
  };

  const SAMPLE_CLIENTS = [
    {
      id: "cl_ramesh",
      name: "Rameshwaram Industrial Traders LLP",
      tradeName: "Rameshwaram Metals",
      gstin: "27AAACR1234F1Z5",
      pan: "AAACR1234F",
      stateCode: "27",
      gstScheme: "Regular-Monthly",
      itrCategory: "ITR-5 (Firm/LLP)",
      contactPerson: "Ramesh Kumar Sharma",
      phone: "9820012345",
      email: "rameshwaram.metals@gmail.com",
      feeAmount: 3500,
      paymentStatus: "paid",
      portalUserId: "ramesh_metals_gst",
      notes: "LUT valid for FY 2025-26. Regular inter-state supply to Gujarat.",
      documents: [
        { id: "d1", name: "Sales Register & B2B/B2C Tax Invoices", received: true },
        { id: "d2", name: "Purchase Register & Raw Material Bills", received: true },
        { id: "d3", name: "GSTR-2B ITC Statement Download & Books Tally", received: true },
        { id: "d4", name: "Bank Statements with Narration / UPI Tally", received: false },
        { id: "d5", name: "Credit & Debit Notes (Sales & Purchase)", received: false }
      ],
      filingHistory: {
        "2026-03": {
          gstr1: { stage: "filed", arn: "AA2703260012948", filedDate: "2026-04-10", taxPaid: 0 },
          gstr3b: { stage: "draft", arn: "", filedDate: "", taxPaid: 45200 }
        },
        "2026-02": {
          gstr1: { stage: "filed", arn: "AA2702260098124", filedDate: "2026-03-09", taxPaid: 0 },
          gstr3b: { stage: "filed", arn: "AA2702260114582", filedDate: "2026-03-19", taxPaid: 52100 }
        }
      }
    },
    {
      id: "cl_sharma_tex",
      name: "Sharma Textiles & Fabrics",
      tradeName: "Sharma Silks",
      gstin: "24AAYPS5678Q1Z2",
      pan: "AAYPS5678Q",
      stateCode: "24",
      gstScheme: "QRMP-Quarterly",
      itrCategory: "ITR-3/4 (Non-Audit)",
      contactPerson: "Pradeep Sharma",
      phone: "9898011223",
      email: "sharmasilks.surat@yahoo.com",
      feeAmount: 2000,
      paymentStatus: "pending",
      portalUserId: "sharma_silks24",
      notes: "QRMP Category 1 (Gujarat). 3B due on 22nd after quarter end.",
      documents: [
        { id: "d1", name: "Quarterly Sales Invoices (Month 1, 2 & 3)", received: true },
        { id: "d2", name: "Monthly B2B Invoices for IFF Upload", received: true },
        { id: "d3", name: "Purchase Invoices & GSTR-2B Statement", received: false },
        { id: "d4", name: "PMT-06 Monthly Challan Payment Receipts", received: false }
      ],
      filingHistory: {}
    },
    {
      id: "cl_agarwal_sweets",
      name: "Agarwal Sweets & Namkeen",
      tradeName: "Agarwal Bikaneri",
      gstin: "08ABKPA9876C1ZK",
      pan: "ABKPA9876C",
      stateCode: "08",
      gstScheme: "Composition",
      itrCategory: "ITR-3/4 (Non-Audit)",
      contactPerson: "Gopal Agarwal",
      phone: "9414019283",
      email: "gopal.agarwal.jpr@gmail.com",
      feeAmount: 1500,
      paymentStatus: "paid",
      portalUserId: "agarwal_bikaner_08",
      notes: "Composition 1% tax on turnover. File CMP-08 quarterly.",
      documents: [
        { id: "d1", name: "Quarterly Turnover Sales Summary", received: true },
        { id: "d2", name: "Inward Supplies Subject to Reverse Charge (RCM)", received: true },
        { id: "d3", name: "Bank Statement for Current Quarter", received: true },
        { id: "d4", name: "CMP-08 Challan Payment Acknowledgement", received: true }
      ],
      filingHistory: {}
    },
    {
      id: "cl_dr_priya",
      name: "Dr. Priya V. Sharma Clinic",
      tradeName: "Apex Dental Care",
      gstin: "",
      pan: "AKZPS4567M",
      stateCode: "07",
      gstScheme: "Non-GST",
      itrCategory: "ITR-3/4 (Non-Audit)",
      contactPerson: "Dr. Priya Sharma",
      phone: "9811099887",
      email: "drpriyasharma@gmail.com",
      feeAmount: 4000,
      paymentStatus: "pending",
      portalUserId: "priya_tax_delhi",
      notes: "Presumptive taxation under Sec 44ADA (50% gross receipts).",
      documents: [
        { id: "d1", name: "Bank Statements for all current & savings accounts", received: true },
        { id: "d2", name: "Form 26AS / AIS / TIS for TDS Reconciliation", received: true },
        { id: "d3", name: "Depreciation Schedule on Fixed Assets", received: false },
        { id: "d4", name: "Chapter VI-A Deductions Proof (80C, 80D Mediclaim, 80G)", received: false }
      ],
      filingHistory: {}
    }
  ];

  // ==========================================================================
  // 2. STATE MANAGEMENT & STORAGE LAYER
  // ==========================================================================
  const STORAGE_KEY = "gst_office_register_v2";

  const state = {
    clients: [],
    selectedClientId: null,
    activeTab: "overview",
    searchQuery: "",
    filter: "all",
    theme: "light",
    selectedFY: "2025-26"
  };

  function uid() {
    return "cl_" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  }

  function saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.clients));
    } catch (err) {
      console.warn("LocalStorage save error:", err);
    }
  }

  function loadFromStorage() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        state.clients = JSON.parse(data);
      } else {
        state.clients = JSON.parse(JSON.stringify(SAMPLE_CLIENTS));
        saveToStorage();
      }
    } catch (err) {
      console.warn("LocalStorage load error, initializing sample data", err);
      state.clients = JSON.parse(JSON.stringify(SAMPLE_CLIENTS));
    }

    if (state.clients.length > 0 && !state.selectedClientId) {
      state.selectedClientId = state.clients[0].id;
    }
  }

  // ==========================================================================
  // 3. STATUTORY INDIAN TAX CALENDAR COMPUTATION ENGINE
  // ==========================================================================
  function getIndianTaxDueDates(client, targetDate = new Date()) {
    const today = new Date(targetDate);
    today.setHours(0, 0, 0, 0);

    const year = today.getFullYear();
    const month = today.getMonth(); // 0-indexed (0 = Jan)

    let results = [];

    // Monthly GST (GSTR-1 on 11th, GSTR-3B on 20th)
    if (client.gstScheme === "Regular-Monthly") {
      // GSTR-1 Due Date (11th of current month for last month)
      const gstr1Date = new Date(year, month, 11);
      if (today.getDate() > 11) {
        gstr1Date.setMonth(gstr1Date.getMonth() + 1);
      }
      results.push({
        type: "GSTR-1",
        date: formatDateIso(gstr1Date),
        desc: "Monthly Outward Supplies",
        days: daysBetween(today, gstr1Date)
      });

      // GSTR-3B Due Date (20th of current month for last month)
      const gstr3bDate = new Date(year, month, 20);
      if (today.getDate() > 20) {
        gstr3bDate.setMonth(gstr3bDate.getMonth() + 1);
      }
      results.push({
        type: "GSTR-3B",
        date: formatDateIso(gstr3bDate),
        desc: "Monthly Summary & Tax Payment",
        days: daysBetween(today, gstr3bDate)
      });
    }

    // QRMP GST (GSTR-1 on 13th, GSTR-3B on 22nd or 24th)
    else if (client.gstScheme === "QRMP-Quarterly") {
      const stateInfo = GST_STATES[client.stateCode] || { cat: 1 };
      const day3B = stateInfo.cat === 1 ? 22 : 24;

      // Quarter end months: Mar(2), Jun(5), Sep(8), Dec(11)
      // Next month after quarter: Apr(3), Jul(6), Oct(9), Jan(0)
      const quarterNextMonths = [0, 3, 6, 9];
      let nextDueMonth = quarterNextMonths.find(m => m >= month);
      let dueYear = year;
      if (nextDueMonth === undefined) {
        nextDueMonth = 0;
        dueYear = year + 1;
      }

      const qrmp3bDate = new Date(dueYear, nextDueMonth, day3B);
      if (today > qrmp3bDate) {
        const nextIdx = (quarterNextMonths.indexOf(nextDueMonth) + 1) % 4;
        nextDueMonth = quarterNextMonths[nextIdx];
        if (nextDueMonth === 0) dueYear++;
        qrmp3bDate.setFullYear(dueYear, nextDueMonth, day3B);
      }

      results.push({
        type: `GSTR-3B (QRMP Cat-${stateInfo.cat})`,
        date: formatDateIso(qrmp3bDate),
        desc: `Quarterly Return (Category ${stateInfo.cat} State: ${day3B}th)`,
        days: daysBetween(today, qrmp3bDate)
      });
    }

    // Composition GST (CMP-08 on 18th of month following quarter)
    else if (client.gstScheme === "Composition") {
      const quarterNextMonths = [0, 3, 6, 9];
      let nextDueMonth = quarterNextMonths.find(m => m >= month);
      let dueYear = year;
      if (nextDueMonth === undefined) {
        nextDueMonth = 0;
        dueYear = year + 1;
      }

      const cmp08Date = new Date(dueYear, nextDueMonth, 18);
      if (today > cmp08Date) {
        const nextIdx = (quarterNextMonths.indexOf(nextDueMonth) + 1) % 4;
        nextDueMonth = quarterNextMonths[nextIdx];
        if (nextDueMonth === 0) dueYear++;
        cmp08Date.setFullYear(dueYear, nextDueMonth, 18);
      }

      results.push({
        type: "CMP-08",
        date: formatDateIso(cmp08Date),
        desc: "Composition Quarterly Statement",
        days: daysBetween(today, cmp08Date)
      });
    }

    // Income Tax Due Dates
    let itrMonth = 6; // July (month index 6)
    let itrDay = 31;
    let itrLabel = "ITR (Non-Audit)";

    if (client.itrCategory && client.itrCategory.includes("Audit")) {
      itrMonth = 9; // October (month index 9)
      itrDay = 31;
      itrLabel = "ITR (Tax Audit 44AB)";
    }

    let itrDate = new Date(year, itrMonth, itrDay);
    if (today > itrDate) {
      itrDate = new Date(year + 1, itrMonth, itrDay);
    }

    results.push({
      type: itrLabel,
      date: formatDateIso(itrDate),
      desc: "Annual Income Tax Return",
      days: daysBetween(today, itrDate)
    });

    // Sort by nearest due date
    results.sort((a, b) => a.days - b.days);
    return results;
  }

  function daysBetween(d1, d2) {
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.round((d2.getTime() - d1.getTime()) / oneDay);
  }

  function formatDateIso(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatDateDisplay(isoStr) {
    if (!isoStr) return "Not set";
    const [y, m, d] = isoStr.split("-");
    const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function formatCurrency(num) {
    if (isNaN(num) || num === null) return "₹0";
    return "₹" + Number(num).toLocaleString("en-IN");
  }

  // ==========================================================================
  // 4. CLIENT LOGIC & CHECKS
  // ==========================================================================
  function getClient(id) {
    return state.clients.find(c => c.id === id);
  }

  function getClientDocProgress(client) {
    const docs = client.documents || [];
    if (!docs.length) return { received: 0, total: 0, pct: 100, pendingCount: 0 };
    const received = docs.filter(d => d.received).length;
    return {
      received,
      total: docs.length,
      pct: Math.round((received / docs.length) * 100),
      pendingCount: docs.length - received
    };
  }

  function getClientUrgency(client) {
    const dueDates = getIndianTaxDueDates(client);
    const nearest = dueDates[0];
    if (!nearest) return { status: "ok", days: 999, label: "On Track" };

    if (nearest.days < 0) {
      return { status: "overdue", days: nearest.days, label: `${Math.abs(nearest.days)}d Overdue` };
    } else if (nearest.days <= 3) {
      return { status: "due-soon", days: nearest.days, label: nearest.days === 0 ? "Due Today" : `Due in ${nearest.days}d` };
    } else if (nearest.days <= 7) {
      return { status: "warning", days: nearest.days, label: `Due in ${nearest.days}d` };
    }
    return { status: "ok", days: nearest.days, label: `Due in ${nearest.days}d` };
  }

  // ==========================================================================
  // 5. DOM RENDERING PIPELINE
  // ==========================================================================
  function renderAll() {
    renderTopHighlights();
    renderStatutoryStrip();
    renderSidebarList();
    renderMainFolio();
  }

  function renderTopHighlights() {
    const container = document.getElementById("statutoryHighlights");
    if (!container) return;

    let overdueCount = 0;
    let dueSoonCount = 0;
    let missingDocsCount = 0;

    state.clients.forEach(c => {
      const urgency = getClientUrgency(c);
      if (urgency.status === "overdue") overdueCount++;
      else if (urgency.status === "due-soon") dueSoonCount++;

      const prog = getClientDocProgress(c);
      if (prog.pendingCount > 0) missingDocsCount++;
    });

    container.innerHTML = `
      <div class="stat-pill ${overdueCount > 0 ? 'alert' : ''}">
        <span>🔴 ${overdueCount} Overdue</span>
      </div>
      <div class="stat-pill ${dueSoonCount > 0 ? 'alert' : ''}">
        <span>⏰ ${dueSoonCount} Due ≤ 3 Days</span>
      </div>
      <div class="stat-pill">
        <span>📄 ${missingDocsCount} Clients Missing Docs</span>
      </div>
    `;
  }

  function renderStatutoryStrip() {
    const container = document.getElementById("deadlineMarquee");
    if (!container) return;

    const today = new Date();
    const currentMonthName = today.toLocaleString("en-IN", { month: "short" });

    const upcomingStatutory = [
      { label: `GSTR-1 (${currentMonthName})`, date: "11th", desc: "Monthly Outward Supplies", urgent: today.getDate() > 8 && today.getDate() <= 11 },
      { label: `IFF / GSTR-1 QRMP`, date: "13th", desc: "Invoice Furnishing Facility", urgent: today.getDate() > 10 && today.getDate() <= 13 },
      { label: `GSTR-2B Statement`, date: "14th", desc: "Auto-drafted ITC Available", urgent: false },
      { label: `CMP-08 (Composition)`, date: "18th", desc: "Quarterly Tax Payment", urgent: false },
      { label: `GSTR-3B Regular`, date: "20th", desc: "Monthly Return & Tax", urgent: today.getDate() > 16 && today.getDate() <= 20 },
      { label: `GSTR-3B QRMP Cat-1`, date: "22nd", desc: "MH, GJ, KA, TN, AP, TS, KL", urgent: false },
      { label: `GSTR-3B QRMP Cat-2`, date: "24th", desc: "DL, UP, HR, RJ, PB, WB, BR", urgent: false },
      { label: `ITR Non-Audit`, date: "31st July", desc: "Salaried & Business", urgent: false }
    ];

    container.innerHTML = upcomingStatutory.map(item => `
      <span class="deadline-tag ${item.urgent ? 'urgent' : ''}">
        <strong>${item.label}:</strong> ${item.date} &bull; <small>${item.desc}</small>
      </span>
    `).join("");
  }

  function renderSidebarList() {
    const listEl = document.getElementById("clientList");
    const countBadge = document.getElementById("clientCountBadge");
    if (!listEl) return;

    let filtered = state.clients.filter(c => {
      // Search match
      if (state.searchQuery) {
        const q = state.searchQuery.toLowerCase();
        const matchName = (c.name || "").toLowerCase().includes(q);
        const matchTrade = (c.tradeName || "").toLowerCase().includes(q);
        const matchGstin = (c.gstin || "").toLowerCase().includes(q);
        const matchPan = (c.pan || "").toLowerCase().includes(q);
        if (!matchName && !matchTrade && !matchGstin && !matchPan) return false;
      }

      // Filter pills
      if (state.filter === "dueSoon") {
        const urg = getClientUrgency(c);
        return urg.days <= 7 && urg.days >= 0;
      }
      if (state.filter === "overdue") {
        const urg = getClientUrgency(c);
        return urg.days < 0;
      }
      if (state.filter === "docsPending") {
        const prog = getClientDocProgress(c);
        return prog.pendingCount > 0;
      }
      if (state.filter === "monthly") return c.gstScheme === "Regular-Monthly";
      if (state.filter === "qrmp") return c.gstScheme === "QRMP-Quarterly";
      if (state.filter === "composition") return c.gstScheme === "Composition";
      if (state.filter === "itr") return c.gstScheme === "Non-GST";

      return true;
    });

    if (countBadge) {
      countBadge.textContent = `${filtered.length} / ${state.clients.length}`;
    }

    if (!filtered.length) {
      listEl.innerHTML = `
        <div style="padding: 24px 12px; text-align: center; color: var(--ink-muted); font-size: 13px;">
          No matching clients found in register.<br>
          <small>Try clearing search or filter.</small>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered.map(c => {
      const isSelected = c.id === state.selectedClientId;
      const urgency = getClientUrgency(c);
      const prog = getClientDocProgress(c);

      let dotColor = "dot-green";
      if (urgency.status === "overdue") dotColor = "dot-red";
      else if (urgency.status === "due-soon" || urgency.status === "warning") dotColor = "dot-amber";

      let schemeClass = "scheme-regular";
      let schemeLabel = "REG";
      if (c.gstScheme === "QRMP-Quarterly") { schemeClass = "scheme-qrmp"; schemeLabel = "QRMP"; }
      else if (c.gstScheme === "Composition") { schemeClass = "scheme-comp"; schemeLabel = "COMP"; }
      else if (c.gstScheme === "Non-GST") { schemeClass = "scheme-itr"; schemeLabel = "ITR"; }

      return `
        <div class="client-item ${isSelected ? 'active' : ''}" data-client-id="${c.id}" role="button" tabindex="0">
          <div class="client-row-top">
            <span class="client-item-name">${escapeHtml(c.name)}</span>
            <span class="scheme-tag ${schemeClass}">${schemeLabel}</span>
          </div>
          <div class="client-row-meta">
            <span class="client-item-gstin">${escapeHtml(c.gstin || c.pan || "No ID")}</span>
            <span class="deadline-pill-mini">
              <span class="dot-status ${dotColor}"></span>
              ${urgency.label}
            </span>
          </div>
          <div style="font-size: 10.5px; color: var(--ink-muted); display: flex; justify-content: space-between;">
            <span>Docs: ${prog.received}/${prog.total}</span>
            <span>Fee: ${c.paymentStatus === 'paid' ? '✅ Paid' : '⏳ Pending'}</span>
          </div>
        </div>
      `;
    }).join("");

    // Add click listeners
    listEl.querySelectorAll(".client-item").forEach(el => {
      el.addEventListener("click", () => {
        state.selectedClientId = el.dataset.clientId;
        renderAll();
      });
    });
  }

  function renderMainFolio() {
    const mainEl = document.getElementById("mainContent");
    if (!mainEl) return;

    const client = getClient(state.selectedClientId);

    if (!client) {
      renderWelcomeDashboard(mainEl);
      return;
    }

    const dueDates = getIndianTaxDueDates(client);
    const nextDue = dueDates[0] || { type: "N/A", date: "N/A", days: 0, desc: "" };
    const prog = getClientDocProgress(client);
    const urgency = getClientUrgency(client);

    const stateObj = GST_STATES[client.stateCode] || { name: "Not Specified", cat: 1 };

    mainEl.innerHTML = `
      <div class="ledger-folio">
        
        <!-- FOLIO HEADER -->
        <div class="folio-header">
          <div class="folio-title-area">
            <h1>${escapeHtml(client.name)}</h1>
            ${client.tradeName ? `<div class="folio-trade-name">Trade Name: ${escapeHtml(client.tradeName)}</div>` : ''}
            <div class="folio-tags-row">
              <span class="folio-tag">GSTIN: <strong class="mono">${escapeHtml(client.gstin || "Unregistered")}</strong></span>
              <span class="folio-tag">PAN: <strong class="mono">${escapeHtml(client.pan || "—")}</strong></span>
              <span class="folio-tag">State: <strong>${stateObj.name} (${client.stateCode || "—"})</strong></span>
              <span class="folio-tag">Scheme: <strong>${client.gstScheme}</strong></span>
            </div>
          </div>

          <div class="folio-header-actions">
            <button class="btn-action btn-whatsapp-action" id="btnFolioWhatsApp">
              💬 WhatsApp Reminder
            </button>
            <button class="btn-action" id="btnEditClient">
              ✏️ Edit Master
            </button>
            <button class="btn-action btn-danger" id="btnDeleteClient">
              🗑️ Delete
            </button>
          </div>
        </div>

        <!-- FOLIO TABS -->
        <div class="folio-tabs">
          <button class="tab-link ${state.activeTab === 'overview' ? 'active' : ''}" data-tab="overview">
            📖 Account Overview
          </button>
          <button class="tab-link ${state.activeTab === 'filingMatrix' ? 'active' : ''}" data-tab="filingMatrix">
            📅 Filing Matrix &amp; ARN Tracker
          </button>
          <button class="tab-link ${state.activeTab === 'documents' ? 'active' : ''}" data-tab="documents">
            📄 Document Checklist <span class="tab-badge">${prog.received}/${prog.total}</span>
          </button>
          <button class="tab-link ${state.activeTab === 'auditSanity' ? 'active' : ''}" data-tab="auditSanity">
            🔍 Tax Audit &amp; Sanity Check
          </button>
        </div>

        <!-- TAB CONTENT AREA -->
        <div class="folio-body">
          <div class="tab-content ${state.activeTab === 'overview' ? 'active' : ''}" id="tab-overview">
            ${renderOverviewTabContent(client, nextDue, dueDates, prog)}
          </div>

          <div class="tab-content ${state.activeTab === 'filingMatrix' ? 'active' : ''}" id="tab-filingMatrix">
            ${renderFilingMatrixTabContent(client)}
          </div>

          <div class="tab-content ${state.activeTab === 'documents' ? 'active' : ''}" id="tab-documents">
            ${renderDocumentsTabContent(client, prog)}
          </div>

          <div class="tab-content ${state.activeTab === 'auditSanity' ? 'active' : ''}" id="tab-auditSanity">
            ${renderAuditTabContent(client)}
          </div>
        </div>

      </div>
    `;

    bindFolioEvents(client);
  }

  function renderWelcomeDashboard(mainEl) {
    const totalClients = state.clients.length;
    const monthlyCount = state.clients.filter(c => c.gstScheme === "Regular-Monthly").length;
    const qrmpCount = state.clients.filter(c => c.gstScheme === "QRMP-Quarterly").length;
    const compCount = state.clients.filter(c => c.gstScheme === "Composition").length;

    mainEl.innerHTML = `
      <div class="welcome-dashboard">
        <div class="welcome-hero">
          <h1>बहीखाता &bull; GST &amp; ITR Office Register</h1>
          <p>
            Welcome to your comprehensive Indian Tax Practice Assistant. Keep client GSTINs, statutory return due dates, 
            GSTR-1 &amp; GSTR-3B month-by-month filing progress, document checklists, and ARN references completely synchronized 
            and safely stored on your workstation.
          </p>
          <div class="quick-actions-bar" style="margin-top: 18px;">
            <button class="btn-hero" id="btnHeroAddClient">+ Create New Client Entry</button>
            <button class="btn-hero-ghost" id="btnHeroAudit">🔍 Run Offline Tax Math Audit</button>
            <button class="btn-hero-ghost" id="btnHeroBackup">💾 Data Backup Suite</button>
          </div>
        </div>

        <div class="stat-grid-4">
          <div class="stat-card">
            <span class="stat-card-title">Total Active Clients</span>
            <span class="stat-card-value">${totalClients}</span>
            <span class="stat-card-sub">In permanent local ledger</span>
          </div>
          <div class="stat-card">
            <span class="stat-card-title">Monthly Regular GST</span>
            <span class="stat-card-value">${monthlyCount}</span>
            <span class="stat-card-sub">11th (GSTR-1) &amp; 20th (3B)</span>
          </div>
          <div class="stat-card">
            <span class="stat-card-title">QRMP Quarterly Scheme</span>
            <span class="stat-card-value">${qrmpCount}</span>
            <span class="stat-card-sub">22nd / 24th due dates</span>
          </div>
          <div class="stat-card">
            <span class="stat-card-title">Composition Scheme</span>
            <span class="stat-card-value">${compCount}</span>
            <span class="stat-card-sub">CMP-08 quarterly on 18th</span>
          </div>
        </div>
      </div>
    `;

    document.getElementById("btnHeroAddClient")?.addEventListener("click", openAddClientModal);
    document.getElementById("btnHeroAudit")?.addEventListener("click", openAuditModal);
    document.getElementById("btnHeroBackup")?.addEventListener("click", openBackupModal);
  }

  function renderOverviewTabContent(client, nextDue, dueDates, prog) {
    const payBadgeClass = client.paymentStatus === "paid" ? "badge-paid" : (client.paymentStatus === "pending" ? "badge-pending" : "badge-overdue");
    const payBadgeText = client.paymentStatus === "paid" ? "Paid ✅" : (client.paymentStatus === "pending" ? "Payment Pending ⏳" : "Payment Overdue ⚠️");

    return `
      <div class="detail-grid-3">
        <div class="detail-item">
          <span class="detail-label">Next Statutory Due Date</span>
          <span class="detail-value" style="color: var(--ledger); font-weight: 700;">
            ${nextDue.type} &mdash; ${formatDateDisplay(nextDue.date)}
          </span>
          <small style="color: var(--ink-muted);">${nextDue.desc} (${nextDue.days >= 0 ? nextDue.days + ' days left' : Math.abs(nextDue.days) + ' days overdue'})</small>
        </div>

        <div class="detail-item">
          <span class="detail-label">Filing Frequency &amp; Scheme</span>
          <span class="detail-value">${client.gstScheme}</span>
          <small style="color: var(--ink-muted);">${client.itrCategory || "General ITR"}</small>
        </div>

        <div class="detail-item">
          <span class="detail-label">Client Billing &amp; Professional Fee</span>
          <span class="detail-value">${formatCurrency(client.feeAmount || 0)}</span>
          <div><span class="status-badge ${payBadgeClass}">${payBadgeText}</span></div>
        </div>

        <div class="detail-item">
          <span class="detail-label">Contact Person</span>
          <span class="detail-value">${escapeHtml(client.contactPerson || "Not recorded")}</span>
        </div>

        <div class="detail-item">
          <span class="detail-label">Mobile / WhatsApp</span>
          <span class="detail-value mono">${escapeHtml(client.phone || "Not recorded")}</span>
        </div>

        <div class="detail-item">
          <span class="detail-label">Email Address</span>
          <span class="detail-value">${escapeHtml(client.email || "Not recorded")}</span>
        </div>
      </div>

      <!-- UPCOMING STATUTORY CALENDAR FOR THIS CLIENT -->
      <div style="background: var(--paper-subtle); border: 1px solid var(--paper-line); border-radius: var(--radius-sm); padding: 14px 18px; margin-bottom: 20px;">
        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: var(--ink-secondary); margin-bottom: 8px;">
          📅 Upcoming Tax Milestones for ${escapeHtml(client.name)}
        </div>
        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          ${dueDates.map(d => `
            <div style="background: var(--paper-card); border: 1px solid var(--paper-line); padding: 6px 12px; border-radius: 4px; font-size: 12px;">
              <strong>${d.type}:</strong> ${formatDateDisplay(d.date)}
              <span style="color: ${d.days < 0 ? 'var(--due-red)' : (d.days <= 3 ? 'var(--ochre)' : 'var(--stamp-green)')}; font-weight: 600;">
                (${d.days < 0 ? Math.abs(d.days) + 'd overdue' : d.days + 'd left'})
              </span>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- PORTAL VAULT BOX -->
      <div class="vault-box">
        <div class="vault-title">🔒 Confidential Tax Portal Vault</div>
        <div class="detail-grid-3" style="margin-bottom: 0;">
          <div class="detail-item">
            <span class="detail-label">GST / Income Tax Portal User ID</span>
            <span class="detail-value mono">${escapeHtml(client.portalUserId || "Not stored")}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">PAN Card Entity Structure</span>
            <span class="detail-value">${PAN_ENTITY_TYPES[(client.pan || "").charAt(3)] || "General Entity"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Document Readiness</span>
            <span class="detail-value">${prog.pct}% Ready (${prog.received}/${prog.total} received)</span>
          </div>
        </div>
      </div>

      <!-- NOTES CONTAINER -->
      <div class="notes-container">
        <div style="display: flex; justify-content: space-between; align-items: baseline;">
          <label class="detail-label">Office Practice Notes &amp; Special Instructions</label>
          <span class="save-status-hint" id="notesSavedHint">Auto-saves as you type</span>
        </div>
        <textarea id="folioNotesTextarea" class="notes-textarea" placeholder="Enter special case notes, LUT details, E-way bill portal credentials hint, branch details, or past refund remarks...">${escapeHtml(client.notes || "")}</textarea>
      </div>
    `;
  }

  function renderFilingMatrixTabContent(client) {
    const months = [
      { key: "2026-03", name: "March 2026", q: "Q4" },
      { key: "2026-02", name: "February 2026", q: "Q4" },
      { key: "2026-01", name: "January 2026", q: "Q4" },
      { key: "2025-12", name: "December 2025", q: "Q3" },
      { key: "2025-11", name: "November 2025", q: "Q3" },
      { key: "2025-10", name: "October 2025", q: "Q3" },
      { key: "2025-09", name: "September 2025", q: "Q2" },
      { key: "2025-08", name: "August 2025", q: "Q2" },
      { key: "2025-07", name: "July 2025", q: "Q2" },
      { key: "2025-06", name: "June 2025", q: "Q1" },
      { key: "2025-05", name: "May 2025", q: "Q1" },
      { key: "2025-04", name: "April 2025", q: "Q1" }
    ];

    client.filingHistory = client.filingHistory || {};

    return `
      <div class="matrix-toolbar">
        <div class="matrix-legend">
          <span class="legend-item"><strong>Stage Progression:</strong></span>
          <span class="stage-btn stage-pending">⏳ Docs Pending</span> &rarr;
          <span class="stage-btn stage-received">📥 Docs Received</span> &rarr;
          <span class="stage-btn stage-draft">📝 Draft Ready</span> &rarr;
          <span class="stage-btn stage-paid">💳 Challan Paid</span> &rarr;
          <span class="stage-btn stage-filed">✅ Filed (ARN)</span>
        </div>
        <div>
          <span style="font-size: 11.5px; color: var(--ink-muted);">Click any stage button to advance status</span>
        </div>
      </div>

      <div class="matrix-table-wrapper">
        <table class="matrix-table">
          <thead>
            <tr>
              <th>Period</th>
              <th>GSTR-1 / Outward</th>
              <th>GSTR-3B / Payment</th>
              <th>Tax Paid (₹)</th>
              <th>GSTR-3B ARN Reference</th>
              <th>Filing Date</th>
            </tr>
          </thead>
          <tbody>
            ${months.map(m => {
              const rec = client.filingHistory[m.key] || {};
              const g1 = rec.gstr1 || { stage: "pending", arn: "", filedDate: "", taxPaid: 0 };
              const g3b = rec.gstr3b || { stage: "pending", arn: "", filedDate: "", taxPaid: 0 };

              return `
                <tr data-period="${m.key}">
                  <td>
                    <strong>${m.name}</strong><br>
                    <small style="color: var(--ink-muted);">${m.q}</small>
                  </td>
                  <td>
                    <button class="stage-btn stage-${g1.stage}" data-period="${m.key}" data-type="gstr1">
                      ${getStageLabel(g1.stage)}
                    </button>
                  </td>
                  <td>
                    <button class="stage-btn stage-${g3b.stage}" data-period="${m.key}" data-type="gstr3b">
                      ${getStageLabel(g3b.stage)}
                    </button>
                  </td>
                  <td>
                    <input type="number" class="arn-input matrix-tax-input" data-period="${m.key}" value="${g3b.taxPaid || ''}" placeholder="0" style="width: 90px;" />
                  </td>
                  <td>
                    <input type="text" class="arn-input matrix-arn-input" data-period="${m.key}" value="${escapeHtml(g3b.arn || '')}" placeholder="e.g. AA27..." />
                  </td>
                  <td>
                    <input type="date" class="arn-input matrix-date-input" data-period="${m.key}" value="${g3b.filedDate || ''}" style="width: 120px;" />
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function getStageLabel(stage) {
    switch (stage) {
      case "received": return "📥 Docs Received";
      case "draft": return "📝 Draft Ready";
      case "paid": return "💳 Challan Paid";
      case "filed": return "✅ Filed";
      default: return "⏳ Docs Pending";
    }
  }

  function getNextStage(current) {
    const sequence = ["pending", "received", "draft", "paid", "filed"];
    const idx = sequence.indexOf(current || "pending");
    return sequence[(idx + 1) % sequence.length];
  }

  function renderDocumentsTabContent(client, prog) {
    const docs = client.documents || [];

    return `
      <div class="doc-header-progress">
        <div class="progress-info">
          <strong>${prog.pct}% Ready for Filing</strong> &bull;
          <span style="font-size: 13px; color: var(--ink-secondary);">
            ${prog.received} of ${prog.total} documents received from client
          </span>
        </div>
        <div class="progress-bar-outer">
          <div class="progress-bar-inner" style="width: ${prog.pct}%;"></div>
        </div>
      </div>

      <div class="checklist-list" id="checklistContainer">
        ${docs.length === 0 ? `
          <div style="padding: 20px; text-align: center; color: var(--ink-muted);">
            No checklist items added yet. Add documents below or reset from template.
          </div>
        ` : docs.map(d => `
          <div class="checklist-row ${d.received ? 'received' : ''}" data-doc-id="${d.id}">
            <input type="checkbox" class="checklist-checkbox" ${d.received ? 'checked' : ''} />
            <span class="checklist-name">${escapeHtml(d.name)}</span>
            <button class="checklist-del-btn" title="Remove item">&times;</button>
          </div>
        `).join("")}
      </div>

      <div class="add-doc-form">
        <input type="text" id="newChecklistInput" class="add-doc-input" placeholder="Add custom document required from this client (e.g. June Bank Statement)..." />
        <button class="btn-secondary" id="btnAddChecklistItem">+ Add Item</button>
        <button class="btn-secondary" id="btnResetTemplate">📋 Reset to Scheme Template</button>
      </div>
    `;
  }

  function renderAuditTabContent(client) {
    return `
      <div class="audit-intro">
        Perform instant mathematical and statutory sanity checks on client return data before submission to the GSTN or Income Tax portal.
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
        
        <!-- CARD 1: INSTANT MATH CHECK -->
        <div style="background: var(--paper-subtle); border: 1px solid var(--paper-line); border-radius: var(--radius-sm); padding: 16px;">
          <h3 style="font-size: 14px; font-weight: 700; margin-bottom: 12px; color: var(--ledger);">🧮 Fast Tax Computation &amp; Rate Checker</h3>
          
          <div class="form-group" style="margin-bottom: 8px;">
            <label>Taxable Turnover (₹)</label>
            <input type="number" id="quickAuditTaxable" placeholder="e.g. 500000" />
          </div>

          <div class="form-grid-2" style="margin-bottom: 8px;">
            <div class="form-group">
              <label>CGST Amount (₹)</label>
              <input type="number" id="quickAuditCGST" placeholder="e.g. 45000" />
            </div>
            <div class="form-group">
              <label>SGST Amount (₹)</label>
              <input type="number" id="quickAuditSGST" placeholder="e.g. 45000" />
            </div>
          </div>

          <button class="btn-primary-sm" id="btnRunQuickAudit">Verify Rates &amp; CGST/SGST Equality</button>

          <div id="quickAuditOutput" style="margin-top: 12px; display: none;"></div>
        </div>

        <!-- CARD 2: SECTION 47 LATE FEE CHECK -->
        <div style="background: var(--paper-subtle); border: 1px solid var(--paper-line); border-radius: var(--radius-sm); padding: 16px;">
          <h3 style="font-size: 14px; font-weight: 700; margin-bottom: 12px; color: var(--ledger);">⏰ Section 47 Late Fee &amp; Interest Calculator</h3>
          
          <div class="form-group" style="margin-bottom: 8px;">
            <label>Return Due Date</label>
            <input type="date" id="tabLateFeeDue" />
          </div>

          <div class="form-group" style="margin-bottom: 8px;">
            <label>Actual / Expected Filing Date</label>
            <input type="date" id="tabLateFeeFiling" />
          </div>

          <div class="form-group" style="margin-bottom: 8px;">
            <label>Net Cash Tax Liability (₹)</label>
            <input type="number" id="tabLateFeeTax" placeholder="e.g. 30000" />
          </div>

          <button class="btn-primary-sm" id="btnTabCalcLateFee">Compute Late Fee &amp; Interest @ 18%</button>

          <div id="tabLateFeeOutput" style="margin-top: 12px; display: none;"></div>
        </div>

      </div>
    `;
  }

  // ==========================================================================
  // 6. EVENT BINDING & INTERACTIONS
  // ==========================================================================
  function bindFolioEvents(client) {
    // Tab switching
    document.querySelectorAll(".tab-link").forEach(btn => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        renderAll();
      });
    });

    // Edit client master
    document.getElementById("btnEditClient")?.addEventListener("click", () => {
      openEditClientModal(client);
    });

    // Delete client
    document.getElementById("btnDeleteClient")?.addEventListener("click", () => {
      if (confirm(`Are you sure you want to permanently delete "${client.name}" from the office register? This action cannot be undone.`)) {
        state.clients = state.clients.filter(c => c.id !== client.id);
        state.selectedClientId = state.clients.length > 0 ? state.clients[0].id : null;
        saveToStorage();
        showToast("Client entry removed from register.");
        renderAll();
      }
    });

    // WhatsApp Reminder modal trigger
    document.getElementById("btnFolioWhatsApp")?.addEventListener("click", () => {
      openWhatsAppModal(client);
    });

    // Auto-saving notes
    const notesEl = document.getElementById("folioNotesTextarea");
    if (notesEl) {
      let timeout = null;
      notesEl.addEventListener("input", () => {
        clearTimeout(timeout);
        const hint = document.getElementById("notesSavedHint");
        if (hint) hint.textContent = "Saving changes...";
        timeout = setTimeout(() => {
          client.notes = notesEl.value;
          saveToStorage();
          if (hint) hint.textContent = "All changes saved ✅";
        }, 400);
      });
    }

    // Filing Matrix Actions
    document.querySelectorAll(".matrix-table .stage-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const period = btn.dataset.period;
        const type = btn.dataset.type;

        client.filingHistory = client.filingHistory || {};
        client.filingHistory[period] = client.filingHistory[period] || {};
        client.filingHistory[period][type] = client.filingHistory[period][type] || { stage: "pending", arn: "", filedDate: "", taxPaid: 0 };

        const currentStage = client.filingHistory[period][type].stage;
        const nextStage = getNextStage(currentStage);
        client.filingHistory[period][type].stage = nextStage;

        // If moved to filed, set today's date if empty
        if (nextStage === "filed" && !client.filingHistory[period][type].filedDate) {
          client.filingHistory[period][type].filedDate = formatDateIso(new Date());
        }

        saveToStorage();
        renderAll();
      });
    });

    // Matrix inputs (ARN, Tax, Date)
    document.querySelectorAll(".matrix-arn-input").forEach(input => {
      input.addEventListener("change", () => {
        const period = input.dataset.period;
        client.filingHistory = client.filingHistory || {};
        client.filingHistory[period] = client.filingHistory[period] || {};
        client.filingHistory[period].gstr3b = client.filingHistory[period].gstr3b || { stage: "pending" };
        client.filingHistory[period].gstr3b.arn = input.value.trim();
        saveToStorage();
        showToast("ARN updated.");
      });
    });

    document.querySelectorAll(".matrix-tax-input").forEach(input => {
      input.addEventListener("change", () => {
        const period = input.dataset.period;
        client.filingHistory = client.filingHistory || {};
        client.filingHistory[period] = client.filingHistory[period] || {};
        client.filingHistory[period].gstr3b = client.filingHistory[period].gstr3b || { stage: "pending" };
        client.filingHistory[period].gstr3b.taxPaid = parseFloat(input.value) || 0;
        saveToStorage();
      });
    });

    document.querySelectorAll(".matrix-date-input").forEach(input => {
      input.addEventListener("change", () => {
        const period = input.dataset.period;
        client.filingHistory = client.filingHistory || {};
        client.filingHistory[period] = client.filingHistory[period] || {};
        client.filingHistory[period].gstr3b = client.filingHistory[period].gstr3b || { stage: "pending" };
        client.filingHistory[period].gstr3b.filedDate = input.value;
        saveToStorage();
      });
    });

    // Document Checklist Actions
    document.querySelectorAll(".checklist-checkbox").forEach(chk => {
      chk.addEventListener("change", () => {
        const row = chk.closest(".checklist-row");
        const docId = row.dataset.docId;
        const doc = (client.documents || []).find(d => d.id === docId);
        if (doc) {
          doc.received = chk.checked;
          row.classList.toggle("received", chk.checked);
          saveToStorage();
          renderTopHighlights();
          renderSidebarList();
          // Update progress header
          const prog = getClientDocProgress(client);
          const bar = document.querySelector(".progress-bar-inner");
          if (bar) bar.style.width = `${prog.pct}%`;
          const info = document.querySelector(".progress-info strong");
          if (info) info.textContent = `${prog.pct}% Ready for Filing`;
        }
      });
    });

    document.querySelectorAll(".checklist-del-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const row = btn.closest(".checklist-row");
        const docId = row.dataset.docId;
        client.documents = (client.documents || []).filter(d => d.id !== docId);
        saveToStorage();
        renderAll();
      });
    });

    document.getElementById("btnAddChecklistItem")?.addEventListener("click", () => {
      const input = document.getElementById("newChecklistInput");
      const val = input ? input.value.trim() : "";
      if (!val) return;
      client.documents = client.documents || [];
      client.documents.push({ id: uid(), name: val, received: false });
      saveToStorage();
      renderAll();
    });

    document.getElementById("newChecklistInput")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        document.getElementById("btnAddChecklistItem")?.click();
      }
    });

    document.getElementById("btnResetTemplate")?.addEventListener("click", () => {
      if (confirm("Reset this client's checklist to the standard statutory template for their scheme?")) {
        let tmplKey = "gst_regular";
        if (client.gstScheme === "QRMP-Quarterly") tmplKey = "gst_qrmp";
        else if (client.gstScheme === "Composition") tmplKey = "gst_composition";
        else if (client.gstScheme === "Non-GST") tmplKey = "itr_salaried";

        const template = DEFAULT_CHECKLIST_TEMPLATES[tmplKey] || DEFAULT_CHECKLIST_TEMPLATES.gst_regular;
        client.documents = template.map(t => ({ id: uid(), name: t, received: false }));
        saveToStorage();
        renderAll();
        showToast("Checklist reset to default template.");
      }
    });

    // Quick Audit in tab
    document.getElementById("btnRunQuickAudit")?.addEventListener("click", () => {
      const taxable = parseFloat(document.getElementById("quickAuditTaxable")?.value) || 0;
      const cgst = parseFloat(document.getElementById("quickAuditCGST")?.value) || 0;
      const sgst = parseFloat(document.getElementById("quickAuditSGST")?.value) || 0;
      const outEl = document.getElementById("quickAuditOutput");
      if (!outEl) return;

      outEl.style.display = "block";

      if (taxable <= 0) {
        outEl.innerHTML = `<div class="audit-report audit-warn"><span class="audit-badge audit-warn">Warning</span> Enter a valid taxable value.</div>`;
        return;
      }

      let errors = [];
      let notes = [];

      // Check CGST == SGST
      if (Math.abs(cgst - sgst) > 0.5) {
        errors.push(`❌ <strong>CGST &amp; SGST Mismatch:</strong> CGST (₹${cgst}) ≠ SGST (₹${sgst}). In intra-state supplies, CGST and SGST must be exactly equal.`);
      } else {
        notes.push(`✅ <strong>CGST &amp; SGST Balanced:</strong> Intra-state equality verified.`);
      }

      // Check rate slab
      const totalTax = cgst + sgst;
      const effectiveRate = ((totalTax / taxable) * 100).toFixed(2);
      const recognizedSlabs = [0, 0.1, 1.5, 3, 5, 12, 18, 28];
      const match = recognizedSlabs.find(r => Math.abs(r - parseFloat(effectiveRate)) < 0.15);

      if (match !== undefined) {
        notes.push(`✅ <strong>Standard GST Rate Detected:</strong> ${match}% slab (${(match/2).toFixed(1)}% CGST + ${(match/2).toFixed(1)}% SGST).`);
      } else {
        errors.push(`⚠️ <strong>Non-standard Effective Rate:</strong> ${effectiveRate}% does not match standard slabs (5%, 12%, 18%, 28%). Please verify if mixed-rate supplies or cess apply.`);
      }

      const isClean = errors.length === 0;
      outEl.innerHTML = `
        <div class="audit-report ${isClean ? 'audit-pass' : 'audit-fail'}">
          <span class="audit-badge ${isClean ? 'audit-pass' : 'audit-fail'}">${isClean ? 'PASS: Calculations In Order' : 'FLAGS DETECTED'}</span>
          <div style="margin-top: 6px;">
            ${errors.map(e => `<div>${e}</div>`).join("")}
            ${notes.map(n => `<div>${n}</div>`).join("")}
          </div>
        </div>
      `;
    });

    // Late fee in tab
    document.getElementById("btnTabCalcLateFee")?.addEventListener("click", () => {
      const dueStr = document.getElementById("tabLateFeeDue")?.value;
      const fileStr = document.getElementById("tabLateFeeFiling")?.value;
      const taxAmt = parseFloat(document.getElementById("tabLateFeeTax")?.value) || 0;
      const outEl = document.getElementById("tabLateFeeOutput");
      if (!outEl) return;

      if (!dueStr || !fileStr) {
        outEl.style.display = "block";
        outEl.innerHTML = `<div class="audit-report audit-warn">Please select both Due Date and Filing Date.</div>`;
        return;
      }

      const d1 = new Date(dueStr);
      const d2 = new Date(fileStr);
      const days = daysBetween(d1, d2);

      outEl.style.display = "block";

      if (days <= 0) {
        outEl.innerHTML = `<div class="audit-report audit-pass"><span class="audit-badge audit-pass">On-Time Filing</span> Return filed within due date. Zero late fee &amp; zero interest.</div>`;
        return;
      }

      // Sec 47 Late fee: ₹50/day (₹25 CGST + ₹25 SGST)
      const lateFeeCgst = days * 25;
      const lateFeeSgst = days * 25;
      const totalLateFee = Math.min(lateFeeCgst + lateFeeSgst, 10000); // Standard cap

      // Sec 50 Interest @ 18% p.a.
      const interest = taxAmt > 0 ? Math.round((taxAmt * 0.18 * days) / 365) : 0;

      outEl.innerHTML = `
        <div class="audit-report audit-warn">
          <span class="audit-badge audit-warn">Delay: ${days} Days</span>
          <div style="margin-top: 8px;">
            <div><strong>Section 47 Late Fee:</strong> ₹${totalLateFee} (CGST: ₹${totalLateFee/2} + SGST: ₹${totalLateFee/2})</div>
            <div><strong>Section 50 Interest (@ 18% p.a.):</strong> ₹${interest} on ₹${taxAmt} net cash liability</div>
            <div style="margin-top: 6px; font-weight: 700; color: var(--ledger);">Total Statutory Liability: ₹${totalLateFee + interest}</div>
          </div>
        </div>
      `;
    });
  }

  // ==========================================================================
  // 7. MODALS: CLIENT MASTER, AUDIT, WHATSAPP, BACKUP
  // ==========================================================================
  function openAddClientModal() {
    const modal = document.getElementById("clientModal");
    const title = document.getElementById("clientModalTitle");
    const form = document.getElementById("clientForm");
    if (!modal || !form) return;

    title.textContent = "New Client Master Entry";
    document.getElementById("editClientId").value = "";
    form.reset();

    populateStateSelect("f_state");

    modal.style.display = "flex";
  }

  function openEditClientModal(client) {
    const modal = document.getElementById("clientModal");
    const title = document.getElementById("clientModalTitle");
    if (!modal) return;

    title.textContent = `Edit Client: ${client.name}`;
    document.getElementById("editClientId").value = client.id;

    populateStateSelect("f_state", client.stateCode);

    document.getElementById("f_name").value = client.name || "";
    document.getElementById("f_trade").value = client.tradeName || "";
    document.getElementById("f_gstin").value = client.gstin || "";
    document.getElementById("f_pan").value = client.pan || "";
    document.getElementById("f_gstScheme").value = client.gstScheme || "Regular-Monthly";
    document.getElementById("f_itrCategory").value = client.itrCategory || "ITR-3/4 (Non-Audit)";
    document.getElementById("f_contactPerson").value = client.contactPerson || "";
    document.getElementById("f_phone").value = client.phone || "";
    document.getElementById("f_email").value = client.email || "";
    document.getElementById("f_feeAmount").value = client.feeAmount || "";
    document.getElementById("f_paymentStatus").value = client.paymentStatus || "pending";
    document.getElementById("f_portalUserId").value = client.portalUserId || "";
    document.getElementById("f_notes").value = client.notes || "";

    modal.style.display = "flex";
  }

  function populateStateSelect(selectId, selectedCode = "") {
    const select = document.getElementById(selectId);
    if (!select) return;

    let html = `<option value="">Select State</option>`;
    for (const [code, info] of Object.entries(GST_STATES)) {
      const sel = code === selectedCode ? "selected" : "";
      html += `<option value="${code}" ${sel}>${code} - ${info.name} (Cat ${info.cat})</option>`;
    }
    select.innerHTML = html;
  }

  // GSTIN auto-fill helper (Extracts PAN and State code automatically)
  document.getElementById("f_gstin")?.addEventListener("input", (e) => {
    const val = e.target.value.trim().toUpperCase();
    if (val.length >= 2) {
      const stateCode = val.substring(0, 2);
      if (GST_STATES[stateCode]) {
        const stateSelect = document.getElementById("f_state");
        if (stateSelect) stateSelect.value = stateCode;
      }
    }
    if (val.length >= 12) {
      const pan = val.substring(2, 12);
      const panInput = document.getElementById("f_pan");
      if (panInput && !panInput.value) {
        panInput.value = pan;
        triggerPanHint(pan);
      }
    }
  });

  document.getElementById("f_pan")?.addEventListener("input", (e) => {
    triggerPanHint(e.target.value.trim().toUpperCase());
  });

  function triggerPanHint(pan) {
    const hint = document.getElementById("panHint");
    if (!hint) return;
    if (pan.length >= 4) {
      const char4 = pan.charAt(3);
      const entity = PAN_ENTITY_TYPES[char4] || "Unknown Entity";
      hint.textContent = `Entity type: ${entity}`;
    } else {
      hint.textContent = "4th char indicates entity type";
    }
  }

  // Client Master Form Submit
  document.getElementById("clientForm")?.addEventListener("submit", (e) => {
    e.preventDefault();

    const editId = document.getElementById("editClientId").value;
    const name = document.getElementById("f_name").value.trim();
    const pan = document.getElementById("f_pan").value.trim().toUpperCase();

    if (!name || !pan) {
      alert("Business Legal Name and PAN are mandatory fields.");
      return;
    }

    const gstin = document.getElementById("f_gstin").value.trim().toUpperCase();
    let stateCode = document.getElementById("f_state").value;
    if (!stateCode && gstin.length >= 2) {
      stateCode = gstin.substring(0, 2);
    }

    const gstScheme = document.getElementById("f_gstScheme").value;
    const itrCategory = document.getElementById("f_itrCategory").value;
    const defaultChecklistKey = document.getElementById("f_defaultChecklist").value;

    if (editId) {
      // Edit existing
      const client = getClient(editId);
      if (client) {
        client.name = name;
        client.tradeName = document.getElementById("f_trade").value.trim();
        client.gstin = gstin;
        client.pan = pan;
        client.stateCode = stateCode;
        client.gstScheme = gstScheme;
        client.itrCategory = itrCategory;
        client.contactPerson = document.getElementById("f_contactPerson").value.trim();
        client.phone = document.getElementById("f_phone").value.trim();
        client.email = document.getElementById("f_email").value.trim();
        client.feeAmount = parseFloat(document.getElementById("f_feeAmount").value) || 0;
        client.paymentStatus = document.getElementById("f_paymentStatus").value;
        client.portalUserId = document.getElementById("f_portalUserId").value.trim();
        client.notes = document.getElementById("f_notes").value;
        showToast("Client master record updated.");
      }
    } else {
      // Create new
      const tmpl = DEFAULT_CHECKLIST_TEMPLATES[defaultChecklistKey] || DEFAULT_CHECKLIST_TEMPLATES.gst_regular;
      const newClient = {
        id: uid(),
        name,
        tradeName: document.getElementById("f_trade").value.trim(),
        gstin,
        pan,
        stateCode,
        gstScheme,
        itrCategory,
        contactPerson: document.getElementById("f_contactPerson").value.trim(),
        phone: document.getElementById("f_phone").value.trim(),
        email: document.getElementById("f_email").value.trim(),
        feeAmount: parseFloat(document.getElementById("f_feeAmount").value) || 0,
        paymentStatus: document.getElementById("f_paymentStatus").value,
        portalUserId: document.getElementById("f_portalUserId").value.trim(),
        notes: document.getElementById("f_notes").value,
        documents: tmpl.map(t => ({ id: uid(), name: t, received: false })),
        filingHistory: {}
      };
      state.clients.push(newClient);
      state.selectedClientId = newClient.id;
      showToast(`Client "${name}" added to register.`);
    }

    saveToStorage();
    document.getElementById("clientModal").style.display = "none";
    renderAll();
  });

  // WHATSAPP REMINDER GENERATOR
  function openWhatsAppModal(client) {
    const modal = document.getElementById("whatsappModal");
    if (!modal) return;

    const dueDates = getIndianTaxDueDates(client);
    const nearest = dueDates[0] || { type: "Statutory Tax Return", date: "", days: 0 };
    const docs = client.documents || [];
    const pendingDocs = docs.filter(d => !d.received);

    const phoneInput = document.getElementById("wa_phoneInput");
    const previewText = document.getElementById("wa_messagePreview");

    phoneInput.value = client.phone || "";

    let msg = `Dear *${client.contactPerson || client.name}*,\n\n`;
    msg += `Greetings from our Tax & Accounting Office.\n\n`;
    msg += `This is a gentle reminder regarding your upcoming *${nearest.type}* filing deadline on *${formatDateDisplay(nearest.date)}*.\n\n`;

    if (pendingDocs.length > 0) {
      msg += `To ensure timely computation and avoid any Section 47 portal late fees, please send the following pending documents at your earliest convenience:\n`;
      pendingDocs.forEach((d, idx) => {
        msg += `${idx + 1}. ${d.name}\n`;
      });
      msg += `\n`;
    } else {
      msg += `We have received your primary documents and are finalizing your computation draft.\n\n`;
    }

    msg += `Kindly share the above files today so we can finalize the return without last-minute rush.\n\n`;
    msg += `Warm regards,\n*Office of Tax Consultant*`;

    previewText.value = msg;
    modal.style.display = "flex";
  }

  document.getElementById("btnOpenWhatsAppDirect")?.addEventListener("click", () => {
    const phone = document.getElementById("wa_phoneInput")?.value.replace(/\D/g, "");
    const msg = document.getElementById("wa_messagePreview")?.value;

    if (!phone) {
      alert("Please enter a valid mobile number.");
      return;
    }

    // Format for India (+91) if 10 digits
    const fullPhone = phone.length === 10 ? `91${phone}` : phone;
    const url = `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  });

  document.getElementById("btnCopyWaMessage")?.addEventListener("click", () => {
    const msg = document.getElementById("wa_messagePreview")?.value;
    navigator.clipboard.writeText(msg).then(() => {
      showToast("WhatsApp message copied to clipboard! 📋");
    });
  });

  // OFFLINE AUDIT MODAL
  function openAuditModal() {
    const modal = document.getElementById("auditModal");
    if (!modal) return;
    modal.style.display = "flex";
  }

  // Audit Sub Tabs
  document.querySelectorAll(".audit-mode-selector .sub-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".audit-mode-selector .sub-tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".audit-sub-panel").forEach(p => p.style.display = "none");

      tab.classList.add("active");
      const target = tab.dataset.auditTab;
      if (target === "quickRecon") document.getElementById("panelQuickRecon").style.display = "block";
      else if (target === "lateFeeCalc") document.getElementById("panelLateFeeCalc").style.display = "block";
      else if (target === "itcRecon") document.getElementById("panelItcRecon").style.display = "block";
      else if (target === "freeTextChecker") document.getElementById("panelFreeTextChecker").style.display = "block";
    });
  });

  // Math Audit in Modal
  document.getElementById("btnRunMathAudit")?.addEventListener("click", () => {
    const taxable = parseFloat(document.getElementById("aud_taxable")?.value) || 0;
    const supplyType = document.getElementById("aud_supplyType")?.value;
    const rateSlab = document.getElementById("aud_rateSlab")?.value;
    const cgst = parseFloat(document.getElementById("aud_cgst")?.value) || 0;
    const sgst = parseFloat(document.getElementById("aud_sgst")?.value) || 0;
    const igst = parseFloat(document.getElementById("aud_igst")?.value) || 0;
    const out = document.getElementById("mathAuditReport");
    if (!out) return;

    out.style.display = "block";

    let errors = [];
    let successes = [];

    if (supplyType === "intra") {
      if (igst > 0) {
        errors.push(`❌ IGST reported on intra-state supply. Intra-state supplies only attract CGST + SGST.`);
      }
      if (Math.abs(cgst - sgst) > 1) {
        errors.push(`❌ CGST (₹${cgst}) and SGST (₹${sgst}) must be identical for intra-state supplies.`);
      } else {
        successes.push(`✅ CGST = SGST intra-state balance verified.`);
      }
    } else if (supplyType === "inter") {
      if (cgst > 0 || sgst > 0) {
        errors.push(`❌ CGST / SGST reported on inter-state supply. Inter-state supplies must only be charged IGST.`);
      } else {
        successes.push(`✅ Inter-state IGST routing verified.`);
      }
    }

    const totalTax = cgst + sgst + igst;
    const effectiveRate = taxable > 0 ? ((totalTax / taxable) * 100).toFixed(2) : "0.00";

    if (rateSlab !== "auto" && taxable > 0) {
      const expectedRate = parseFloat(rateSlab);
      if (Math.abs(expectedRate - parseFloat(effectiveRate)) > 0.1) {
        errors.push(`⚠️ Effective rate of ${effectiveRate}% deviates from selected ${expectedRate}% slab.`);
      } else {
        successes.push(`✅ Matches expected ${expectedRate}% GST slab.`);
      }
    }

    const isClean = errors.length === 0;
    out.innerHTML = `
      <div class="${isClean ? 'audit-pass' : 'audit-fail'}">
        <span class="audit-badge ${isClean ? 'audit-pass' : 'audit-fail'}">${isClean ? 'All Checks Passed' : 'Inconsistencies Flagged'}</span>
        <div style="margin-top: 6px;">
          <div><strong>Total Taxable Value:</strong> ₹${taxable.toLocaleString("en-IN")}</div>
          <div><strong>Total Tax Amount:</strong> ₹${totalTax.toLocaleString("en-IN")} (${effectiveRate}%)</div>
          <hr style="margin: 8px 0; border: none; border-top: 1px solid var(--paper-line);">
          ${errors.map(e => `<div>${e}</div>`).join("")}
          ${successes.map(s => `<div>${s}</div>`).join("")}
        </div>
      </div>
    `;
  });

  // Modal Late fee calc
  document.getElementById("btnCalculateLateFee")?.addEventListener("click", () => {
    const returnType = document.getElementById("lf_returnType")?.value;
    const dueStr = document.getElementById("lf_dueDate")?.value;
    const fileStr = document.getElementById("lf_filingDate")?.value;
    const taxAmt = parseFloat(document.getElementById("lf_taxAmount")?.value) || 0;
    const turnoverCap = document.getElementById("lf_turnoverCap")?.value;
    const out = document.getElementById("lateFeeReport");
    if (!out) return;

    if (!dueStr || !fileStr) {
      out.style.display = "block";
      out.innerHTML = `<div class="audit-warn">Please select both statutory due date and actual filing date.</div>`;
      return;
    }

    const days = daysBetween(new Date(dueStr), new Date(fileStr));
    out.style.display = "block";

    if (days <= 0) {
      out.innerHTML = `<div class="audit-pass"><span class="audit-badge audit-pass">No Delay</span> Filed on time. Zero penalty.</div>`;
      return;
    }

    const isNil = returnType === "3b_nil";
    const dailyRate = isNil ? 20 : 50;

    let maxCap = 10000;
    if (isNil) maxCap = 500;
    else if (turnoverCap === "upto1.5cr") maxCap = 2000;
    else if (turnoverCap === "1.5to5cr") maxCap = 5000;

    const rawFee = days * dailyRate;
    const finalFee = Math.min(rawFee, maxCap);

    const interest = taxAmt > 0 ? Math.round((taxAmt * 0.18 * days) / 365) : 0;

    out.innerHTML = `
      <div class="audit-warn">
        <span class="audit-badge audit-warn">${days} Days Delay</span>
        <div style="margin-top: 8px;">
          <div><strong>Daily Late Fee Rate:</strong> ₹${dailyRate}/day (${isNil ? '₹10 CGST + ₹10 SGST NIL' : '₹25 CGST + ₹25 SGST'})</div>
          <div><strong>Section 47 Late Fee:</strong> ₹${finalFee.toLocaleString('en-IN')} (Statutory Cap Applied: ₹${maxCap})</div>
          <div><strong>Section 50 Interest @ 18% p.a.:</strong> ₹${interest.toLocaleString('en-IN')}</div>
          <div style="margin-top: 8px; font-weight: 700; color: var(--ledger); font-size: 15px;">
            Total Payable at Filing: ₹${(finalFee + interest).toLocaleString('en-IN')}
          </div>
        </div>
      </div>
    `;
  });

  // ITC Recon Check
  document.getElementById("btnCheckITC")?.addEventListener("click", () => {
    const itc2b = parseFloat(document.getElementById("itc_2b")?.value) || 0;
    const itcBooks = parseFloat(document.getElementById("itc_books")?.value) || 0;
    const out = document.getElementById("itcReport");
    if (!out) return;

    out.style.display = "block";
    const diff = itcBooks - itc2b;

    if (diff <= 0) {
      out.innerHTML = `
        <div class="audit-pass">
          <span class="audit-badge audit-pass">Safe: 100% Eligible</span>
          <div>Books ITC (₹${itcBooks.toLocaleString('en-IN')}) is within GSTR-2B statement (₹${itc2b.toLocaleString('en-IN')}).</div>
          <div style="font-size: 11.5px; color: var(--stamp-green); margin-top: 4px;">Fully compliant with Section 16(2)(aa) of the CGST Act.</div>
        </div>
      `;
    } else {
      out.innerHTML = `
        <div class="audit-fail">
          <span class="audit-badge audit-fail">Excess ITC Claim Detected</span>
          <div><strong>Excess Claimed over 2B:</strong> ₹${diff.toLocaleString('en-IN')}</div>
          <div style="font-size: 12px; color: var(--due-red); margin-top: 6px;">
            ⚠️ As per Section 16(2)(aa), ITC cannot exceed invoices reflected in GSTR-2B. Claiming ₹${diff.toLocaleString('en-IN')} excess may trigger DRC-01C portal notice.
          </div>
        </div>
      `;
    }
  });

  // Free Text Analyzer
  document.getElementById("btnAnalyzeRawText")?.addEventListener("click", () => {
    const text = document.getElementById("rawTextAuditInput")?.value || "";
    const out = document.getElementById("rawTextReport");
    if (!out) return;

    out.style.display = "block";
    if (!text.trim()) {
      out.innerHTML = `<div class="audit-warn">Please paste figures or text first.</div>`;
      return;
    }

    // Heuristic parsing
    let notes = [];
    if (/eway|e-way/i.test(text) && /pending|miss/i.test(text)) {
      notes.push("⚠️ E-way bill issue detected: Ensure Part-B vehicle details are generated before goods movement.");
    }
    if (/missing gstin/i.test(text) || /unregistered/i.test(text)) {
      notes.push("⚠️ Missing Buyer GSTIN: Invoices without GSTIN must be reported under B2CS (Small) or B2CL (Large) table.");
    }
    if (/nil/i.test(text)) {
      notes.push("ℹ️ Nil turnover noted: Verify Form PMT-06 or Nil GSTR-1 filing requirement.");
    }

    out.innerHTML = `
      <div class="audit-pass">
        <span class="audit-badge audit-pass">Heuristic Scan Complete</span>
        <div style="margin-top: 6px;">
          ${notes.length ? notes.map(n => `<div>${n}</div>`).join("") : "<div>No obvious red flags found in raw text. Check figures against portal GSTR-2B.</div>"}
        </div>
      </div>
    `;
  });

  // BACKUP & RESTORE MODAL
  function openBackupModal() {
    const modal = document.getElementById("backupModal");
    if (!modal) return;
    modal.style.display = "flex";
  }

  document.getElementById("btnDownloadBackup")?.addEventListener("click", () => {
    const backupData = {
      version: "2.0",
      exportDate: new Date().toISOString(),
      clientCount: state.clients.length,
      clients: state.clients
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gst_office_register_backup_${formatDateIso(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Full backup downloaded successfully! 💾");
  });

  document.getElementById("btnTriggerRestore")?.addEventListener("click", () => {
    document.getElementById("restoreFileInput")?.click();
  });

  document.getElementById("restoreFileInput")?.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.clients && Array.isArray(parsed.clients)) {
          state.clients = parsed.clients;
          state.selectedClientId = state.clients.length > 0 ? state.clients[0].id : null;
          saveToStorage();
          renderAll();
          document.getElementById("backupModal").style.display = "none";
          showToast(`Restored ${parsed.clients.length} clients from backup! ✅`);
        } else {
          alert("Invalid backup file format.");
        }
      } catch (err) {
        alert("Could not parse JSON file: " + err.message);
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("btnExportCSV")?.addEventListener("click", () => {
    let csv = "ID,Business Name,Trade Name,GSTIN,PAN,State,Scheme,ITR Category,Contact Person,Phone,Email,Fee,Billing Status\n";
    state.clients.forEach(c => {
      csv += `"${c.id}","${escapeCsv(c.name)}","${escapeCsv(c.tradeName)}","${c.gstin || ''}","${c.pan || ''}","${c.stateCode || ''}","${c.gstScheme}","${escapeCsv(c.itrCategory)}","${escapeCsv(c.contactPerson)}","${c.phone || ''}","${c.email || ''}","${c.feeAmount || 0}","${c.paymentStatus}"\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `client_register_${formatDateIso(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("btnExportFilingMatrixCSV")?.addEventListener("click", () => {
    let csv = "Client Name,GSTIN,Period,GSTR-1 Status,GSTR-3B Status,Tax Paid (INR),ARN Reference,Filing Date\n";
    state.clients.forEach(c => {
      const hist = c.filingHistory || {};
      for (const [period, data] of Object.entries(hist)) {
        const g1 = data.gstr1 || {};
        const g3b = data.gstr3b || {};
        csv += `"${escapeCsv(c.name)}","${c.gstin || ''}","${period}","${g1.stage || 'pending'}","${g3b.stage || 'pending'}","${g3b.taxPaid || 0}","${g3b.arn || ''}","${g3b.filedDate || ''}"\n`;
      }
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gst_monthly_filing_matrix_${formatDateIso(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  function escapeCsv(str) {
    return String(str || "").replace(/"/g, '""');
  }

  document.getElementById("btnResetAllData")?.addEventListener("click", () => {
    if (confirm("⚠️ WARNING: Are you completely sure you want to clear all clients and reset the office register to zero? Please make sure you have downloaded a backup first.")) {
      state.clients = [];
      state.selectedClientId = null;
      saveToStorage();
      document.getElementById("backupModal").style.display = "none";
      renderAll();
      showToast("Register has been cleared.");
    }
  });

  // Modal generic close buttons
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => {
      const modalId = btn.dataset.close;
      const el = document.getElementById(modalId);
      if (el) el.style.display = "none";
    });
  });

  // Close modals on overlay background click
  document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        overlay.style.display = "none";
      }
    });
  });

  // ==========================================================================
  // 8. GLOBAL TOOLBAR & SEARCH WIRING
  // ==========================================================================
  document.getElementById("btnNewClient")?.addEventListener("click", openAddClientModal);
  document.getElementById("btnAuditTool")?.addEventListener("click", openAuditModal);
  document.getElementById("btnCalculator")?.addEventListener("click", () => {
    openAuditModal();
    document.querySelector('[data-audit-tab="lateFeeCalc"]')?.click();
  });
  document.getElementById("btnBackup")?.addEventListener("click", openBackupModal);

  document.getElementById("themeToggle")?.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    const isDark = document.body.classList.contains("dark-mode");
    localStorage.setItem("theme_mode", isDark ? "dark" : "light");
    showToast(`Switched to ${isDark ? 'Night Ledger' : 'Parchment'} mode`);
  });

  document.getElementById("btnRefreshDates")?.addEventListener("click", () => {
    renderAll();
    showToast("Statutory due dates refreshed ↻");
  });

  document.getElementById("btnLoadSampleData")?.addEventListener("click", () => {
    if (confirm("Load realistic Indian sample clients (Regular Monthly, QRMP, Composition, ITR) into the register?")) {
      state.clients = JSON.parse(JSON.stringify(SAMPLE_CLIENTS));
      state.selectedClientId = state.clients[0].id;
      saveToStorage();
      renderAll();
      showToast("Sample Indian tax clients loaded! 📦");
    }
  });

  document.getElementById("btnPrintRegister")?.addEventListener("click", () => {
    window.print();
  });

  // Search & Filter Listeners
  const searchInput = document.getElementById("searchInput");
  const clearSearch = document.getElementById("clearSearch");

  searchInput?.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    if (clearSearch) clearSearch.style.display = state.searchQuery ? "block" : "none";
    renderSidebarList();
  });

  clearSearch?.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    state.searchQuery = "";
    clearSearch.style.display = "none";
    renderSidebarList();
  });

  document.querySelectorAll(".filter-pills .pill").forEach(pill => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".filter-pills .pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      state.filter = pill.dataset.filter;
      renderSidebarList();
    });
  });

  // Toast Notification Helper
  function showToast(msg) {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = msg;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }

  // ==========================================================================
  // 9. INITIALIZATION
  // ==========================================================================
  function init() {
    const savedTheme = localStorage.getItem("theme_mode");
    if (savedTheme === "dark") {
      document.body.classList.add("dark-mode");
    }

    loadFromStorage();
    renderAll();
  }

  // Launch on DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
