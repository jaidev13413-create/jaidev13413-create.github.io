/**
 * React 18 Modular Application for "मेरी उधार-बाकी डायरी" (Personal Moneylending Ledger)
 * Built with React 18 Components & Hooks.
 * 100% Original Code, Safe Branding, Zero Trademark Conflicts.
 */

const { useState, useEffect, useMemo, useRef } = React;

// Bilingual Dictionary
const I18N = {
  HI: {
    appTitle: "उधार-बाकी डायरी",
    appSubtitle: "निजी लेन-देन व सैकड़ा ब्याज हिसाब",
    totalOutstanding: "कुल उधार दिया पैसा (लेना बाकी)",
    totalGave: "कुल उधार दिया",
    totalGot: "कुल वापस मिला",
    overdueCount: "वापसी तारीख बीती",
    searchPlaceholder: "नाम, फोन या पता खोजें...",
    tabAll: "सभी खाते",
    tabOverdue: "वापसी तारीख बीती",
    tabDueSoon: "जल्द वापसी",
    tabInterest: "सैकड़ा ब्याज वाले",
    addCustomerBtn: "+ नया उधार खाता जोड़ें",
    calcBtnText: "🧮 ब्याज कैलकुलेटर",
    gaveLabel: "उधार दिया (- Lent)",
    gotLabel: "पैसे वापस मिले (+ Got)",
    dueLabel: "वापस करने की वादा तारीख",
    balanceLabel: "बाकी रकम",
    whatsappBtn: "व्हाट्सएप स्मरण",
    viewLedgerBtn: "खाता देखें",
    noRecords: "कोई उधार खाता नहीं मिला",
    activeBadge: "चालू",
    dueSoonBadge: "जल्द वापसी",
    overdueBadge: "समय पार",
    saikdaRateLabel: "₹/सैकड़ा प्रति माह",
    interestOffLabel: "बिना ब्याज",
    interestOnLabel: "सैकड़ा ब्याज लागू",
    deleteBtn: "हटाएं",
  },
  EN: {
    appTitle: "Personal Debt Ledger",
    appSubtitle: "Personal Lending & Saikda Interest Diary",
    totalOutstanding: "Total Money Lent (To Collect)",
    totalGave: "Total Lent",
    totalGot: "Total Repaid",
    overdueCount: "Overdue Accounts",
    searchPlaceholder: "Search name, phone, address...",
    tabAll: "All Accounts",
    tabOverdue: "Overdue",
    tabDueSoon: "Due Soon",
    tabInterest: "Interest Accounts",
    addCustomerBtn: "+ Add Loan Account",
    calcBtnText: "🧮 Interest Calc",
    gaveLabel: "Money Lent (- Lent)",
    gotLabel: "Repaid (+ Got)",
    dueLabel: "Promised Return Date",
    balanceLabel: "Balance Due",
    whatsappBtn: "WhatsApp Reminder",
    viewLedgerBtn: "View Ledger",
    noRecords: "No loan accounts found",
    activeBadge: "Active",
    dueSoonBadge: "Due Soon",
    overdueBadge: "Overdue",
    saikdaRateLabel: "₹ Saikda / Month",
    interestOffLabel: "Interest Free",
    interestOnLabel: "Saikda Interest Active",
    deleteBtn: "Delete",
  }
};

function getAvatarStyle(name) {
  const hue = ((name || "?").charCodeAt(0) * 47) % 360;
  return {
    background: `linear-gradient(140deg, hsl(${hue} 90% 93%), hsl(${hue} 78% 78%))`,
    color: `hsl(${hue} 72% 30%)`,
    boxShadow: `0 6px 14px -8px hsl(${hue} 70% 50% / 0.85)`
  };
}

// Parse a spoken amount (Hindi words or digits) -> number, or null.
// Examples: "दो हज़ार रुपये" -> 2000, "paanch sau" -> 500, "ek lakh" -> 100000, "₹5,000" -> 5000
function parseHindiAmount(text) {
  if (!text) return null;
  const t = String(text).toLowerCase();

  const wordNums = {
    "ek": 1, "एक": 1,
    "do": 2, "दो": 2,
    "teen": 3, "तीन": 3,
    "chaar": 4, "चार": 4,
    "paanch": 5, "पाँच": 5, "पांच": 5,
    "chhah": 6, "छह": 6, "छः": 6,
    "saat": 7, "सात": 7,
    "aath": 8, "आठ": 8,
    "nau": 9, "नौ": 9,
    "das": 10, "दस": 10,
    "gyarah": 11, "ग्यारह": 11,
    "barah": 12, "बारह": 12,
    "terah": 13, "तेरह": 13,
    "chaudah": 14, "चौदह": 14,
    "pandrah": 15, "पंद्रह": 15,
    "solah": 16, "सोलह": 16,
    "satrah": 17, "सत्रह": 17,
    "atharah": 18, "अठारह": 18,
    "unnis": 19, "उन्नीस": 19,
    "bees": 20, "बीस": 20,
    "tees": 30, "तीस": 30,
    "chaalees": 40, "चालीस": 40,
    "pachaas": 50, "पचास": 50,
    "saath": 60, "साठ": 60,
    "sattar": 70, "सत्तर": 70,
    "assi": 80, "अस्सी": 80,
    "nabbe": 90, "नब्बे": 90,
    "dhai": 2.5, "ढाई": 2.5,
    "dedh": 1.5, "डेढ़": 1.5, "डेढ": 1.5
  };
  const mults = {
    "sau": 100, "सौ": 100,
    "hazar": 1000, "hazaar": 1000, "हज़ार": 1000, "हजार": 1000,
    "lakh": 100000, "लाख": 100000,
    "crore": 10000000, "करोड़": 10000000
  };

  // Digit-based first ("5000", "₹5,000", "2.5 hazar")
  const digitMatch = t.match(/(\d[\d,]*(?:\.\d+)?)/);
  if (digitMatch) {
    let n = parseFloat(digitMatch[1].replace(/,/g, ""));
    const rest = t.slice(digitMatch.index + digitMatch[0].length);
    const wm = rest.match(/^\s*(hazaar|hazar|हज़ार|हजार|lakh|लाख|crore|करोड़|sau|सौ)/);
    if (wm && mults[wm[1]]) n = n * mults[wm[1]];
    return n > 0 ? n : null;
  }

  // Word-based ("do hazar paanch sau" -> 2500)
  // \p{M} is needed: Devanagari matras (ा, ो, ी…) are marks, not letters.
  const tokens = t.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  let total = 0;
  let current = 0;
  let found = false;
  for (const tok of tokens) {
    if (wordNums[tok] !== undefined) {
      current += wordNums[tok];
      found = true;
    } else if (mults[tok] !== undefined) {
      const m = mults[tok];
      if (m >= 1000) {
        total += (current || 1) * m;
        current = 0;
      } else {
        current = (current || 1) * m;
      }
      found = true;
    }
  }
  const result = total + current;
  return found && result > 0 ? result : null;
}

// ==============================================================================
// MAIN ROOT APP COMPONENT
// ==============================================================================
function App() {
  const [lang, setLang] = useState("HI");
  const [isLocked, setIsLocked] = useState(false);
  const [pinBuffer, setPinBuffer] = useState("");
  const [validPin, setValidPin] = useState(() => {
    try {
      return localStorage.getItem("mubd_pin") || "1234";
    } catch (e) {
      return "1234";
    }
  });

  function changeValidPin(newPin) {
    setValidPin(newPin);
    try {
      localStorage.setItem("mubd_pin", newPin);
    } catch (e) { /* ignore */ }
  }

  const [profile, setProfile] = useState({
    owner_name: "जयदेव सिंह",
    shop_name: "मेरी उधार-बाकी डायरी",
    upi_id: "user@upi"
  });
  const [ownerPhoto, setOwnerPhoto] = useState(null);

  // Display & security preferences (persisted in localStorage)
  const [largeText, setLargeText] = useState(() => {
    try { return localStorage.getItem("mubd_large_text") === "1"; } catch (e) { return false; }
  });
  const [autoLockMin, setAutoLockMin] = useState(() => {
    try {
      const v = parseInt(localStorage.getItem("mubd_autolock_min") || "5", 10);
      return isNaN(v) ? 5 : v;
    } catch (e) { return 5; }
  });

  function setLargeTextPref(enabled) {
    setLargeText(enabled);
    try { localStorage.setItem("mubd_large_text", enabled ? "1" : "0"); } catch (e) { /* ignore */ }
  }

  function setAutoLockPref(minutes) {
    setAutoLockMin(minutes);
    try { localStorage.setItem("mubd_autolock_min", String(minutes)); } catch (e) { /* ignore */ }
  }

  const [customers, setCustomers] = useState([]);
  const [totals, setTotals] = useState({ total_gave: 0, total_got: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  // Modals state
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showLedgerModal, setShowLedgerModal] = useState(false);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showInterestModal, setShowInterestModal] = useState(false);
  const [showAddTxModal, setShowAddTxModal] = useState(false);
  const [activeTxType, setActiveTxType] = useState("CREDIT_GIVEN"); // or PAYMENT_RECEIVED
  const [showSettlementModal, setShowSettlementModal] = useState(false);
  const [showCalcModal, setShowCalcModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showEditCustomerModal, setShowEditCustomerModal] = useState(false);
  const [showMonthlyInterestModal, setShowMonthlyInterestModal] = useState(false);
  const [showMonthlyRegisterModal, setShowMonthlyRegisterModal] = useState(false);
  const [showVoiceEntryModal, setShowVoiceEntryModal] = useState(false);
  const [showHisabCardModal, setShowHisabCardModal] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);

  const t = I18N[lang];

  // Bootstrap data on mount
  useEffect(() => {
    async function loadInitialData() {
      try {
        await Storage.init();
        await refreshProfile();
        await refreshDashboard();
      } catch (err) {
        console.error("Initialization error:", err);
      }
    }
    loadInitialData();
  }, []);

  // Auto-lock diary after inactivity (0 = never)
  useEffect(() => {
    if (!autoLockMin || isLocked) return undefined;
    let timer = null;
    const reset = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setIsLocked(true), autoLockMin * 60 * 1000);
    };
    const events = ["pointerdown", "keydown", "touchstart", "wheel"];
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    reset();
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, reset));
      if (timer) clearTimeout(timer);
    };
  }, [autoLockMin, isLocked]);

  async function refreshProfile() {
    try {
      // Owner photo (offline-first, from IndexedDB)
      try {
        const photo = await Storage.getOwnerPhoto();
        setOwnerPhoto(photo);
      } catch (e) { /* ignore */ }

      let p = await Storage.getProfile();
      if (!p) {
        const res = await fetch("/api/settings/profile").then((r) => r.json()).catch(() => null);
        if (res && res.profile) {
          p = res.profile;
          await Storage.saveProfile(p);
        }
      }
      if (p) {
        const fullProfile = {
          owner_name: p.owner_name || "जयदेव सिंह",
          shop_name: p.shop_name || "मेरी उधार-बाकी डायरी",
          upi_id: p.upi_id || "user@upi"
        };
        setProfile(fullProfile);
        WhatsAppDispatcher.setMerchantConfig({
          ownerName: fullProfile.owner_name,
          shopName: fullProfile.shop_name,
          upiId: fullProfile.upi_id
        });
      }
    } catch (e) {
      console.log("Profile refresh notice:", e);
    }
  }

  async function refreshDashboard() {
    const custs = await Storage.getCustomersWithSettings();
    setCustomers(custs);

    // Offline-first totals: prefer local IndexedDB transactions, then server totals.
    let localGave = 0;
    let localGot = 0;
    let hasLocalTx = false;
    try {
      const txs = await Storage.getAll("transactions");
      hasLocalTx = txs.length > 0;
      txs.forEach((tx) => {
        const amt = Number(tx.total_amount) || 0;
        if (tx.type === "CREDIT_GIVEN" || tx.type === "INTEREST_APPLIED") localGave += amt;
        else if (tx.type === "PAYMENT_RECEIVED" || tx.type === "DISCOUNT_WAIVED") localGot += amt;
      });
    } catch (e) {
      console.log("Local totals notice:", e);
    }

    if (hasLocalTx) {
      setTotals({ total_gave: localGave, total_got: localGot });
    } else {
      // No local transaction history (fresh install): ask the server, if reachable.
      try {
        const res = await fetch("/api/dashboard").then((r) => r.json());
        if (res && typeof res.total_gave === "number" && typeof res.total_got === "number") {
          setTotals({ total_gave: res.total_gave, total_got: res.total_got });
        }
      } catch (err) {
        console.log("Server totals unavailable:", err);
      }
    }

    if (selectedCustomer) {
      const updated = await Storage.getCustomerFullDetails(selectedCustomer.id);
      if (updated) setSelectedCustomer(updated);
    }
  }

  // Summary Metrics
  const todayLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("hi-IN", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
    } catch (e) {
      return new Date().toLocaleDateString();
    }
  }, []);

  const summaryMetrics = useMemo(() => {
    let outstanding = 0;
    let overdue = 0;

    customers.forEach((c) => {
      if (c.current_balance > 0) outstanding += c.current_balance;
      if (c.due_status === "OVERDUE" && c.current_balance > 0) overdue++;
    });

    return {
      outstanding,
      gave: totals.total_gave > 0 ? totals.total_gave : outstanding,
      got: totals.total_got,
      overdue,
      accounts: customers.length
    };
  }, [customers, totals]);

  // Filter chip counters
  const filterCounts = useMemo(
    () => ({
      all: customers.length,
      overdue: customers.filter((c) => c.due_status === "OVERDUE" && c.current_balance > 0).length,
      due_soon: customers.filter((c) => c.due_status === "DUE_SOON" && c.current_balance > 0).length,
      interest: customers.filter((c) => c.interest_enabled).length
    }),
    [customers]
  );

  // Filtered customer list
  const filteredCustomers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return customers.filter((c) => {
      const matchesQ = !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || (c.village_address && c.village_address.toLowerCase().includes(q));
      if (!matchesQ) return false;

      if (activeFilter === "overdue") return c.due_status === "OVERDUE" && c.current_balance > 0;
      if (activeFilter === "due_soon") return c.due_status === "DUE_SOON" && c.current_balance > 0;
      if (activeFilter === "interest") return c.interest_enabled;
      return true;
    });
  }, [customers, searchQuery, activeFilter]);

  // MPIN Handlers
  function handlePinDigit(digit) {
    if (pinBuffer.length < 4) {
      const newPin = pinBuffer + String(digit);
      setPinBuffer(newPin);
      if (newPin.length === 4) {
        setTimeout(() => {
          if (newPin === validPin) {
            setIsLocked(false);
            setPinBuffer("");
          } else {
            alert("⚠️ गलत पिन! डिफ़ॉल्ट पिन " + validPin + " है।");
            setPinBuffer("");
          }
        }, 150);
      }
    }
  }

  function handleQuickUnlock() {
    setIsLocked(false);
    setPinBuffer("");
  }

  async function handleOpenLedger(cust) {
    const details = await Storage.getCustomerFullDetails(cust.id);
    setSelectedCustomer(details || cust);
    setShowLedgerModal(true);
  }

  function promptDelete(cust) {
    setCustomerToDelete(cust);
    setShowDeleteModal(true);
  }

  async function confirmDeleteCustomer() {
    if (!customerToDelete) return;
    try {
      await fetch("/api/customers/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer_id: customerToDelete.id, force: true })
      }).catch(() => {});

      await Storage.deleteCustomer(customerToDelete.id);
      setShowDeleteModal(false);
      setShowLedgerModal(false);
      setCustomerToDelete(null);
      setSelectedCustomer(null);
      await refreshDashboard();
      alert("✅ खाता और सभी लेन-देन सफलतापूर्वक हटा दिए गए!");
    } catch (err) {
      alert("खाता हटाने में त्रुटि हुई!");
    }
  }

  return (
    <div className={`app-container ${largeText ? "large-text" : ""}`}>
      {/* Top Header */}
      <header className="top-nav">
        <div className="top-nav-inner">
          <div className="brand-info">
            <div className="brand-logo">₹</div>
            <div className="brand-text">
              <div className="brand-title">{profile.shop_name || t.appTitle}</div>
              <div className="brand-subtitle">{t.appSubtitle}</div>
            </div>
          </div>

          <div className="top-nav-actions">
            {/* Profile Avatar Widget with golden gear badge & Name underneath */}
            <button
              className="nav-profile-btn"
              onClick={() => setShowSettingsModal(true)}
              title="प्रोफाइल व सेटिंग्स"
            >
              <div className="nav-profile-avatar-wrap">
                <div className="nav-profile-avatar">
                  {ownerPhoto ? (
                    <img src={ownerPhoto} alt="प्रोफाइल फ़ोटो" />
                  ) : (
                    profile.owner_name ? profile.owner_name.substring(0, 1).toUpperCase() : "👤"
                  )}
                </div>
                <div className="nav-profile-gear-badge">⚙️</div>
              </div>
              <div className="nav-profile-name">{profile.owner_name || "जयदेव सिंह"}</div>
            </button>

            <button
              className="nav-icon-btn"
              onClick={() => setIsLocked(true)}
              title="डायरी लॉक करें"
              aria-label="डायरी लॉक करें"
            >
              🔒
            </button>
            <button
              className="nav-icon-btn calc"
              onClick={() => setShowCalcModal(true)}
              title="ब्याज कैलकुलेटर"
              aria-label="ब्याज कैलकुलेटर"
            >
              🧮
            </button>
            <button
              className="nav-lang-btn"
              onClick={() => setLang(lang === "HI" ? "EN" : "HI")}
              title={lang === "HI" ? "Switch to English" : "हिन्दी में देखें"}
            >
              {lang === "HI" ? "EN" : "हि"}
            </button>
          </div>
        </div>
      </header>

      {/* Lock Screen Overlay */}
      {isLocked && (
        <div className="lock-screen-overlay active">
          <div className="lock-brand-box">
            <div className="lock-brand-logo">₹</div>
            <div className="lock-title">{profile.shop_name}</div>
            <div className="lock-subtitle">सुरक्षा पिन दर्ज करें (Enter 4-Digit MPIN)</div>
          </div>

          <div className="pin-dots-container">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`pin-dot ${i < pinBuffer.length ? "filled" : ""}`} />
            ))}
          </div>

          <div className="pin-keypad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
              <button key={digit} className="pin-key" onClick={() => handlePinDigit(digit)}>
                {digit}
              </button>
            ))}
            <button className="pin-key special" onClick={() => setPinBuffer("")}>C</button>
            <button className="pin-key" onClick={() => handlePinDigit(0)}>0</button>
            <button className="pin-key special" onClick={() => setPinBuffer(pinBuffer.slice(0, -1))}>⌫</button>
          </div>

          <div className="lock-footer-info">
            सुरक्षित निजी बही-खाता • <strong>डिफ़ॉल्ट पिन: {validPin}</strong>
            <br />
            <button
              type="button"
              onClick={handleQuickUnlock}
              style={{
                marginTop: "10px",
                background: "rgba(251, 191, 36, 0.18)",
                border: "1px solid #fbbf24",
                color: "#fbbf24",
                borderRadius: "20px",
                padding: "6px 14px",
                fontSize: "12px",
                cursor: "pointer"
              }}
            >
              ⚡ 1-क्लिक अनलॉक (पिन: {validPin})
            </button>
          </div>
        </div>
      )}

      {/* Dashboard Overview Cards */}
      <section className="summary-container">
        <div className="net-balance-card">
          <div className="net-balance-main">
            <div className="net-balance-top">
              <span className="net-balance-icon">💰</span>
              <span className="net-balance-label">{t.totalOutstanding}</span>
            </div>
            <div className="net-balance-val">
              {RuralInterestEngine.formatINR(summaryMetrics.outstanding)}
            </div>
            <div className="net-balance-date">
              📅 {todayLabel} • {summaryMetrics.accounts} {summaryMetrics.accounts === 1 ? "खाता" : "खाते"}
            </div>
          </div>
          <div className="net-balance-sub">🔒 निजी खाता</div>
        </div>

        <div className="metrics-grid">
          <div className="metric-pill gave">
            <div className="metric-icon">↗</div>
            <div className="metric-title">{t.totalGave}</div>
            <div className="metric-number gave">
              {RuralInterestEngine.formatINR(summaryMetrics.gave)}
            </div>
          </div>
          <div className="metric-pill got">
            <div className="metric-icon">↙</div>
            <div className="metric-title">{t.totalGot}</div>
            <div className="metric-number got">
              {RuralInterestEngine.formatINR(summaryMetrics.got)}
            </div>
          </div>
          <div className="metric-pill overdue">
            <div className="metric-icon">⏰</div>
            <div className="metric-title">{t.overdueCount}</div>
            <div className="metric-number overdue">
              {summaryMetrics.overdue} {lang === "HI" ? (summaryMetrics.overdue === 1 ? "खाता" : "खाते") : "accts"}
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="toolbar-section">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-chips">
          {[
            { id: "all", label: t.tabAll },
            { id: "overdue", label: t.tabOverdue },
            { id: "due_soon", label: t.tabDueSoon },
            { id: "interest", label: t.tabInterest }
          ].map((chip) => (
            <button
              key={chip.id}
              className={`chip ${activeFilter === chip.id ? "active" : ""}`}
              onClick={() => setActiveFilter(chip.id)}
            >
              {chip.label}
              <span className="chip-count">{filterCounts[chip.id] || 0}</span>
            </button>
          ))}
        </div>

        {/* Quick actions: monthly interest + monthly register */}
        <div className="quick-actions-row">
          <button
            type="button"
            className="quick-action-btn interest"
            onClick={() => setShowMonthlyInterestModal(true)}
          >
            🌾 इस महीने का ब्याज जोड़ें
          </button>
          <button
            type="button"
            className="quick-action-btn register"
            onClick={() => setShowMonthlyRegisterModal(true)}
          >
            📒 मंथली रजिस्टर
          </button>
          <button
            type="button"
            className="quick-action-btn voice"
            onClick={() => setShowVoiceEntryModal(true)}
          >
            🎙️ बोलकर लिखें
          </button>
        </div>
      </section>

      {/* Customer List */}
      <main className="customers-list">
        {filteredCustomers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📂</div>
            <div className="empty-title">{t.noRecords}</div>
            <p className="empty-desc">
              नीचे <strong>"+ नया उधार खाता जोड़ें"</strong> बटन दबाकर पहला खाता दर्ज करें।
            </p>
          </div>
        ) : (
          filteredCustomers.map((cust) => (
            <div
              key={cust.id}
              className={`customer-card ${cust.current_balance >= 0 ? "is-gave" : "is-got"}`}
              onClick={() => handleOpenLedger(cust)}
            >
              <div className="customer-card-header">
                <div className="cust-name-row">
                  <div className="cust-avatar" style={cust.photo ? undefined : getAvatarStyle(cust.name)}>
                    {cust.photo ? (
                      <img src={cust.photo} alt={cust.name} />
                    ) : (
                      cust.name.substring(0, 1)
                    )}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="cust-name">{cust.name}</div>
                    <div className="cust-village">
                      📍 {cust.village_address || "पता दर्ज नहीं"} • 📞 {cust.phone}
                    </div>
                  </div>
                </div>
                <div className="cust-balance-col">
                  <div className="cust-balance-label">
                    {cust.current_balance >= 0 ? "बाकी लेना है" : "जमा बाकी"}
                  </div>
                  <div className={`cust-balance-amt ${cust.current_balance >= 0 ? "gave" : "got"}`}>
                    {RuralInterestEngine.formatINR(cust.current_balance)}
                  </div>
                </div>
              </div>

              <div className="customer-badges">
                {cust.interest_enabled ? (
                  <span className="badge badge-purple">🌾 ₹{cust.monthly_rate_pct} सैकड़ा ब्याज</span>
                ) : (
                  <span className="badge badge-neutral">0% बिना ब्याज</span>
                )}
                {cust.due_badge_class && cust.earliest_due_date && (
                  <span className={`badge ${cust.due_badge_class}`}>📅 {cust.due_label}</span>
                )}
              </div>

              <div className="customer-card-actions">
                <button
                  className="btn-sm-whatsapp"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCustomer(cust);
                    setShowWhatsAppModal(true);
                  }}
                >
                  💬 {t.whatsappBtn}
                </button>
                <button
                  className="btn-sm-view"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenLedger(cust);
                  }}
                >
                  📖 {t.viewLedgerBtn}
                </button>
                <button
                  className="btn-sm-delete"
                  title="उधार खाता हटाएं"
                  onClick={(e) => {
                    e.stopPropagation();
                    promptDelete(cust);
                  }}
                >
                  🗑️ {t.deleteBtn}
                </button>
              </div>
            </div>
          ))
        )}
      </main>

      {/* Floating Bottom Button */}
      <div className="floating-bottom-bar">
        <button
          className="btn-big-add-customer"
          onClick={() => setShowAddCustomerModal(true)}
        >
          {t.addCustomerBtn}
        </button>
      </div>

      {/* MODALS */}
      {showAddCustomerModal && (
        <AddCustomerModal
          onClose={() => setShowAddCustomerModal(false)}
          onSuccess={refreshDashboard}
        />
      )}

      {showLedgerModal && selectedCustomer && (
        <LedgerModal
          customer={selectedCustomer}
          onClose={() => setShowLedgerModal(false)}
          onRefresh={refreshDashboard}
          onAddTx={(type) => {
            setActiveTxType(type);
            setShowAddTxModal(true);
          }}
          onSettle={() => setShowSettlementModal(true)}
          onWhatsApp={() => setShowWhatsAppModal(true)}
          onEditInterest={() => setShowInterestModal(true)}
          validPin={validPin}
          onEditCustomer={() => setShowEditCustomerModal(true)}
          onHisabCard={() => setShowHisabCardModal(true)}
          onEditTx={(tx) => {
            setEditingTx(tx);
            setShowAddTxModal(true);
          }}
          onPhotoChange={async (dataURL) => {
            await Storage.updateCustomerPhoto(selectedCustomer.id, dataURL);
            const details = await Storage.getCustomerFullDetails(selectedCustomer.id);
            setSelectedCustomer(details);
            await refreshDashboard();
          }}
          onDelete={() => promptDelete(selectedCustomer)}
        />
      )}

      {showInterestModal && selectedCustomer && (
        <InterestEditModal
          customer={selectedCustomer}
          onClose={() => setShowInterestModal(false)}
          onSaved={async () => {
            setShowInterestModal(false);
            const details = await Storage.getCustomerFullDetails(selectedCustomer.id);
            setSelectedCustomer(details);
            await refreshDashboard();
          }}
        />
      )}

      {showEditCustomerModal && selectedCustomer && (
        <EditCustomerModal
          customer={selectedCustomer}
          onClose={() => setShowEditCustomerModal(false)}
          onSaved={async () => {
            setShowEditCustomerModal(false);
            const details = await Storage.getCustomerFullDetails(selectedCustomer.id);
            setSelectedCustomer(details);
            await refreshDashboard();
          }}
        />
      )}

      {showHisabCardModal && selectedCustomer && (
        <HisabCardModal
          customer={selectedCustomer}
          profile={profile}
          onClose={() => setShowHisabCardModal(false)}
        />
      )}

      {showMonthlyInterestModal && (
        <MonthlyInterestModal
          customers={customers}
          onClose={() => setShowMonthlyInterestModal(false)}
          onApplied={async () => {
            setShowMonthlyInterestModal(false);
            await refreshDashboard();
          }}
        />
      )}

      {showMonthlyRegisterModal && (
        <MonthlyRegisterModal
          profile={profile}
          onClose={() => setShowMonthlyRegisterModal(false)}
        />
      )}

      {showVoiceEntryModal && (
        <VoiceEntryModal
          customers={customers}
          onClose={() => setShowVoiceEntryModal(false)}
          onSaved={async () => {
            setShowVoiceEntryModal(false);
            await refreshDashboard();
          }}
        />
      )}

      {showAddTxModal && selectedCustomer && (
        <AddTxModal
          customer={selectedCustomer}
          initialType={activeTxType}
          editingTx={editingTx}
          onClose={() => {
            setShowAddTxModal(false);
            setEditingTx(null);
          }}
          onSuccess={async () => {
            setShowAddTxModal(false);
            setEditingTx(null);
            await refreshDashboard();
          }}
        />
      )}

      {showSettlementModal && selectedCustomer && (
        <SettlementModal
          customer={selectedCustomer}
          onClose={() => setShowSettlementModal(false)}
          onSuccess={async () => {
            setShowSettlementModal(false);
            await refreshDashboard();
          }}
        />
      )}

      {showCalcModal && (
        <StandaloneCalculatorModal onClose={() => setShowCalcModal(false)} />
      )}

      {showWhatsAppModal && selectedCustomer && (
        <WhatsAppModal
          customer={selectedCustomer}
          onClose={() => setShowWhatsAppModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          profile={profile}
          validPin={validPin}
          ownerPhoto={ownerPhoto}
          onPhotoChange={(dataURL) => setOwnerPhoto(dataURL)}
          largeText={largeText}
          onLargeTextChange={(v) => setLargeTextPref(v)}
          autoLockMin={autoLockMin}
          onAutoLockChange={(v) => setAutoLockPref(v)}
          onDataRestored={async () => {
            setSelectedCustomer(null);
            await refreshProfile();
            await refreshDashboard();
          }}
          onClose={() => setShowSettingsModal(false)}
          onSaveProfile={(newProf) => {
            setProfile(newProf);
            refreshProfile();
          }}
          onPinChange={(newPin) => changeValidPin(newPin)}
          onClearData={async () => {
            await refreshDashboard();
          }}
        />
      )}

      {showDeleteModal && customerToDelete && (
        <DeleteConfirmModal
          customer={customerToDelete}
          validPin={validPin}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={confirmDeleteCustomer}
        />
      )}
    </div>
  );
}

// ==============================================================================
// MODAL: ADD CUSTOMER
// ==============================================================================
function AddCustomerModal({ onClose, onSuccess }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [village, setVillage] = useState("");
  const [limit, setLimit] = useState("50000");
  const [interestEnabled, setInterestEnabled] = useState(false);
  const [rate, setRate] = useState("2.0");
  const [compoundMode, setCompoundMode] = useState("NONE");
  const [photo, setPhoto] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  async function handlePhotoFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataURL = await Storage.resizeImage(file, 320, 0.82);
      setPhoto(dataURL);
    } catch (err) {
      alert("⚠️ फ़ोटो लोड नहीं हो सकी। कृपया कोई और फ़ोटो चुनें।");
    } finally {
      setPhotoBusy(false);
    }
  }

  // Contact Picker API — supported in Chrome/Android (incl. installed PWA/TWA)
  const supportsContactPicker =
    typeof navigator !== "undefined" &&
    "contacts" in navigator &&
    typeof navigator.contacts?.select === "function";

  async function handlePickContact() {
    if (!supportsContactPicker) {
      alert("⚠️ इस ब्राउज़र/डिवाइस में कॉन्टैक्ट चुनने की सुविधा नहीं है।\nकृपया नाम और मोबाइल नंबर खुद से टाइप करें।");
      return;
    }
    try {
      const picked = await navigator.contacts.select(["name", "tel"], { multiple: false });
      if (picked && picked.length > 0) {
        const c = picked[0];
        if (c.name && c.name[0]) setName(String(c.name[0]));
        if (c.tel && c.tel[0]) {
          const digits = String(c.tel[0]).replace(/\D/g, "");
          // Keep last 10 digits (Indian mobile) so wa.me link works
          setPhone(digits.length > 10 ? digits.slice(-10) : digits);
        }
      }
    } catch (err) {
      // User cancelled the picker — ignore silently
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      alert("कृपया नाम और मोबाइल नंबर भरें!");
      return;
    }

    await Storage.addCustomer({
      name: name.trim(),
      phone: phone.trim(),
      village: village.trim(),
      credit_limit: limit,
      interest_enabled: interestEnabled,
      monthly_rate_pct: rate,
      compounding_mode: compoundMode,
      photo: photo || ""
    });

    onClose();
    onSuccess();
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-header">
          <div className="modal-title">👤 नया व्यक्ति / उधार खाता जोड़ें</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <button
              type="button"
              className="btn-contact-pick"
              onClick={handlePickContact}
            >
              📱 कॉन्टेक्ट लिस्ट से नाम व नंबर चुनें
            </button>
            {!supportsContactPicker && (
              <div style={{ fontSize: "11.5px", color: "var(--text-muted)", margin: "-8px 0 14px", textAlign: "center" }}>
                (इस ब्राउज़र में ऑटो-पिक उपलब्ध नहीं — नीचे खुद से भरें)
              </div>
            )}

            {/* Optional customer photo */}
            <div className="cust-photo-row">
              <div className="cust-photo-frame">
                {photo ? (
                  <img src={photo} alt="ग्राहक फ़ोटो" />
                ) : (
                  <span>👤</span>
                )}
              </div>
              <label className="btn-photo-pick" style={{ margin: 0 }}>
                📷 {photo ? "फ़ोटो बदलें" : "फ़ोटो जोड़ें (वैकल्पिक)"}
                <input type="file" accept="image/*" onChange={handlePhotoFile} className="file-input-hidden" disabled={photoBusy} />
              </label>
              {photo && (
                <button type="button" className="btn-photo-remove" onClick={() => setPhoto(null)} disabled={photoBusy}>
                  ✕
                </button>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">उधार लेने वाले का नाम *</label>
              <input
                type="text"
                className="form-input"
                placeholder="उदा: रामेश्वर शर्मा"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">मोबाइल नंबर (WhatsApp Phone) *</label>
              <input
                type="tel"
                className="form-input"
                placeholder="उदा: 9829123456"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">गांव / पता / संबंध</label>
              <input
                type="text"
                className="form-input"
                placeholder="उदा: रामपुरा, बस्सी या दोस्त / रिश्तेदार"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">उधार सीमा (Max Loan Limit ₹)</label>
              <input
                type="number"
                className="form-input"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
              />
            </div>

            <div style={{ background: "#fff7ed", border: "1.5px dashed #fdba74", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  style={{ width: "18px", height: "18px" }}
                  checked={interestEnabled}
                  onChange={(e) => setInterestEnabled(e.target.checked)}
                />
                <span>🌾 इस खाते पर ग्रामीण सैकड़ा ब्याज लागू करें</span>
              </label>

              {interestEnabled && (
                <div style={{ marginTop: "10px" }}>
                  <div className="form-group" style={{ marginBottom: "8px" }}>
                    <label className="form-label">मासिक दर (₹ सैकड़ा प्रति माह)</label>
                    <input
                      type="number"
                      step="0.25"
                      className="form-input"
                      value={rate}
                      onChange={(e) => setRate(e.target.value)}
                      placeholder="2.0 = ₹2 सैकड़ा (2% प्रतिमाह)"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">खाता पलटी / चक्रवृद्धि चक्र</label>
                    <select
                      className="form-select"
                      value={compoundMode}
                      onChange={(e) => setCompoundMode(e.target.value)}
                    >
                      <option value="NONE">साधारण ब्याज (Simple Interest)</option>
                      <option value="6_MONTHS">छमाही खाता पलटी (6 Months Compound)</option>
                      <option value="12_MONTHS">सालाना खाता पलटी (Annual Compound)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary-action btn-submit-save">
              खाता सुरक्षित करें
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: ADD TRANSACTION (LENT / REPAID)
// ==============================================================================
function AddTxModal({ customer, initialType, editingTx, onClose, onSuccess }) {
  const isEditing = !!editingTx;
  const [type, setType] = useState(editingTx ? editingTx.type : initialType || "CREDIT_GIVEN");
  const [amount, setAmount] = useState(editingTx ? String(editingTx.total_amount || "") : "");
  const [date, setDate] = useState(editingTx ? editingTx.transaction_date : new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState(() => {
    if (editingTx && editingTx.due_date) return editingTx.due_date;
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().split("T")[0];
  });
  const [details, setDetails] = useState(editingTx ? editingTx.item_details || "" : "");
  const [mode, setMode] = useState(
    editingTx && ["CASH", "UPI", "BANK_TRANSFER"].includes(editingTx.payment_mode) ? editingTx.payment_mode : "CASH"
  );

  // Voice entry (Chrome Web Speech API — hi-IN). Fills amount/type/note directly.
  const SpeechRecognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const voiceSupported = !!SpeechRecognition && !isEditing;
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const recognitionRef = useRef(null);

  function applyVoiceText(text) {
    setVoiceText(text);
    const t = text.toLowerCase();
    const gotWords = ["वापस", "wapas", "mila", "मिला", "jama", "जमा", "paisa", "पैसे", "lautaya", "लौटाया", "chuka", "चुका"];
    const gaveWords = ["diya", "दिया", "udhar", "उधार", "lent", "दे दिया"];
    // only flip type when speech clearly says repayment/lent
    if (gotWords.some((w) => t.includes(w))) setType("PAYMENT_RECEIVED");
    else if (gaveWords.some((w) => t.includes(w))) setType("CREDIT_GIVEN");

    const amt = parseHindiAmount(text);
    if (amt) setAmount(String(amt));

    // Keep the spoken words as the note unless it is just a pure amount
    const cleaned = text.replace(/\d[\d,]*/g, "").trim();
    if (cleaned && cleaned.length >= 2) setDetails(text);
  }

  function toggleVoice() {
    if (!voiceSupported) return;
    if (voiceListening) {
      try { recognitionRef.current && recognitionRef.current.stop(); } catch (e) { /* ignore */ }
      setVoiceListening(false);
      return;
    }
    try {
      const rec = new SpeechRecognition();
      rec.lang = "hi-IN";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        let finalText = "";
        let interimText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          if (r.isFinal) finalText += r[0].transcript;
          else interimText += r[0].transcript;
        }
        const text = (finalText || interimText).trim();
        if (text) applyVoiceText(text);
        if (finalText) setVoiceListening(false);
      };
      rec.onerror = (event) => {
        setVoiceListening(false);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          alert("⚠️ माइक की अनुमति नहीं मिली।\nब्राउज़र/फ़ोन की Settings में Microphone अनुमति दें, फिर दोबारा कोशिश करें।");
        } else if (event.error === "no-speech") {
          alert("🎙️ कुछ सुनाई नहीं दिया — कृपया फिर से बोलें।");
        } else if (event.error === "network") {
          alert("⚠️ वॉइस के लिए इंटरनेट चाहिए (Chrome की सुविधा)।\nनेटवर्क चालू करके फिर कोशिश करें।");
        }
      };
      rec.onend = () => setVoiceListening(false);
      rec.start();
      recognitionRef.current = rec;
      setVoiceListening(true);
    } catch (e) {
      setVoiceListening(false);
      alert("⚠️ वॉइस शुरू नहीं हो सकी। कृपया हाथ से भरें।");
    }
  }

  useEffect(() => {
    return () => {
      try { recognitionRef.current && recognitionRef.current.stop(); } catch (e) { /* ignore */ }
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    const numAmt = parseFloat(amount);
    if (isNaN(numAmt) || numAmt <= 0) {
      alert("कृपया वैध रकम भरें!");
      return;
    }

    if (isEditing) {
      await Storage.updateTransaction(editingTx.id, {
        type,
        amount: numAmt,
        date,
        due_date: type === "CREDIT_GIVEN" ? dueDate : null,
        item_details: details.trim(),
        payment_mode: mode
      });
      alert("✅ लेन-देन सुधार दिया गया!");
    } else {
      await Storage.addTransaction({
        customer_id: customer.id,
        type,
        amount: numAmt,
        date,
        due_date: type === "CREDIT_GIVEN" ? dueDate : null,
        item_details: details.trim(),
        payment_mode: mode
      });
    }

    onSuccess();
  }

  const isLent = type === "CREDIT_GIVEN";

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-header">
          <div className="modal-title">
            {isEditing ? "✏️ लेन-देन सुधारें" : "लेन-देन दर्ज करें"}: <span style={{ color: "var(--primary)" }}>{customer.name}</span>
          </div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="tx-type-toggle">
              <button
                type="button"
                className={`tx-type-btn gave ${isLent ? "selected" : ""}`}
                onClick={() => setType("CREDIT_GIVEN")}
              >
                🔴 उधार दिया (- Lent)
              </button>
              <button
                type="button"
                className={`tx-type-btn got ${!isLent ? "selected" : ""}`}
                onClick={() => setType("PAYMENT_RECEIVED")}
              >
                🟢 पैसे वापस मिले (+ Got)
              </button>
            </div>

            {/* Voice entry */}
            {voiceSupported ? (
              <div style={{ background: voiceListening ? "#fff1f2" : "#fff7ed", border: `1.5px dashed ${voiceListening ? "#fda4af" : "#fdba74"}`, borderRadius: "10px", padding: "10px 12px", marginBottom: "14px" }}>
                <button
                  type="button"
                  className="btn-sm-view"
                  style={{ width: "100%", padding: "11px", fontWeight: 800, fontSize: "15px", background: voiceListening ? "#e11d48" : "#fff", color: voiceListening ? "#fff" : "#9a3412", borderColor: voiceListening ? "#e11d48" : "#fdba74" }}
                  onClick={toggleVoice}
                >
                  {voiceListening ? "🔴 सुन रहा है… बोलें (रोकने के लिए दबाएं)" : "🎙️ बोलकर भरें — “दो हज़ार रुपये उधार दिया”"}
                </button>
                {voiceText && (
                  <div style={{ fontSize: "12.5px", color: "var(--text-muted)", marginTop: "8px", textAlign: "center" }}>
                    सुना: <strong style={{ color: "var(--primary)" }}>{voiceText}</strong>
                  </div>
                )}
                <div style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "6px", textAlign: "center" }}>
                  हिंदी/अंग्रेज़ी — “पाँच हज़ार वापस मिला” भी चलेगा
                </div>
              </div>
            ) : !isEditing && (
              <div style={{ fontSize: "11.5px", color: "var(--text-muted)", textAlign: "center", marginBottom: "10px" }}>
                (इस ब्राउज़र में वॉइस उपलब्ध नहीं — नीचे हाथ से भरें)
              </div>
            )}

            <div className="form-group">
              <label className="form-label">रकम (Amount ₹) *</label>
              <input
                type="number"
                step="1"
                className="form-input"
                placeholder="उदा: 10000"
                style={{ fontSize: "20px", fontWeight: 800 }}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label">तारीख (Date)</label>
              <input
                type="date"
                className="form-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            {isLent && (
              <div className="form-group">
                <label className="form-label">वापस करने की वादा तारीख (Promised Due Date)</label>
                <input
                  type="date"
                  className="form-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">कारण / नोट / विवरण</label>
              <input
                type="text"
                className="form-input"
                placeholder="उदा: खाद-बीज खर्च, घरेलू कार्य हेतु नकद"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">माध्यम (Payment Mode)</label>
              <select className="form-select" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="CASH">💵 नकद (Cash)</option>
                <option value="UPI">📱 UPI / PhonePe / GPay</option>
                <option value="BANK_TRANSFER">🏦 बैंक ट्रांसफर (NEFT/IMPS)</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn-primary-action"
              style={{ background: isLent ? "var(--gave-red)" : "var(--got-green)" }}
            >
              {isEditing ? "💾 सुधार सुरक्षित करें" : isLent ? "उधार दिया (- Lent) दर्ज करें" : "पैसे वापस मिले (+ Received) दर्ज करें"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: CUSTOMER LEDGER (उधार-वापसी खाता विवरण)
// ==============================================================================
function LedgerModal({ customer, onClose, onRefresh, onAddTx, onSettle, onWhatsApp, onEditInterest, onPhotoChange, onEditCustomer, onHisabCard, onEditTx, validPin, onDelete }) {
  const isEnabled = customer.interest_settings && customer.interest_settings.is_enabled;
  const compLabel = isEnabled
    ? customer.interest_settings.compounding_mode === "6_MONTHS"
      ? "छमाही खाता पलटी"
      : customer.interest_settings.compounding_mode === "12_MONTHS"
      ? "सालाना खाता पलटी"
      : "साधारण ब्याज"
    : "";

  async function handlePhotoFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataURL = await Storage.resizeImage(file, 320, 0.82);
      await onPhotoChange(dataURL);
    } catch (err) {
      alert("⚠️ फ़ोटो लोड नहीं हो सकी। कृपया कोई और फ़ोटो चुनें।");
    }
  }

  // Transaction delete (PIN-gated)
  const [txToDelete, setTxToDelete] = useState(null);
  const [txPin, setTxPin] = useState("");
  const [txPinError, setTxPinError] = useState("");

  async function confirmDeleteTx() {
    if (txPin !== validPin) {
      setTxPinError("❌ गलत पिन! सही सुरक्षा पिन डालें।");
      return;
    }
    await Storage.deleteTransaction(txToDelete.id);
    setTxToDelete(null);
    setTxPin("");
    setTxPinError("");
    if (onRefresh) await onRefresh();
    alert("✅ लेन-देन हटा दिया गया!");
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet" style={{ maxWidth: "650px" }}>
        <div className="modal-header">
          <div className="modal-title">📖 उधार-वापसी खाता विवरण</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        <div className="ledger-view-header">
          <div className="ledger-customer-box">
            <div style={{ display: "flex", gap: "12px", alignItems: "center", minWidth: 0 }}>
              <label className="ledger-photo-frame" title="फ़ोटो बदलें">
                {customer.photo ? (
                  <img src={customer.photo} alt={customer.name} />
                ) : (
                  <span>{customer.name.substring(0, 1)}</span>
                )}
                <span className="ledger-photo-badge">📷</span>
                <input type="file" accept="image/*" onChange={handlePhotoFile} className="file-input-hidden" />
              </label>
              <div style={{ minWidth: 0 }}>
                <h2 style={{ fontSize: "18px", fontWeight: 800 }}>{customer.name}</h2>
                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  📍 {customer.village_address || "पता दर्ज नहीं"}
                </div>
                <div style={{ fontSize: "12px", color: "var(--primary)", fontWeight: 600 }}>
                  📞 {customer.phone}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-end" }}>
              {isEnabled ? (
                <span className="badge badge-purple">
                  🌾 ₹{customer.interest_settings.monthly_rate_pct} सैकड़ा/माह ({compLabel})
                </span>
              ) : (
                <span className="badge badge-neutral">🌾 0% बिना ब्याज</span>
              )}
              <button
                type="button"
                className="btn-sm-view"
                style={{ padding: "4px 10px", fontSize: "12px", background: "#fff7ed", color: "#9a3412", borderColor: "#fdba74" }}
                onClick={onEditInterest}
              >
                ✏️ ब्याज दर बदलें
              </button>
              <button
                type="button"
                className="btn-sm-view"
                style={{ padding: "4px 10px", fontSize: "12px", background: "#fefce8", color: "#854d0e", borderColor: "#fde047" }}
                onClick={onEditCustomer}
              >
                👤 जानकारी बदलें
              </button>
            </div>
          </div>

          <div className="ledger-balance-box">
            <div>
              <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600 }}>
                दिया गया मूलधन (Principal)
              </div>
              <div style={{ fontSize: "20px", fontWeight: 800, color: "var(--gave-red)" }}>
                {RuralInterestEngine.formatINR(customer.current_balance)}
              </div>
            </div>
            {isEnabled && (
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600 }}>
                  आज तक का ब्याज (Interest)
                </div>
                <div style={{ fontSize: "16px", fontWeight: 700, color: "var(--interest-purple)" }}>
                  {RuralInterestEngine.formatINR(customer.live_accrued_interest || 0)}
                </div>
              </div>
            )}
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600 }}>
                आज कुल वापस लेना है (Total)
              </div>
              <div style={{ fontSize: "20px", fontWeight: 800, color: "#b91c1c" }}>
                {RuralInterestEngine.formatINR(customer.total_payable_now || customer.current_balance)}
              </div>
            </div>
          </div>
        </div>

        {/* Action bar */}
        <div className="ledger-action-bar">
          <button className="btn-ledger-gave" onClick={() => onAddTx("CREDIT_GIVEN")}>
            🔴 और उधार दिया (- Lent More)
          </button>
          <button className="btn-ledger-got" onClick={() => onAddTx("PAYMENT_RECEIVED")}>
            🟢 पैसे वापस मिले (+ Got Repayment)
          </button>
        </div>

        <div className="ledger-tools">
          <button className="btn-sm-whatsapp" style={{ flex: "1 1 150px" }} onClick={onWhatsApp}>
            💬 व्हाट्सएप स्मरण
          </button>
          <button className="btn-sm-view" style={{ background: "#fff1f2", color: "#991b1b", borderColor: "#fca5a5" }} onClick={onSettle}>
            🤝 ब्याज हिसाब व चुकता
          </button>
          <button className="btn-sm-view" onClick={() => window.print()}>
            🖨️ पर्ची
          </button>
          <button
            className="btn-sm-view"
            style={{ background: "#fff7ed", color: "#9a3412", borderColor: "#fdba74" }}
            onClick={onHisabCard}
          >
            🪪 हिसाब कार्ड
          </button>
          <button className="btn-delete-cust" style={{ padding: "8px 12px", fontSize: "12.5px" }} onClick={onDelete}>
            🗑️ हटाएं
          </button>
        </div>

        {/* Transactions timeline */}
        <div className="tx-timeline">
          {!customer.transactions || customer.transactions.length === 0 ? (
            <div style={{ textAlign: "center", color: "#a1938f", padding: "24px" }}>
              कोई लेन-देन दर्ज नहीं है।
            </div>
          ) : (
            customer.transactions.map((tx) => {
              const isGave = tx.type === "CREDIT_GIVEN" || tx.type === "INTEREST_APPLIED";
              let badge = "🔴 उधार दिया";
              if (tx.type === "PAYMENT_RECEIVED") badge = "🟢 वापस मिला";
              else if (tx.type === "INTEREST_APPLIED") badge = "🟣 ब्याज जोड़ा";
              else if (tx.type === "DISCOUNT_WAIVED") badge = "🟡 ब्याज छूट";

              return (
                <div key={tx.id} className={`tx-row ${isGave ? "gave" : "got"}`}>
                  <div className="tx-row-details">
                    <div className="tx-row-item">{badge}: {tx.item_details || "लेन-देन"}</div>
                    <div className="tx-row-meta">
                      📅 {tx.transaction_date} {tx.due_date ? `• वादा तारीख: ${tx.due_date}` : ""} • माध्यम: {tx.payment_mode}
                    </div>
                  </div>
                  <div className="tx-row-amt">
                    <div className={`tx-row-amt-val ${isGave ? "gave" : "got"}`}>
                      {isGave ? "-" : "+"}{RuralInterestEngine.formatINR(tx.total_amount)}
                    </div>
                    <div className="tx-row-actions">
                      {(tx.type === "CREDIT_GIVEN" || tx.type === "PAYMENT_RECEIVED") && (
                        <button
                          type="button"
                          className="tx-action-btn"
                          title="सुधारें"
                          onClick={() => onEditTx && onEditTx(tx)}
                        >
                          ✏️
                        </button>
                      )}
                      <button
                        type="button"
                        className="tx-action-btn danger"
                        title="हटाएं"
                        onClick={() => {
                          setTxToDelete(tx);
                          setTxPin("");
                          setTxPinError("");
                        }}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom prominent delete button */}
        <div className="delete-warning-box" style={{ margin: "4px 16px 20px", textAlign: "center" }}>
          <div className="delete-warning-title" style={{ justifyContent: "center" }}>
            ⚠️ खाता समाप्त करना चाहते हैं?
          </div>
          <p className="delete-warning-desc">
            इस खाते के सभी लेन-देन और ब्याज इतिहास हमेशा के लिए मिट जाएंगे।
          </p>
          <button
            type="button"
            className="btn-delete-cust"
            style={{ width: "100%", padding: "10px", fontSize: "13.5px" }}
            onClick={onDelete}
          >
            🗑️ {customer.name} का उधार खाता हटाएं
          </button>
        </div>
      </div>

      {/* Transaction delete PIN gate */}
      {txToDelete && (
        <div
          className="modal-backdrop open"
          style={{ zIndex: 9999 }}
          onClick={(e) => e.target === e.currentTarget && setTxToDelete(null)}
        >
          <div className="modal-sheet" style={{ maxWidth: "400px" }}>
            <div className="modal-header" style={{ borderBottom: "1px solid #fee2e2", background: "#fff1f2" }}>
              <div className="modal-title" style={{ color: "#e11d48" }}>🗑️ लेन-देन हटाएं</div>
              <button className="btn-close-modal" onClick={() => setTxToDelete(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ padding: "20px" }}>
              <p style={{ fontSize: "13.5px", marginBottom: "6px" }}>
                <strong>{RuralInterestEngine.formatINR(txToDelete.total_amount)}</strong> — {txToDelete.item_details || "लेन-देन"} ({txToDelete.transaction_date})
              </p>
              <p style={{ fontSize: "12.5px", color: "var(--text-muted)", marginBottom: "14px" }}>
                ये लेन-देन हमेशा के लिए हट जाएगा और खाते की बकाया राशि ठीक हो जाएगी।
              </p>
              <div className="form-group" style={{ textAlign: "left", marginBottom: "14px" }}>
                <label className="form-label">🔒 सुरक्षा पिन डालें</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  className="form-input"
                  style={{ textAlign: "center", letterSpacing: "10px", fontSize: "18px", fontWeight: 700 }}
                  placeholder="••••"
                  value={txPin}
                  onChange={(e) => {
                    setTxPin(e.target.value.replace(/\D/g, ""));
                    setTxPinError("");
                  }}
                />
                {txPinError && (
                  <div style={{ color: "#e11d48", fontSize: "12.5px", marginTop: "6px", fontWeight: 600 }}>{txPinError}</div>
                )}
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button type="button" className="btn-sm-view" style={{ flex: 1, padding: "11px", background: "#f6f2f1" }} onClick={() => setTxToDelete(null)}>
                  रद्द करें
                </button>
                <button
                  type="button"
                  className="btn-delete-cust"
                  style={{ flex: 1, padding: "11px", fontWeight: 700, opacity: txPin.length === 4 ? 1 : 0.55 }}
                  onClick={confirmDeleteTx}
                >
                  हाँ, हटाएं
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==============================================================================
// MODAL: SETTLEMENT & WAIVER (हिसाब चुकता व ब्याज छूट)
// ==============================================================================
function SettlementModal({ customer, onClose, onSuccess }) {
  const [payment, setPayment] = useState(customer.total_payable_now || customer.current_balance || 0);
  const [waiver, setWaiver] = useState(0);
  const [mode, setMode] = useState("CASH");

  const prin = customer.current_balance || 0;
  const int = customer.live_accrued_interest || 0;

  const netPayable = Math.max(0, prin + Math.max(0, int - waiver));
  const allocation = RuralInterestEngine.allocatePartialRepayment(prin, int, payment, waiver);

  async function handleSubmit(e) {
    e.preventDefault();
    const todayStr = new Date().toISOString().split("T")[0];

    if (waiver > 0) {
      await Storage.addTransaction({
        customer_id: customer.id,
        type: "DISCOUNT_WAIVED",
        amount: waiver,
        date: todayStr,
        item_details: "खाता चुकता करने पर ब्याज छूट (Waived Interest)",
        payment_mode: "ADJUSTMENT"
      });
    }

    if (payment > 0) {
      await Storage.addTransaction({
        customer_id: customer.id,
        type: "PAYMENT_RECEIVED",
        amount: payment,
        date: todayStr,
        item_details: "खाता चुकता / पैसे वापस मिले",
        payment_mode: mode
      });
    }

    onSuccess();
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-header">
          <div className="modal-title">🤝 ब्याज हिसाब व खाता चुकता: {customer.name}</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="settle-summary-box">
              <div className="settle-metric-row">
                <span>दिया गया मूलधन (Principal):</span>
                <strong>{RuralInterestEngine.formatINR(prin)}</strong>
              </div>
              <div className="settle-metric-row">
                <span>आज तक का ब्याज (Accrued Interest):</span>
                <strong style={{ color: "var(--interest-purple)" }}>{RuralInterestEngine.formatINR(int)}</strong>
              </div>
              <div className="settle-metric-row highlight">
                <span>शुद्ध देय राशि (Net Payable):</span>
                <strong>{RuralInterestEngine.formatINR(netPayable)}</strong>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">ब्याज छूट / रियायत (Discount / Waiver ₹)</label>
              <input
                type="number"
                className="form-input"
                value={waiver}
                onChange={(e) => setWaiver(parseFloat(e.target.value) || 0)}
                placeholder="0"
              />
            </div>

            <div className="form-group">
              <label className="form-label">वापस जमा रकम (Payment Amount ₹) *</label>
              <input
                type="number"
                className="form-input"
                style={{ fontSize: "20px", fontWeight: 800, color: "var(--got-green)" }}
                value={payment}
                onChange={(e) => setPayment(parseFloat(e.target.value) || 0)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">भुगतान माध्यम (Mode)</label>
              <select className="form-select" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="CASH">💵 नकद (Cash)</option>
                <option value="UPI">📱 UPI / PhonePe / GPay</option>
                <option value="BANK_TRANSFER">🏦 बैंक ट्रांसफर</option>
              </select>
            </div>

            <div style={{ background: "#faf8f7", padding: "12px", borderRadius: "8px", marginBottom: "16px", border: "1px solid var(--border-color)" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>भुगतान के बाद शेष:</div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                <span>बाकी मूलधन: {RuralInterestEngine.formatINR(allocation.remainingPrincipal)}</span>
                <span>बाकी ब्याज: {RuralInterestEngine.formatINR(allocation.remainingAccruedInterest)}</span>
              </div>
              <div style={{ marginTop: "6px" }}>
                <span className={`badge ${allocation.isFullySettled ? "badge-success" : "badge-warning"}`}>
                  {allocation.isFullySettled ? "✅ पूर्ण खाता चुकता (100% Settled)" : "⚠️ आंशिक भुगतान (Partial Repayment)"}
                </span>
              </div>
            </div>

            <button type="submit" className="btn-primary-action" style={{ background: "var(--got-green)" }}>
              भुगतान सुरक्षित करें व खाता अद्यतन करें
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: STANDALONE RURAL INTEREST CALCULATOR
// ==============================================================================
function StandaloneCalculatorModal({ onClose }) {
  const [principal, setPrincipal] = useState(10000);
  const [rate, setRate] = useState(2.0);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [compMode, setCompMode] = useState("NONE");
  const [basis, setBasis] = useState("30_DAYS_MONTH");

  const calcResult = useMemo(() => {
    if (!startDate || !endDate || new Date(endDate) < new Date(startDate)) {
      return null;
    }
    return RuralInterestEngine.calculateCompoundInterest(
      principal,
      rate,
      startDate,
      endDate,
      compMode,
      basis
    );
  }, [principal, rate, startDate, endDate, compMode, basis]);

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-header">
          <div className="modal-title">🧮 ग्रामीण सैकड़ा ब्याज कैलकुलेटर</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">मूलधन (Principal Amount ₹)</label>
            <input
              type="number"
              className="form-input"
              value={principal}
              onChange={(e) => setPrincipal(parseFloat(e.target.value) || 0)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">मासिक दर (₹ सैकड़ा प्रति माह)</label>
            <input
              type="number"
              step="0.25"
              className="form-input"
              value={rate}
              onChange={(e) => setRate(parseFloat(e.target.value) || 0)}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div className="form-group">
              <label className="form-label">शुरुआती तारीख</label>
              <input
                type="date"
                className="form-input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">अंतिम तारीख</label>
              <input
                type="date"
                className="form-input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div className="form-group">
              <label className="form-label">खाता पलटी (चक्रवृद्धि)</label>
              <select className="form-select" value={compMode} onChange={(e) => setCompMode(e.target.value)}>
                <option value="NONE">साधारण ब्याज</option>
                <option value="6_MONTHS">छमाही खाता पलटी</option>
                <option value="12_MONTHS">सालाना खाता पलटी</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">दिन गणना नियम</label>
              <select className="form-select" value={basis} onChange={(e) => setBasis(e.target.value)}>
                <option value="30_DAYS_MONTH">मंडी 30-दिन नियम</option>
                <option value="EXACT_CALENDAR_DAYS">वास्तविक कैलेंडर दिन</option>
              </select>
            </div>
          </div>

          {calcResult && (
            <div className="calc-result-box">
              <div className="calc-muted" style={{ fontSize: "12px" }}>
                समय अवधि: <strong style={{ color: "#7f1d1d" }}>{calcResult.duration.formattedDuration}</strong>
              </div>
              <div className="calc-row">
                <span>साधारण ब्याज:</span>
                <strong>{RuralInterestEngine.formatINR(calcResult.simpleInterest)}</strong>
              </div>
              <div className="calc-row">
                <span>खाता पलटी वृद्धि:</span>
                <strong>{RuralInterestEngine.formatINR(calcResult.compoundAddition)}</strong>
              </div>
              <div className="calc-row highlight">
                <span>कुल ब्याज:</span>
                <span>{RuralInterestEngine.formatINR(calcResult.totalInterest)}</span>
              </div>
              <div className="calc-row" style={{ fontSize: "17px", fontWeight: 900, color: "#991b1b", marginTop: "4px" }}>
                <span>कुल देय (मूलधन + ब्याज):</span>
                <span style={{ color: "#991b1b" }}>{RuralInterestEngine.formatINR(calcResult.totalPayable)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: WHATSAPP REMINDER DISPATCH
// ==============================================================================
function WhatsAppModal({ customer, onClose }) {
  const [lang, setLang] = useState("HI");
  const [customNote, setCustomNote] = useState("");

  const messageText = useMemo(() => {
    return WhatsAppDispatcher.composeMessage({
      customerName: customer.name,
      totalBalance: customer.total_payable_now || customer.current_balance,
      principalAmount: customer.current_balance,
      accruedInterest: customer.live_accrued_interest || 0,
      dueDate: customer.earliest_due_date,
      language: lang,
      interestEnabled: customer.interest_enabled,
      customNote
    });
  }, [customer, lang, customNote]);

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-header">
          <div className="modal-title">
            💬 उधार वापसी स्मरण: <span style={{ color: "var(--primary)" }}>{customer.name}</span>
          </div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>📞 {customer.phone}</span>
            <select
              className="form-select"
              style={{ width: "auto", padding: "4px 8px", fontSize: "13px" }}
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              <option value="HI">शुद्ध हिन्दी (Hindi)</option>
              <option value="EN">Hinglish / English</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">अतिरिक्त नोट (Optional Note)</label>
            <input
              type="text"
              className="form-input"
              placeholder="उदा: भाई साहब, 10 तारीख को पैसे लौटाने का वादा था।"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label">संदेश पूर्वावलोकन (Preview):</label>
            <div className="whatsapp-preview-bubble">{messageText}</div>
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
            <button
              type="button"
              className="btn-sm-whatsapp"
              style={{ padding: "12px", fontSize: "15px" }}
              onClick={() => WhatsAppDispatcher.openWhatsApp(customer.phone, messageText)}
            >
              🚀 व्हाट्सएप पर स्मरण भेजें
            </button>
            <button
              type="button"
              className="btn-sm-view"
              style={{ padding: "12px" }}
              onClick={() => {
                navigator.clipboard.writeText(messageText).then(() => {
                  alert("संदेश कॉपी कर लिया गया!");
                });
              }}
            >
              📋 कॉपी करें
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: SETTINGS & PROFILE
// ==============================================================================
function SettingsModal({ profile, validPin, ownerPhoto, onPhotoChange, largeText, onLargeTextChange, autoLockMin, onAutoLockChange, onDataRestored, onClose, onSaveProfile, onPinChange, onClearData }) {
  const [ownerName, setOwnerName] = useState(profile.owner_name || "जयदेव सिंह");
  const [shopName, setShopName] = useState(profile.shop_name || "मेरी उधार-बाकी डायरी");
  const [upiId, setUpiId] = useState(profile.upi_id || "user@upi");
  const [photoPreview, setPhotoPreview] = useState(ownerPhoto || null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");

  async function handlePhotoFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = ""; // allow re-picking same file
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataURL = await Storage.resizeImage(file, 320, 0.82);
      await Storage.saveOwnerPhoto(dataURL);
      setPhotoPreview(dataURL);
      onPhotoChange(dataURL);
    } catch (err) {
      alert("⚠️ फ़ोटो लोड नहीं हो सकी। कृपया कोई और फ़ोटो चुनें।");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleRemovePhoto() {
    await Storage.clearOwnerPhoto();
    setPhotoPreview(null);
    onPhotoChange(null);
  }

  // ---- Backup / Restore ----
  const [restoreData, setRestoreData] = useState(null);
  const [restoreFileName, setRestoreFileName] = useState("");
  const [restorePin, setRestorePin] = useState("");
  const [restoreError, setRestoreError] = useState("");

  function downloadBlob(content, filename, type) {
    const blob = new Blob([content], { type: type || "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function handleDownloadBackup() {
    const data = await Storage.exportAllData();
    const dateStr = new Date().toISOString().split("T")[0];
    downloadBlob(JSON.stringify(data, null, 2), `udhaar-diary-backup-${dateStr}.json`, "application/json");
    alert(`✅ बैकअप तैयार है!\n${data.customers.length} खाते, ${data.transactions.length} लेन-देन इस फ़ाइल में सुरक्षित हैं।\nइस फ़ाइल को Drive/WhatsApp पर सुरक्षित रख दें।`);
  }

  async function handleDownloadCsv() {
    const data = await Storage.exportAllData();
    const dateStr = new Date().toISOString().split("T")[0];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const custRows = [
      ["नाम", "मोबाइल", "गांव/पता", "उधार सीमा", "बकाया (Principal)"].join(","),
      ...data.customers.map((c) =>
        [c.name, c.phone, c.village_address, c.credit_limit, c.current_balance].map(esc).join(",")
      )
    ].join("\n");
    const nameOf = (id) => (data.customers.find((c) => c.id === id) || {}).name || "";
    const txRows = [
      ["ग्राहक", "तारीख", "प्रकार", "रकम", "वादा तारीख", "माध्यम", "विवरण"].join(","),
      ...data.transactions
        .slice()
        .sort((a, b) => (a.transaction_date || "").localeCompare(b.transaction_date || ""))
        .map((t) =>
          [nameOf(t.customer_id), t.transaction_date, t.type, t.total_amount, t.due_date || "", t.payment_mode || "", t.item_details || ""]
            .map(esc)
            .join(",")
        )
    ].join("\n");
    downloadBlob("\ufeff" + custRows, `customers-${dateStr}.csv`, "text/csv;charset=utf-8");
    setTimeout(() => downloadBlob("\ufeff" + txRows, `transactions-${dateStr}.csv`, "text/csv;charset=utf-8"), 400);
  }

  async function handleRestoreFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || (parsed.app !== "MeriUdharBakiDiary" && !Array.isArray(parsed.customers))) {
        alert("⚠️ ये सही बैकअप फ़ाइल नहीं लग रही। कृपया इस app का बैकअप चुनें।");
        return;
      }
      setRestoreData(parsed);
      setRestoreFileName(file.name);
      setRestorePin("");
      setRestoreError("");
    } catch (err) {
      alert("⚠️ फ़ाइल पढ़ नहीं सकी। सही JSON बैकअप फ़ाइल चुनें।");
    }
  }

  async function handleConfirmRestore() {
    if (restorePin !== validPin) {
      setRestoreError("❌ गलत पिन! बैकअप वापस लाने के लिए सही सुरक्षा पिन डालें।");
      return;
    }
    const res = await Storage.importAllData(restoreData);
    if (!res.success) {
      alert("⚠️ बैकअप वापस नहीं आया। फ़ाइल सही है या नहीं, जांचें।");
      return;
    }
    setRestoreData(null);
    if (onDataRestored) await onDataRestored();
    alert("✅ बैकअप वापस आ गया!\nआपका पुराना हिसाब अब इस फ़ोन पर दिखाई देगा।");
    onClose();
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    const updated = {
      owner_name: ownerName.trim(),
      shop_name: shopName.trim(),
      upi_id: upiId.trim()
    };

    await Storage.saveProfile(updated);
    await fetch("/api/settings/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated)
    }).catch(() => {});

    onSaveProfile(updated);
    alert("✅ प्रोफाइल जानकारी सफलतापूर्वक सुरक्षित कर दी गई!");
    onClose();
  }

  async function handlePinSubmit(e) {
    e.preventDefault();
    if (oldPin !== validPin) {
      alert("⚠️ पुराना पिन गलत है!");
      return;
    }
    if (newPin.length !== 4 || isNaN(newPin)) {
      alert("⚠️ नया पिन ठीक 4 अंकों का होना चाहिए!");
      return;
    }

    await fetch("/api/auth/change-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: "9876543210", old_pin: oldPin, new_pin: newPin })
    }).catch(() => {});

    onPinChange(newPin);
    setOldPin("");
    setNewPin("");
    alert(`✅ सुरक्षा पिन बदलकर ${newPin} कर दिया गया है!`);
  }

  async function handleClearAll() {
    const confirmed = confirm("⚠️ क्या आप सच में सभी सैंपल/डमी खाते हटाना चाहते हैं?\n\nइसके बाद आपकी डायरी एकदम खाली और नए हिसाब के लिए तैयार हो जाएगी।");
    if (!confirmed) return;

    await fetch("/api/settings/clear-data", {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    }).catch(() => {});

    await Storage.clearAllData();
    onClose();
    await onClearData();
    alert("✅ सभी खाते साफ़ कर दिए गए हैं!\nआपकी उधार-बाकी डायरी अब पूरी तरह खाली और नए हिसाब के लिए तैयार है।");
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet" style={{ maxWidth: "550px" }}>
        <div className="modal-header">
          <div className="modal-title">⚙️ व्यक्तिगत प्रोफाइल व सेटिंग्स</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <form onSubmit={handleProfileSubmit}>
            {/* Owner profile photo */}
            <div className="owner-photo-section">
              <div className="owner-photo-frame">
                {photoPreview ? (
                  <img src={photoPreview} alt="आपकी फ़ोटो" />
                ) : (
                  <span>{ownerName ? ownerName.substring(0, 1).toUpperCase() : "👤"}</span>
                )}
              </div>
              <div className="owner-photo-actions">
                <label className="btn-photo-pick" style={{ margin: 0 }}>
                  📷 {photoPreview ? "फ़ोटो बदलें" : "फ़ोटो चुनें"}
                  <input type="file" accept="image/*" onChange={handlePhotoFile} className="file-input-hidden" disabled={photoBusy} />
                </label>
                {photoPreview && (
                  <button type="button" className="btn-photo-remove" onClick={handleRemovePhoto} disabled={photoBusy}>
                    🗑️ हटाएं
                  </button>
                )}
                <small>हेडर में आपकी फ़ोटो दिखेगी</small>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">आपका नाम (Owner Name)</label>
              <input
                type="text"
                className="form-input"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">डायरी का शीर्षक (Diary Title)</label>
              <input
                type="text"
                className="form-input"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">आपका UPI ID (PhonePe / GPay / Paytm)</label>
              <input
                type="text"
                className="form-input"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
              <small style={{ color: "var(--text-muted)", fontSize: "11px" }}>
                यह UPI ID व्हाट्सएप तगादा संदेश में सीधे भुगतान हेतु जुड़ेगा।
              </small>
            </div>

            <button type="submit" className="btn-primary-action btn-submit-save" style={{ marginBottom: "20px" }}>
              💾 प्रोफाइल जानकारी सुरक्षित करें
            </button>
          </form>

          <hr style={{ border: 0, borderTop: "1px solid var(--border-color)", margin: "16px 0" }} />

          {/* Change MPIN */}
          <div style={{ background: "#faf8f7", border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: "14px", marginBottom: "20px" }}>
            <div style={{ fontWeight: 700, marginBottom: "8px", fontSize: "14px" }}>
              🔒 सुरक्षा पिन बदलें (Change 4-Digit MPIN)
            </div>
            <form onSubmit={handlePinSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                <div>
                  <label className="form-label" style={{ fontSize: "12px" }}>पुराना पिन</label>
                  <input
                    type="password"
                    maxLength="4"
                    className="form-input"
                    value={oldPin}
                    onChange={(e) => setOldPin(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: "12px" }}>नया 4-अंकीय पिन</label>
                  <input
                    type="password"
                    maxLength="4"
                    className="form-input"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn-sm-view" style={{ width: "100%", padding: "8px", fontWeight: 700 }}>
                🔐 नया पिन सेट करें
              </button>
            </form>
          </div>

          {/* Backup & Restore */}
          <div style={{ background: "#f0fdf4", border: "1.5px dashed #86efac", borderRadius: "var(--radius-md)", padding: "14px", marginBottom: "20px" }}>
            <div style={{ fontWeight: 700, marginBottom: "4px", fontSize: "14px" }}>
              💾 बैकअप लें / वापस लाएं (Backup & Restore)
            </div>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "12px" }}>
              बैकअप फ़ाइल में आपके सभी खाते, लेन-देन, ब्याज और फ़ोटो सुरक्षित रहेंगे। फ़ोन बदले या
              ख़राब हो जाए तब भी पुराना हिसाब वापस आ जाएगा।
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "10px" }}>
              <button type="button" className="btn-sm-view" style={{ padding: "10px 14px", background: "#dcfce7", color: "#166534", borderColor: "#86efac", fontWeight: 700 }} onClick={handleDownloadBackup}>
                📥 बैकअप डाउनलोड करें
              </button>
              <button type="button" className="btn-sm-view" style={{ padding: "10px 14px", background: "#ffffff", color: "#166534", borderColor: "#86efac", fontWeight: 700 }} onClick={handleDownloadCsv}>
                📊 Excel (CSV) डाउनलोड
              </button>
              <label className="btn-sm-view" style={{ padding: "10px 14px", background: "#ffffff", color: "#166534", borderColor: "#86efac", fontWeight: 700, cursor: "pointer", margin: 0 }}>
                📤 बैकअप वापस लाएं
                <input type="file" accept="application/json,.json" onChange={handleRestoreFile} className="file-input-hidden" />
              </label>
            </div>

            {restoreData && (
              <div style={{ background: "#ffffff", border: "1.5px solid #fca5a5", borderRadius: "8px", padding: "12px" }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#991b1b", marginBottom: "4px" }}>
                  ⚠️ बैकअप वापस लाने से अभी का सारा हिसाब बदल जाएगा!
                </div>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "10px" }}>
                  फ़ाइल: <strong>{restoreFileName}</strong> — {(restoreData.customers || []).length} खाते, {(restoreData.transactions || []).length} लेन-देन
                </p>
                <div className="form-group" style={{ marginBottom: "10px" }}>
                  <label className="form-label">🔒 सुरक्षा पिन डालें</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    className="form-input"
                    style={{ textAlign: "center", letterSpacing: "10px", fontSize: "18px", fontWeight: 700 }}
                    placeholder="••••"
                    value={restorePin}
                    onChange={(e) => {
                      setRestorePin(e.target.value.replace(/\D/g, ""));
                      setRestoreError("");
                    }}
                  />
                  {restoreError && (
                    <div style={{ color: "#e11d48", fontSize: "12.5px", marginTop: "6px", fontWeight: 600 }}>{restoreError}</div>
                  )}
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button type="button" className="btn-sm-view" style={{ flex: 1, padding: "10px", background: "#f6f2f1" }} onClick={() => setRestoreData(null)}>
                    रद्द करें
                  </button>
                  <button
                    type="button"
                    className="btn-delete-cust"
                    style={{ flex: 1, padding: "10px", fontWeight: 700, opacity: restorePin.length === 4 ? 1 : 0.55 }}
                    onClick={handleConfirmRestore}
                  >
                    हाँ, बैकअप लाएं
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Display & auto-lock preferences */}
          <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "var(--radius-md)", padding: "14px", marginBottom: "20px" }}>
            <div style={{ fontWeight: 700, marginBottom: "10px", fontSize: "14px" }}>
              🔤 दिखावट व सुरक्षा
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, cursor: "pointer", marginBottom: "12px" }}>
              <input
                type="checkbox"
                style={{ width: "18px", height: "18px" }}
                checked={!!largeText}
                onChange={(e) => onLargeTextChange && onLargeTextChange(e.target.checked)}
              />
              <span>🔠 बड़े अक्षर (Large Text) — बुज़ुर्गों के लिए</span>
            </label>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">⏱️ ऑटो-लॉक (कुछ देर इस्तेमाल न हो तो)</label>
              <select
                className="form-select"
                value={String(autoLockMin || 0)}
                onChange={(e) => onAutoLockChange && onAutoLockChange(parseInt(e.target.value, 10) || 0)}
              >
                <option value="0">कभी नहीं (Never)</option>
                <option value="1">1 मिनट बाद</option>
                <option value="2">2 मिनट बाद</option>
                <option value="5">5 मिनट बाद</option>
              </select>
            </div>
          </div>

          <hr style={{ border: 0, borderTop: "1px solid var(--border-color)", margin: "16px 0" }} />

          {/* Danger zone */}
          <div style={{ background: "#fff1f2", border: "1.5px dashed #fecdd3", borderRadius: "var(--radius-md)", padding: "16px", textAlign: "center" }}>
            <div style={{ fontWeight: 800, color: "#e11d48", marginBottom: "4px", fontSize: "14px" }}>
              ⚠️ डेटा साफ़ करें (Danger Zone)
            </div>
            <p style={{ fontSize: "12px", color: "#9f1239", marginBottom: "12px" }}>
              यदि आप सभी खाते हटाकर अपनी डायरी को एकदम खाली और नई शुरू करना चाहते हैं, तो नीचे दिए बटन पर क्लिक करें।
            </p>
            <button
              type="button"
              style={{ background: "#e11d48", color: "white", border: "none", borderRadius: "8px", padding: "10px 18px", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}
              onClick={handleClearAll}
            >
              🗑️ सभी खाते साफ़ करें (Fresh Start)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: DELETE CONFIRMATION
// ==============================================================================
// ==============================================================================
// MODAL: EDIT INTEREST SETTINGS (manual rate per customer)
// ==============================================================================
function InterestEditModal({ customer, onClose, onSaved }) {
  const existing = customer.interest_settings || {};
  const [enabled, setEnabled] = useState(!!existing.is_enabled);
  const [rate, setRate] = useState(String(existing.monthly_rate_pct ?? "2.0"));
  const [compoundMode, setCompoundMode] = useState(existing.compounding_mode || "NONE");

  async function handleSubmit(e) {
    e.preventDefault();
    const rateVal = parseFloat(rate);
    if (enabled && (!rateVal || rateVal <= 0)) {
      alert("⚠️ ब्याज चालू करने के लिए सही दर भरें (0 से ज़्यादा)!");
      return;
    }

    await Storage.updateInterestSettings(customer.id, {
      is_enabled: enabled,
      monthly_rate_pct: enabled ? rateVal : 0,
      compounding_mode: enabled ? compoundMode : "NONE"
    });

    await fetch("/api/interest/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_id: customer.id,
        is_enabled: enabled,
        monthly_rate_pct: rateVal || 0,
        compounding_mode: compoundMode
      })
    }).catch(() => {});

    alert("✅ ब्याज दर सुरक्षित कर दी गई!");
    onSaved();
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet" style={{ maxWidth: "450px" }}>
        <div className="modal-header">
          <div className="modal-title">🌾 ब्याज दर सेट करें</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "14px" }}>
              खाता: <strong style={{ color: "var(--primary)" }}>{customer.name}</strong>
            </div>

            <div style={{ background: "#fff7ed", border: "1.5px dashed #fdba74", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  style={{ width: "18px", height: "18px" }}
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                />
                <span>इस खाते पर ब्याज लागू करें</span>
              </label>

              {enabled && (
                <div style={{ marginTop: "10px" }}>
                  <div className="form-group" style={{ marginBottom: "8px" }}>
                    <label className="form-label">मासिक दर (₹ सैकड़ा प्रति माह)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      className="form-input"
                      value={rate}
                      onChange={(e) => setRate(e.target.value)}
                      placeholder="जैसे: 2.0 = ₹2 सैकड़ा (2% प्रतिमाह)"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">खाता पलटी / चक्रवृद्धि चक्र</label>
                    <select
                      className="form-select"
                      value={compoundMode}
                      onChange={(e) => setCompoundMode(e.target.value)}
                    >
                      <option value="NONE">साधारण ब्याज (Simple Interest)</option>
                      <option value="6_MONTHS">छमाही खाता पलटी (6 Months Compound)</option>
                      <option value="12_MONTHS">सालाना खाता पलटी (Annual Compound)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button type="button" className="btn-sm-view" style={{ flex: 1, padding: "12px", background: "#f6f2f1" }} onClick={onClose}>
                रद्द करें
              </button>
              <button type="submit" className="btn-primary-action" style={{ flex: 1, padding: "12px" }}>
                💾 सुरक्षित करें
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: EDIT CUSTOMER (जानकारी बदलें)
// ==============================================================================
function EditCustomerModal({ customer, onClose, onSaved }) {
  const existing = customer.interest_settings || {};
  const [name, setName] = useState(customer.name || "");
  const [phone, setPhone] = useState(customer.phone || "");
  const [village, setVillage] = useState(customer.village_address || "");
  const [limit, setLimit] = useState(String(customer.credit_limit || 50000));
  const [photo, setPhoto] = useState(customer.photo || null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [interestEnabled, setInterestEnabled] = useState(!!(existing.is_enabled ?? customer.interest_enabled));
  const [rate, setRate] = useState(String(existing.monthly_rate_pct ?? customer.monthly_rate_pct ?? "2.0"));
  const [compoundMode, setCompoundMode] = useState(existing.compounding_mode || customer.compounding_mode || "NONE");

  async function handlePhotoFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataURL = await Storage.resizeImage(file, 320, 0.82);
      setPhoto(dataURL);
    } catch (err) {
      alert("⚠️ फ़ोटो लोड नहीं हो सकी। कृपया कोई और फ़ोटो चुनें।");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      alert("कृपया नाम और मोबाइल नंबर भरें!");
      return;
    }
    if (interestEnabled && (!(parseFloat(rate) > 0))) {
      alert("⚠️ ब्याज चालू करने के लिए सही दर भरें (0 से ज़्यादा)!");
      return;
    }

    const digits = phone.replace(/\D/g, "").slice(-10);
    if (digits.length === 10) {
      const all = await Storage.getAll("customers");
      const dup = all.find(
        (c) => c.id !== customer.id && (c.phone || "").replace(/\D/g, "").slice(-10) === digits
      );
      if (dup && !confirm(`⚠️ ये मोबाइल नंबर पहले से "${dup.name}" के खाते पर है।\n\nफिर भी इस ग्राहक का नंबर यही रखें?`)) {
        return;
      }
    }

    await Storage.updateCustomer(customer.id, {
      name: name.trim(),
      phone: phone.trim(),
      village: village.trim(),
      credit_limit: limit,
      photo: photo || ""
    });
    await Storage.updateInterestSettings(customer.id, {
      is_enabled: interestEnabled,
      monthly_rate_pct: interestEnabled ? rate : 0,
      compounding_mode: interestEnabled ? compoundMode : "NONE"
    });

    alert("✅ ग्राहक जानकारी सुधार दी गई!");
    onSaved();
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div className="modal-header">
          <div className="modal-title">✏️ ग्राहक जानकारी बदलें</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="cust-photo-row">
              <div className="cust-photo-frame">
                {photo ? <img src={photo} alt="ग्राहक फ़ोटो" /> : <span>{name ? name.substring(0, 1) : "👤"}</span>}
              </div>
              <label className="btn-photo-pick" style={{ margin: 0 }}>
                📷 {photo ? "फ़ोटो बदलें" : "फ़ोटो जोड़ें"}
                <input type="file" accept="image/*" onChange={handlePhotoFile} className="file-input-hidden" disabled={photoBusy} />
              </label>
              {photo && (
                <button type="button" className="btn-photo-remove" onClick={() => setPhoto(null)} disabled={photoBusy}>
                  ✕ हटाएं
                </button>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">उधार लेने वाले का नाम *</label>
              <input type="text" className="form-input" placeholder="उदा: रामेश्वर शर्मा" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>

            <div className="form-group">
              <label className="form-label">मोबाइल नंबर (WhatsApp Phone) *</label>
              <input type="tel" className="form-input" placeholder="उदा: 9829123456" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>

            <div className="form-group">
              <label className="form-label">गांव / पता / संबंध</label>
              <input type="text" className="form-input" placeholder="उदा: रामपुरा, बस्सी या दोस्त / रिश्तेदार" value={village} onChange={(e) => setVillage(e.target.value)} />
            </div>

            <div className="form-group">
              <label className="form-label">उधार सीमा (Max Loan Limit ₹)</label>
              <input type="number" className="form-input" value={limit} onChange={(e) => setLimit(e.target.value)} />
            </div>

            <div style={{ background: "#fff7ed", border: "1.5px dashed #fdba74", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, cursor: "pointer" }}>
                <input type="checkbox" style={{ width: "18px", height: "18px" }} checked={interestEnabled} onChange={(e) => setInterestEnabled(e.target.checked)} />
                <span>🌾 इस खाते पर ब्याज लागू करें</span>
              </label>
              {interestEnabled && (
                <div style={{ marginTop: "10px" }}>
                  <div className="form-group" style={{ marginBottom: "8px" }}>
                    <label className="form-label">मासिक दर (₹ सैकड़ा प्रति माह)</label>
                    <input type="number" step="0.25" min="0" className="form-input" value={rate} onChange={(e) => setRate(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">खाता पलटी / चक्रवृद्धि चक्र</label>
                    <select className="form-select" value={compoundMode} onChange={(e) => setCompoundMode(e.target.value)}>
                      <option value="NONE">साधारण ब्याज (Simple Interest)</option>
                      <option value="6_MONTHS">छमाही खाता पलटी (6 Months Compound)</option>
                      <option value="12_MONTHS">सालाना खाता पलटी (Annual Compound)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button type="button" className="btn-sm-view" style={{ flex: 1, padding: "12px", background: "#f6f2f1" }} onClick={onClose}>
                रद्द करें
              </button>
              <button type="submit" className="btn-primary-action btn-submit-save" style={{ flex: 2, padding: "12px", width: "auto" }}>
                💾 बदलाव सुरक्षित करें
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: MONTHLY INTEREST (इस महीने का ब्याज एक tap me जोड़ें)
// ==============================================================================
function MonthlyInterestModal({ customers, onClose, onApplied }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [applying, setApplying] = useState(false);

  const today = new Date();
  const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const monthNames = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
  const monthLabel = `${monthNames[today.getMonth()]} ${today.getFullYear()}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const interestCusts = (customers || []).filter((c) => c.interest_enabled && c.monthly_rate_pct > 0 && c.current_balance > 0);
      const loaded = [];
      for (const c of interestCusts) {
        const details = await Storage.getCustomerFullDetails(c.id);
        if (!details) continue;
        const already = details.transactions.some(
          (t) =>
            t.type === "INTEREST_APPLIED" &&
            (t.auto_month === monthKey || ((t.transaction_date || "").startsWith(monthKey) && (t.item_details || "").includes("मासिक ब्याज")))
        );
        loaded.push({
          id: c.id,
          name: c.name,
          rate: c.monthly_rate_pct,
          balance: c.current_balance,
          amount: already ? 0 : parseFloat((details.live_accrued_interest || 0).toFixed(2)),
          already
        });
      }
      if (!cancelled) {
        setRows(loaded);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalAmount = rows.reduce((sum, r) => sum + (r.amount || 0), 0);
  const applicableCount = rows.filter((r) => !r.already && r.amount > 0).length;

  // PIN is verified by caller via window prompt-free check below (validPin read from localStorage mirror)
  function getValidPin() {
    try { return localStorage.getItem("mubd_pin") || "1234"; } catch (e) { return "1234"; }
  }

  async function handleApply() {
    if (pinInput !== getValidPin()) {
      setPinError("❌ गलत पिन! सही सुरक्षा पिन डालें।");
      return;
    }
    setApplying(true);
    try {
      const result = await Storage.applyMonthlyInterest();
      alert(
        `✅ ${monthLabel} का ब्याज जोड़ दिया गया!\n\n` +
        `जोड़े गए खाते: ${result.applied.length}\nकुल ब्याज: ${RuralInterestEngine.formatINR(result.totalInterest)}` +
        (result.alreadyApplied.length ? `\nपहले से जोड़े गए: ${result.alreadyApplied.length}` : "")
      );
      onApplied();
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet" style={{ maxWidth: "560px" }}>
        <div className="modal-header">
          <div className="modal-title">🌾 {monthLabel} का ब्याज जोड़ें</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: "12.5px", color: "var(--text-muted)", marginBottom: "12px" }}>
            हर ब्याज वाले खाते पर आज तक जमा (unposted) ब्याज एक साथ जुड़ जाएगा। इस महीने यह सिर्फ़ एक बार ही जुड़ेगा — दोबारा दबाने से दोहराव नहीं होगा।
          </p>

          {loading ? (
            <div style={{ textAlign: "center", padding: "20px", color: "var(--text-muted)" }}>हिसाब बन रहा है…</div>
          ) : rows.length === 0 ? (
            <div style={{ textAlign: "center", padding: "20px", color: "var(--text-muted)" }}>
              कोई ब्याज वाला खाता बकाया नहीं है।
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "14px", maxHeight: "320px", overflowY: "auto" }}>
              {rows.map((r) => (
                <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: "8px", padding: "10px 12px" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: "14px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</div>
                    <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>₹{r.rate} सैकड़ा/माह • मूलधन {RuralInterestEngine.formatINR(r.balance)}</div>
                  </div>
                  {r.already ? (
                    <span className="badge badge-success">✅ इस महीने जोड़ दिया</span>
                  ) : (
                    <strong style={{ color: "#9a3412", whiteSpace: "nowrap" }}>+{RuralInterestEngine.formatINR(r.amount)}</strong>
                  )}
                </div>
              ))}
            </div>
          )}

          {rows.length > 0 && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: "15px", marginBottom: "12px" }}>
                <span>कुल जोड़ा जाएगा ({applicableCount} खाते)</span>
                <span style={{ color: "#9a3412" }}>{RuralInterestEngine.formatINR(totalAmount)}</span>
              </div>

              <div className="form-group" style={{ marginBottom: "14px" }}>
                <label className="form-label">🔒 सुरक्षा पिन डालें (जोड़ने के लिए)</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  className="form-input"
                  style={{ textAlign: "center", letterSpacing: "10px", fontSize: "18px", fontWeight: 700 }}
                  placeholder="••••"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, ""));
                    setPinError("");
                  }}
                />
                {pinError && <div style={{ color: "#e11d48", fontSize: "12.5px", marginTop: "6px", fontWeight: 600 }}>{pinError}</div>}
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <button type="button" className="btn-sm-view" style={{ flex: 1, padding: "12px", background: "#f6f2f1" }} onClick={onClose}>
                  रद्द करें
                </button>
                <button
                  type="button"
                  className="btn-primary-action btn-submit-save"
                  style={{ flex: 2, padding: "12px", width: "auto", opacity: pinInput.length === 4 && totalAmount > 0 && !applying ? 1 : 0.55 }}
                  disabled={applying || totalAmount <= 0}
                  onClick={handleApply}
                >
                  {applying ? "जोड़ा जा रहा है…" : `🌾 ब्याज जोड़ें (${RuralInterestEngine.formatINR(totalAmount)})`}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: MONTHLY REGISTER (मंथली रजिस्टर — print ready)
// ==============================================================================
function MonthlyRegisterModal({ profile, onClose }) {
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({ gave: 0, got: 0, interest: 0, waived: 0 });
  const [loading, setLoading] = useState(true);

  const monthNames = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
  const [year, mon] = month.split("-").map(Number);
  const monthLabel = `${monthNames[(mon || 1) - 1]} ${year || ""}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const customers = await Storage.getAll("customers");
      const allTxs = await Storage.getAll("transactions");
      const lastDay = new Date(year, mon, 0).getDate();
      const endStr = `${month}-${String(lastDay).padStart(2, "0")}`;
      const signed = (t) => {
        const amt = parseFloat(t.total_amount) || 0;
        if (t.type === "CREDIT_GIVEN" || t.type === "INTEREST_APPLIED") return amt;
        if (t.type === "PAYMENT_RECEIVED" || t.type === "DISCOUNT_WAIVED") return -amt;
        return 0;
      };
      const typeLabel = (t) =>
        t === "CREDIT_GIVEN" ? "उधार दिया" : t === "PAYMENT_RECEIVED" ? "वापस मिला" : t === "INTEREST_APPLIED" ? "ब्याज जोड़ा" : t === "DISCOUNT_WAIVED" ? "ब्याज छूट" : t;

      const built = [];
      const tot = { gave: 0, got: 0, interest: 0, waived: 0 };
      customers.forEach((c) => {
        const custTxs = allTxs
          .filter((t) => t.customer_id === c.id)
          .sort((a, b) => (a.transaction_date || "").localeCompare(b.transaction_date || ""));
        const monthTxs = custTxs.filter((t) => (t.transaction_date || "").startsWith(month));
        const monthEndBalance = parseFloat(custTxs.filter((t) => (t.transaction_date || "") <= endStr).reduce((s, t) => s + signed(t), 0).toFixed(2));
        if (monthTxs.length === 0 && monthEndBalance === 0) return;
        const row = {
          customer: c,
          monthTxs: monthTxs.map((t) => ({ ...t, typeLabel: typeLabel(t.type) })),
          gave: 0, got: 0, interest: 0, waived: 0, monthEndBalance
        };
        monthTxs.forEach((t) => {
          const amt = parseFloat(t.total_amount) || 0;
          if (t.type === "CREDIT_GIVEN") { row.gave += amt; tot.gave += amt; }
          else if (t.type === "PAYMENT_RECEIVED") { row.got += amt; tot.got += amt; }
          else if (t.type === "INTEREST_APPLIED") { row.interest += amt; tot.interest += amt; }
          else if (t.type === "DISCOUNT_WAIVED") { row.waived += amt; tot.waived += amt; }
        });
        built.push(row);
      });

      if (!cancelled) {
        setRows(built);
        setTotals(tot);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [month]);

  function escHtml(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function handlePrint() {
    const inr = (n) => RuralInterestEngine.formatINR(n);
    const summaryRows = rows
      .map(
        (r) =>
          `<tr><td>${escHtml(r.customer.name)}</td><td class="r">${inr(r.gave)}</td><td class="r">${inr(r.got)}</td><td class="r">${inr(r.interest)}</td><td class="r">${inr(r.waived)}</td><td class="r b">${inr(r.monthEndBalance)}</td></tr>`
      )
      .join("");
    const detailBlocks = rows
      .map((r) => {
        const trs = r.monthTxs.length
          ? r.monthTxs.map((t) => `<tr><td>${escHtml(t.transaction_date)}</td><td>${escHtml(t.typeLabel)}</td><td class="r">${inr(t.total_amount)}</td><td>${escHtml(t.payment_mode || "")}</td><td>${escHtml(t.item_details || "")}</td></tr>`).join("")
          : `<tr><td colspan="5">इस महीने कोई लेन-देन नहीं</td></tr>`;
        return `<h3>${escHtml(r.customer.name)} <span class="sub">${escHtml(r.customer.phone || "")}</span></h3><table><thead><tr><th>तारीख</th><th>प्रकार</th><th class="r">रकम</th><th>माध्यम</th><th>विवरण</th></tr></thead><tbody>${trs}</tbody></table>`;
      })
      .join("");

    const html =
      `<!DOCTYPE html><html lang="hi"><head><meta charset="utf-8"><title>मंथली रजिस्टर — ${escHtml(monthLabel)}</title>` +
      `<style>body{font-family:'Noto Sans Devanagari',sans-serif;margin:24px;color:#1c0a0a}` +
      `h1{font-size:22px;margin:0 0 2px}h2{font-size:17px;margin:14px 0 6px;color:#7f1d1d}h3{font-size:15px;margin:18px 0 4px}.sub{font-size:12px;color:#666;font-weight:normal}` +
      `.meta{color:#666;font-size:12px}table{border-collapse:collapse;width:100%;margin-bottom:8px;font-size:13px}` +
      `th,td{border:1px solid #999;padding:6px 8px;text-align:left}th{background:#7f1d1d;color:#fff}.r{text-align:right}.b{font-weight:700}` +
      `.sign{margin-top:36px;display:flex;justify-content:space-between;font-size:13px}.tot{font-weight:800}@media print{body{margin:10mm}}</style></head><body>` +
      `<h1>${escHtml(profile.shop_name || "मेरी उधार-बाकी डायरी")}</h1>` +
      `<div class="meta">${escHtml(profile.owner_name || "")} • मंथली रजिस्टर — ${escHtml(monthLabel)} • छपाई तारीख: ${new Date().toLocaleDateString("hi-IN")}</div>` +
      `<h2>सारांश (Summary)</h2><table><thead><tr><th>ग्राहक</th><th class="r">उधार दिया</th><th class="r">वापस मिला</th><th class="r">ब्याज जोड़ा</th><th class="r">ब्याज छूट</th><th class="r">महीने अंत बकाया</th></tr></thead><tbody>${summaryRows}` +
      `<tr class="tot"><td>कुल योग</td><td class="r">${inr(totals.gave)}</td><td class="r">${inr(totals.got)}</td><td class="r">${inr(totals.interest)}</td><td class="r">${inr(totals.waived)}</td><td class="r">${inr(rows.reduce((s, r) => s + r.monthEndBalance, 0))}</td></tr></tbody></table>` +
      `<h2>ग्राहक-वार विवरण</h2>${detailBlocks || "<p>इस महीने कोई खाता नहीं है।</p>"}` +
      `<div class="sign"><span>ग्राहक हस्ताक्षर: ______________</span><span>${escHtml(profile.owner_name || "")} हस्ताक्षर: ______________</span></div>` +
      `</body></html>`;

    const win = window.open("", "_blank", "width=900,height=720");
    if (!win) {
      downloadBlobFallback(html);
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { try { win.print(); } catch (e) { /* ignore */ } }, 350);
  }

  function downloadBlobFallback(html) {
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `monthly-register-${month}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    alert("⚠️ ब्राउज़र ने नई विंडो रोकी है, इसलिए HTML फ़ाइल डाउनलोड हो गई है। उसे खोलकर Print दबाएं।");
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet" style={{ maxWidth: "720px" }}>
        <div className="modal-header">
          <div className="modal-title">📒 मंथली रजिस्टर — {monthLabel}</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "flex-end", marginBottom: "14px" }}>
            <div className="form-group" style={{ marginBottom: 0, flex: "1 1 180px" }}>
              <label className="form-label">महीना चुनें</label>
              <input type="month" className="form-input" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            </div>
            <button type="button" className="btn-primary-action btn-submit-save" style={{ width: "auto", padding: "11px 18px" }} onClick={handlePrint}>
              🖨️ रजिस्टर छापें (Print)
            </button>
          </div>

          {loading ? (
            <div style={{ textAlign: "center", padding: "20px", color: "var(--text-muted)" }}>रजिस्टर बन रहा है…</div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: "8px", marginBottom: "14px" }}>
                <div className="register-stat"><span>उधार दिया</span><strong>{RuralInterestEngine.formatINR(totals.gave)}</strong></div>
                <div className="register-stat"><span>वापस मिला</span><strong>{RuralInterestEngine.formatINR(totals.got)}</strong></div>
                <div className="register-stat"><span>ब्याज जोड़ा</span><strong>{RuralInterestEngine.formatINR(totals.interest)}</strong></div>
                <div className="register-stat"><span>ब्याज छूट</span><strong>{RuralInterestEngine.formatINR(totals.waived)}</strong></div>
              </div>

              {rows.length === 0 ? (
                <div style={{ textAlign: "center", padding: "20px", color: "var(--text-muted)" }}>इस महीने कोई खाता/लेन-देन नहीं है।</div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table className="register-table">
                    <thead>
                      <tr><th>ग्राहक</th><th>उधार दिया</th><th>वापस मिला</th><th>ब्याज</th><th>महीने अंत बकाया</th></tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.customer.id}>
                          <td><strong>{r.customer.name}</strong><br /><small>{r.customer.phone}</small></td>
                          <td>{RuralInterestEngine.formatINR(r.gave)}</td>
                          <td>{RuralInterestEngine.formatINR(r.got)}</td>
                          <td>{RuralInterestEngine.formatINR(r.interest)}</td>
                          <td><strong>{RuralInterestEngine.formatINR(r.monthEndBalance)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: HISAB CARD (UPI QR + photo card image)
// ==============================================================================
function HisabCardModal({ customer, profile, onClose }) {
  const canvasRef = useRef(null);
  const qrBoxRef = useRef(null);

  const principal = customer.current_balance || 0;
  const accrued = customer.live_accrued_interest || 0;
  const settings = customer.interest_settings || {};
  const upiId = profile.upi_id || "";
  const hasRealUpi = !!upiId && upiId !== "user@upi" && upiId.includes("@");
  const todayLabel = new Date().toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });

  // Editable interest on the card: waiver hides/reduces interest on THIS card only.
  // DB byaj chhoot save hoti hai sirf jab owner "Byaj chhoot lagu karein" dabaye.
  const [waiverInput, setWaiverInput] = useState("0");
  const [waiverSaved, setWaiverSaved] = useState(false);
  const waiver = Math.min(accrued, Math.max(0, parseFloat(waiverInput) || 0));
  const cardInterest = Math.max(0, accrued - waiver);
  const cardTotal = Math.max(0, principal + cardInterest);
  const waiverPct = accrued > 0 ? Math.round((waiver / accrued) * 100) : 0;

  const upiString = hasRealUpi
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(profile.shop_name || "")}&am=${cardTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent("Hisab: " + customer.name)}`
    : upiId;

  // 1) Render QR into hidden box (offline qrcodejs library)
  useEffect(() => {
    try {
      if (qrBoxRef.current && window.QRCode) {
        qrBoxRef.current.innerHTML = "";
        new QRCode(qrBoxRef.current, {
          text: upiString || "UPI",
          width: 220,
          height: 220,
          colorDark: "#450a0a",
          colorLight: "#ffffff",
          correctLevel: QRCode.CorrectLevel.M
        });
      }
    } catch (e) { /* QR library unavailable — card will show UPI text */ }
  }, [upiString]);

  // Draw the card on canvas (re-draws when edited interest changes)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const W = canvas.width;
      const H = canvas.height;
      const font = (w, s) => `${w} ${s}px 'Noto Sans Devanagari', 'Segoe UI', sans-serif`;
      const center = (y) => { ctx.textAlign = "center"; ctx.fillText("", 0, 0); };

      const rr = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      };

      // Background (deep maroon + gold, app theme)
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#5b1010");
      grad.addColorStop(0.55, "#450a0a");
      grad.addColorStop(1, "#2a0808");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 10;
      ctx.strokeRect(20, 20, W - 40, H - 40);
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 2;
      ctx.strokeRect(40, 40, W - 80, H - 80);

      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = font(900, 46);
      ctx.fillText(profile.shop_name || "मेरी उधार-बाकी डायरी", W / 2, 105);
      ctx.fillStyle = "#fde68a";
      ctx.font = font(600, 27);
      ctx.fillText(profile.owner_name || "", W / 2, 145);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(W / 2 - 160, 168, 320, 4);
      ctx.fillStyle = "#fca5a5";
      ctx.font = font(700, 24);
      ctx.fillText("॥ उधार खाता ॥", W / 2, 205);

      // Photo (circle) or initial
      const cx = W / 2, cy = 335, rad = 108;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (customer.photo) {
        try {
          const img = await new Promise((res, rej) => {
            const im = new Image();
            im.onload = () => res(im);
            im.onerror = rej;
            im.src = customer.photo;
          });
          if (cancelled) return;
          const scale = Math.max((rad * 2) / img.width, (rad * 2) / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
        } catch (e) {
          ctx.fillStyle = "#f59e0b";
          ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
          ctx.fillStyle = "#450a0a";
          ctx.font = font(900, 96);
          ctx.textAlign = "center";
          ctx.fillText((customer.name || "?").substring(0, 1), cx, cy + 36);
        }
      } else {
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        ctx.fillStyle = "#450a0a";
        ctx.font = font(900, 96);
        ctx.textAlign = "center";
        ctx.fillText((customer.name || "?").substring(0, 1), cx, cy + 36);
      }
      ctx.restore();
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();

      // Name / phone / village — shrink name font if needed
      ctx.fillStyle = "#ffffff";
      let nameSize = 54;
      ctx.font = font(900, nameSize);
      while (ctx.measureText(customer.name || "").width > W - 160 && nameSize > 28) {
        nameSize -= 4;
        ctx.font = font(900, nameSize);
      }
      ctx.fillText(customer.name || "", W / 2, 520);
      ctx.font = font(600, 29);
      ctx.fillStyle = "#fde68a";
      ctx.fillText(`📞 ${customer.phone || ""}`, W / 2, 565);
      ctx.fillStyle = "#d6c7c7";
      ctx.font = font(500, 26);
      ctx.fillText(`📍 ${customer.village_address || "पता दर्ज नहीं"}`, W / 2, 602);

      // Amount box (cream)
      rr(110, 640, W - 220, 258, 22);
      ctx.fillStyle = "#fff7ed";
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 3;
      ctx.stroke();

      const rowY = [702, 752];
      ctx.font = font(600, 30);
      ctx.fillStyle = "#57534e";
      ctx.textAlign = "left";
      ctx.fillText("दिया गया मूलधन (Principal)", 150, rowY[0]);
      ctx.fillText(settings.is_enabled ? `ब्याज (₹${settings.monthly_rate_pct} सैकड़ा/माह)` : "ब्याज", 150, rowY[1]);
      ctx.textAlign = "right";
      ctx.fillStyle = "#1c0a0a";
      ctx.font = font(800, 32);
      ctx.fillText(RuralInterestEngine.formatINR(principal), W - 150, rowY[0]);
      ctx.fillText(RuralInterestEngine.formatINR(cardInterest), W - 150, rowY[1]);

      // Driven-out waiver note (only shows when owner reduced interest)
      if (waiver > 0) {
        ctx.font = font(700, 26);
        ctx.fillStyle = "#b45309";
        ctx.textAlign = "right";
        ctx.fillText(`✓ ब्याज में छूट: −${RuralInterestEngine.formatINR(waiver)}`, W - 150, rowY[1] + 36);
      }

      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(150, 782);
      ctx.lineTo(W - 150, 782);
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#7f1d1d";
      ctx.font = font(900, 34);
      ctx.fillText("कुल बकाया राशि", 150, 845);
      ctx.textAlign = "right";
      ctx.font = font(900, 44);
      ctx.fillText(RuralInterestEngine.formatINR(cardTotal), W - 150, 850);

      // QR box
      const qrSize = 196;
      const qrX = W / 2 - qrSize / 2 - 14;
      const qrY = 928;
      rr(qrX, qrY, qrSize + 28, qrSize + 28, 16);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      const qrCanvas = qrBoxRef.current && qrBoxRef.current.querySelector("canvas");
      const qrImg = qrBoxRef.current && qrBoxRef.current.querySelector("img");
      const qrSrc = qrCanvas || qrImg;
      if (qrSrc) {
        try { ctx.drawImage(qrSrc, qrX + 14, qrY + 14, qrSize, qrSize); } catch (e) { /* text fallback below */ }
      } else {
        ctx.fillStyle = "#450a0a";
        ctx.font = font(700, 24);
        ctx.textAlign = "center";
        ctx.fillText(upiId || "UPI ID सेट करें", W / 2, qrY + qrSize / 2);
      }

      ctx.fillStyle = "#fde68a";
      ctx.font = font(700, 25);
      ctx.textAlign = "center";
      ctx.fillText(hasRealUpi ? "QR स्कैन करके भुगतान करें" : "UPI से भुगतान करें", W / 2, qrY + qrSize + 62);
      ctx.fillStyle = "#d6c7c7";
      ctx.font = font(500, 22);
      ctx.fillText(upiId || "", W / 2, qrY + qrSize + 94);
      ctx.fillText(`${todayLabel} • धन्यवाद!`, W / 2, qrY + qrSize + 128);
    })();
    return () => { cancelled = true; };
  }, [cardInterest, cardTotal]);

  function canvasToBlob(cb) {
    const canvas = canvasRef.current;
    if (canvas && canvas.toBlob) canvas.toBlob(cb, "image/png");
    else cb(null);
  }

  function handleDownload() {
    canvasToBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hisab-card-${customer.name || "customer"}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    });
  }

  async function handleShare() {
    const blob = await new Promise((res) => canvasToBlob(res));
    if (!blob) return;
    const file = new File([blob], `hisab-card-${customer.name || "customer"}.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "उधार खाता", text: `${profile.shop_name || ""} — ${customer.name}: ${RuralInterestEngine.formatINR(cardTotal)} बकाया` });
        return;
      } catch (e) { /* user cancelled */ return; }
    }
    handleDownload();
    alert("📤 हिसाब कार्ड डाउनलोड हो गया है।\nइसे WhatsApp पर भेजने के लिए गैलरी से चुनें।");
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet" style={{ maxWidth: "520px" }}>
        <div className="modal-header">
          <div className="modal-title">🪪 हिसाब कार्ड (UPI QR)</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign: "center" }}>
          <div ref={qrBoxRef} style={{ position: "absolute", left: "-9999px", top: 0, width: 220, height: 220, overflow: "hidden" }} />
          <canvas ref={canvasRef} width="900" height="1320" className="hisab-card-canvas" />

          {/* Editable interest (chhoot) — card-only preview, permanent only on save */}
          <div style={{ background: "#fff7ed", border: "1.5px dashed #fdba74", borderRadius: "12px", padding: "14px", marginTop: "14px", textAlign: "left" }}>
            <div style={{ fontWeight: 800, fontSize: "14.5px", color: "#9a3412", marginBottom: "6px" }}>
              ✏️ ब्याज में बदलाव / छूट (सिर्फ़ इस कार्ड के लिए)
            </div>
            <div style={{ fontSize: "12.5px", color: "var(--text-muted)", marginBottom: "10px" }}>
              मूलधन {RuralInterestEngine.formatINR(principal)} • पूरा ब्याज {RuralInterestEngine.formatINR(accrued)}
              {accrued > 0 ? ` (₹${settings.monthly_rate_pct} सैकड़ा/माह)` : ""}
            </div>

            <div className="form-group" style={{ marginBottom: "10px" }}>
              <label className="form-label">कितना ब्याज छूट दें? (₹)</label>
              <input
                type="number"
                step="1"
                min={0}
                className="form-input"
                style={{ fontSize: "18px", fontWeight: 800 }}
                placeholder="0"
                value={waiverInput}
                onChange={(e) => {
                  setWaiverInput(e.target.value);
                  setWaiverSaved(false);
                }}
              />
              {waiver > 0 && (
                <small style={{ color: "#92400e", fontSize: "12px" }}>
                  कार्ड पर ब्याज {RuralInterestEngine.formatINR(cardInterest)} दिखेगा (−{RuralInterestEngine.formatINR(waiver)}{waiverPct ? `, ${waiverPct}%` : ""} छूट) • कुल {RuralInterestEngine.formatINR(cardTotal)}
                </small>
              )}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "10px" }}>
              <button type="button" className="btn-sm-view" style={{ padding: "8px 12px", background: "#fff", fontWeight: 700 }} onClick={() => { setWaiverInput("0"); setWaiverSaved(false); }}>
                पूरा ब्याज दिखाएं
              </button>
              <button type="button" className="btn-sm-view" style={{ padding: "8px 12px", background: "#fff", fontWeight: 700 }} onClick={() => { setWaiverInput(String(accrued)); setWaiverSaved(false); }}>
                ब्याज माफ़ करें (0)
              </button>
            </div>

            {waiver > 0 ? (
              waiverSaved ? (
                <div style={{ background: "#dcfce7", border: "1px solid #86efac", borderRadius: "8px", padding: "10px 12px", fontSize: "13px", color: "#166534", fontWeight: 700 }}>
                  ✅ ब्याज छूट खाते में दर्ज कर दी गई है। कार्ड पर वही राशि दिखेगी।
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-delete-cust"
                  style={{ width: "100%", padding: "11px", fontWeight: 700 }}
                  onClick={async () => {
                    const todayStr = new Date().toISOString().split("T")[0];
                    await Storage.addTransaction({
                      customer_id: customer.id,
                      type: "DISCOUNT_WAIVED",
                      amount: waiver,
                      date: todayStr,
                      item_details: "हिसाब कार्ड से ब्याज छूट (Waived on card)",
                      payment_mode: "ADJUSTMENT"
                    });
                    setWaiverSaved(true);
                    alert(`✅ खाते में ${RuralInterestEngine.formatINR(waiver)} ब्याज छूट दर्ज कर दी गई!\nअब कार्ड पर यही छूट दिखेगी।`);
                    onClose();
                  }}
                >
                  💾 ब्याज छूट खाते में दर्ज करें ({RuralInterestEngine.formatINR(waiver)})
                </button>
              )
            ) : (
              <small style={{ color: "var(--text-muted)", fontSize: "11.5px" }}>
                केवल कार्ड पर छूट दिखानी है तो बस छूट भर दें और कार्ड डाउनलोड/शेयर करें — खाता नहीं बदलेगा।
              </small>
            )}
          </div>

          {!hasRealUpi && (
            <div style={{ fontSize: "12.5px", color: "#92400e", background: "#fffbeb", border: "1px dashed #fcd34d", borderRadius: "8px", padding: "8px 10px", marginTop: "10px" }}>
              ⚠️ सही UPI QR के लिए Settings में अपना असली UPI ID सेट करें।
            </div>
          )}
          <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
            <button type="button" className="btn-sm-view" style={{ flex: 1, padding: "12px", background: "#f6f2f1" }} onClick={handleDownload}>
              ⬇️ कार्ड डाउनलोड
            </button>
            <button type="button" className="btn-primary-action btn-submit-save" style={{ flex: 1.4, padding: "12px", width: "auto" }} onClick={handleShare}>
              📤 WhatsApp / Share
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==============================================================================
// MODAL: VOICE ENTRY (bolkar lenden darj karna)
// ==============================================================================
function VoiceEntryModal({ customers, onClose, onSaved }) {
  const SpeechRecognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const voiceSupported = !!SpeechRecognition;

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [listening, setListening] = useState(false);
  const [heardText, setHeardText] = useState("");
  const [type, setType] = useState("CREDIT_GIVEN");
  const [amount, setAmount] = useState("");
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const recognitionRef = useRef(null);

  const selectedCustomer = (customers || []).find((c) => c.id === selectedId) || null;

  const matches = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = (customers || []).filter((c) =>
      !q || c.name.toLowerCase().includes(q) || (c.phone || "").includes(q) || (c.village_address || "").toLowerCase().includes(q)
    );
    return list.slice(0, 6);
  }, [customers, search]);

  function applyHeardText(text) {
    setHeardText(text);
    const t = text.toLowerCase();
    const gotWords = ["वापस", "wapas", "mila", "मिला", "jama", "जमा", "lautaya", "लौटाया", "chuka", "चुका", "भुगतान", "bhugtan"];
    const gaveWords = ["diya", "दिया", "udhar", "उधार", "lent", "उधारा"];
    if (gotWords.some((w) => t.includes(w))) setType("PAYMENT_RECEIVED");
    else if (gaveWords.some((w) => t.includes(w))) setType("CREDIT_GIVEN");

    const amt = parseHindiAmount(text);
    if (amt) setAmount(String(amt));

    const withoutAmount = text.replace(/\d[\d,]*/g, "").replace(/(रुपये|रुपए|रूपये|rupees?|₹)/gi, "").trim();
    if (withoutAmount.length >= 2) setDetails(text);
  }

  function toggleListening() {
    if (!voiceSupported) return;
    if (listening) {
      try { recognitionRef.current && recognitionRef.current.stop(); } catch (e) { /* ignore */ }
      setListening(false);
      return;
    }
    try {
      const rec = new SpeechRecognition();
      rec.lang = "hi-IN";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        let finalText = "";
        let interimText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          if (r.isFinal) finalText += r[0].transcript;
          else interimText += r[0].transcript;
        }
        const text = (finalText || interimText).trim();
        if (text) applyHeardText(text);
        if (finalText) setListening(false);
      };
      rec.onerror = (event) => {
        setListening(false);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          alert("⚠️ माइक की अनुमति नहीं मिली।\nफ़ोन की Settings → Apps → माइक्रोफ़ोन → Allow करें।");
        } else if (event.error === "no-speech") {
          alert("🎙️ कुछ सुनाई नहीं दिया — फिर से बोलें।");
        } else if (event.error === "network") {
          alert("⚠️ वॉइस के लिए इंटरनेट चाहिए। नेटवर्क चालू करके फिर कोशिश करें।");
        }
      };
      rec.onend = () => setListening(false);
      rec.start();
      recognitionRef.current = rec;
      setListening(true);
    } catch (e) {
      setListening(false);
      alert("⚠️ वॉइस शुरू नहीं हो सकी। नीचे हाथ से भरें।");
    }
  }

  useEffect(() => {
    return () => {
      try { recognitionRef.current && recognitionRef.current.stop(); } catch (e) { /* ignore */ }
    };
  }, []);

  async function handleSave() {
    const num = parseFloat(amount);
    if (!selectedCustomer) {
      alert("पहले ग्राहक चुनें!");
      return;
    }
    if (isNaN(num) || num <= 0) {
      alert("कृपया सही रकम भरें या बोलें!");
      return;
    }
    setSaving(true);
    try {
      await Storage.addTransaction({
        customer_id: selectedCustomer.id,
        type,
        amount: num,
        date: new Date().toISOString().split("T")[0],
        due_date: type === "CREDIT_GIVEN" ? null : null,
        item_details: details.trim() || (type === "CREDIT_GIVEN" ? "उधार दिया (वॉइस)" : "वापस मिला (वॉइस)"),
        payment_mode: "CASH"
      });
      alert(`✅ ${selectedCustomer.name} के खाते में ${RuralInterestEngine.formatINR(num)} दर्ज हो गया!`);
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet" style={{ maxWidth: "520px" }}>
        <div className="modal-header">
          <div className="modal-title">🎙️ बोलकर लेन-देन लिखें</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {/* Step 1: customer */}
          <div className="form-group">
            <label className="form-label">1️⃣ ग्राहक चुनें *</label>
            {selectedCustomer ? (
              <div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#fff7ed", border: "1.5px solid #fdba74", borderRadius: "10px", padding: "10px 12px" }}>
                <div className="cust-avatar" style={{ width: 36, height: 36, flex: "0 0 36px", fontSize: 14, ...(selectedCustomer.photo ? {} : getAvatarStyle(selectedCustomer.name)) }}>
                  {selectedCustomer.photo ? <img src={selectedCustomer.photo} alt={selectedCustomer.name} /> : selectedCustomer.name.substring(0, 1)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: "14.5px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{selectedCustomer.name}</div>
                  <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>📞 {selectedCustomer.phone} • बाकी {RuralInterestEngine.formatINR(selectedCustomer.current_balance)}</div>
                </div>
                <button type="button" className="btn-sm-view" style={{ padding: "6px 10px", fontSize: "12px" }} onClick={() => setSelectedId("")}>
                  बदलें
                </button>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  className="form-input"
                  placeholder="नाम, फोन या गाँव खोजें..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "8px", maxHeight: "220px", overflowY: "auto" }}>
                  {matches.length === 0 ? (
                    <div style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "13px", padding: "10px" }}>
                      कोई ग्राहक नहीं मिला।
                    </div>
                  ) : (
                    matches.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className="voice-cust-option"
                        onClick={() => { setSelectedId(c.id); setSearch(""); }}
                      >
                        <span className="cust-avatar" style={{ width: 32, height: 32, flex: "0 0 32px", fontSize: 13, borderRadius: 10, ...(c.photo ? {} : getAvatarStyle(c.name)) }}>
                          {c.photo ? <img src={c.photo} alt={c.name} /> : c.name.substring(0, 1)}
                        </span>
                        <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                          <span style={{ display: "block", fontWeight: 700, fontSize: "13.5px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.name}</span>
                          <span style={{ display: "block", fontSize: "11px", color: "var(--text-muted)" }}>{c.phone} • {RuralInterestEngine.formatINR(c.current_balance)}</span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          {/* Step 2: voice */}
          <div style={{ background: listening ? "#fff1f2" : "#fff7ed", border: `1.5px dashed ${listening ? "#fda4af" : "#fdba74"}`, borderRadius: "10px", padding: "12px", marginBottom: "14px" }}>
            <div style={{ fontWeight: 800, fontSize: "14px", color: "#9a3412", marginBottom: "8px" }}>2️⃣ बोलें</div>
            {voiceSupported ? (
              <button
                type="button"
                className={`voice-mic-btn ${listening ? "listening" : ""}`}
                onClick={toggleListening}
              >
                {listening ? "🔴 सुन रहा है… बोलें (रोकने के लिए दबाएं)" : "🎙️ दबाकर बोलें"}
              </button>
            ) : (
              <div style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>
                इस ब्राउज़र में वॉइस उपलब्ध नहीं — नीचे हाथ से भरें।
              </div>
            )}
            {heardText && (
              <div style={{ fontSize: "12.5px", color: "var(--text-muted)", marginTop: "8px" }}>
                सुना: <strong style={{ color: "var(--primary)" }}>{heardText}</strong>
              </div>
            )}
            <div style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "6px" }}>
              जैसे: “दो हज़ार रुपये उधार दिया” या “पाँच सौ वापस मिला”
            </div>
          </div>

          {/* Step 3: preview + save */}
          <div className="form-group">
            <label className="form-label">3️⃣ जाँचें और दर्ज करें</label>
            <div className="tx-type-toggle" style={{ marginBottom: "10px" }}>
              <button type="button" className={`tx-type-btn gave ${type === "CREDIT_GIVEN" ? "selected" : ""}`} onClick={() => setType("CREDIT_GIVEN")}>
                🔴 उधार दिया
              </button>
              <button type="button" className={`tx-type-btn got ${type === "PAYMENT_RECEIVED" ? "selected" : ""}`} onClick={() => setType("PAYMENT_RECEIVED")}>
                🟢 वापस मिला
              </button>
            </div>
            <input
              type="number"
              className="form-input"
              style={{ fontSize: "20px", fontWeight: 800, marginBottom: "8px" }}
              placeholder="रकम ₹"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <input
              type="text"
              className="form-input"
              placeholder="विवरण / कारण (वैकल्पिक)"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn-primary-action"
            style={{ background: type === "CREDIT_GIVEN" ? "var(--gave-red)" : "var(--got-green)", opacity: saving ? 0.6 : 1 }}
            disabled={saving}
            onClick={handleSave}
          >
            {saving ? "दर्ज हो रहा है…" : "💾 खाते में दर्ज करें"}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteConfirmModal({ customer, onClose, onConfirm, validPin }) {
  const hasBalance = Math.abs(customer.current_balance) > 0.01;
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  function handleConfirm() {
    if (pinInput !== validPin) {
      setPinError("❌ गलत पिन! हटाने के लिए सही सुरक्षा पिन डालें।");
      return;
    }
    onConfirm();
  }

  return (
    <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet" style={{ maxWidth: "450px" }}>
        <div className="modal-header" style={{ borderBottom: "1px solid #fee2e2", background: "#fff1f2" }}>
          <div className="modal-title" style={{ color: "#e11d48" }}>⚠️ खाता हटाने की पुष्टि</div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign: "center", padding: "24px 20px" }}>
          <div style={{ fontSize: "40px", marginBottom: "12px" }}>🗑️</div>
          <h3 style={{ fontSize: "17px", fontWeight: 800, marginBottom: "8px" }}>
            {customer.name} का खाता हटाएं?
          </h3>
          {hasBalance && (
            <div style={{ background: "#fff1f2", border: "1px solid #fecdd3", borderRadius: "8px", padding: "10px", margin: "12px 0", color: "#9f1239", fontSize: "13px" }}>
              चेतावनी: इस खाते पर अभी <strong>{RuralInterestEngine.formatINR(customer.current_balance)}</strong> बकाया है!
            </div>
          )}
          <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "16px" }}>
            हटाने के बाद इस खाते के सभी लेन-देन और ब्याज इतिहास हमेशा के लिए मिट जाएंगे।
          </p>

          <div className="form-group" style={{ marginBottom: "16px", textAlign: "left" }}>
            <label className="form-label">🔒 सुरक्षा पिन डालें (हटाने के लिए)</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              className="form-input"
              style={{ textAlign: "center", letterSpacing: "10px", fontSize: "18px", fontWeight: 700 }}
              placeholder="••••"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, ""));
                setPinError("");
              }}
            />
            {pinError && (
              <div style={{ color: "#e11d48", fontSize: "12.5px", marginTop: "6px", fontWeight: 600 }}>
                {pinError}
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              className="btn-sm-view"
              style={{ flex: 1, padding: "12px", background: "#f6f2f1" }}
              onClick={onClose}
            >
              रद्द करें
            </button>
            <button
              type="button"
              className="btn-delete-cust"
              style={{ flex: 1, padding: "12px", fontWeight: 700, opacity: pinInput.length === 4 ? 1 : 0.55 }}
              onClick={handleConfirm}
            >
              हाँ, खाता हटाएं
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Mount React 18 Application
const rootElement = document.getElementById("root");
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<App />);
}
