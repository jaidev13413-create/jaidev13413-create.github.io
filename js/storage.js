/**
 * Offline-First IndexedDB Repository for Digital Bahi-Khata.
 * Ensures zero-latency, full functionality even in rural areas without internet.
 */

const DB_NAME = "DigitalBahiKhataDB";
const DB_VERSION = 1;

class BahiKhataStorage {
  constructor() {
    this.db = null;
    this.isOnline = navigator.onLine;
    window.addEventListener("online", () => { this.isOnline = true; });
    window.addEventListener("offline", () => { this.isOnline = false; });
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Customers Store
        if (!db.objectStoreNames.contains("customers")) {
          const custStore = db.createObjectStore("customers", { keyPath: "id" });
          custStore.createIndex("phone", "phone", { unique: true });
          custStore.createIndex("current_balance", "current_balance", { unique: false });
        }

        // Transactions Store
        if (!db.objectStoreNames.contains("transactions")) {
          const txStore = db.createObjectStore("transactions", { keyPath: "id" });
          txStore.createIndex("customer_id", "customer_id", { unique: false });
          txStore.createIndex("transaction_date", "transaction_date", { unique: false });
          txStore.createIndex("due_date", "due_date", { unique: false });
        }

        // Interest Settings Store
        if (!db.objectStoreNames.contains("interest_settings")) {
          const intStore = db.createObjectStore("interest_settings", { keyPath: "id" });
          intStore.createIndex("customer_id", "customer_id", { unique: true });
        }

        // Reminders Store
        if (!db.objectStoreNames.contains("reminders")) {
          const remStore = db.createObjectStore("reminders", { keyPath: "id" });
          remStore.createIndex("customer_id", "customer_id", { unique: false });
        }

        // App Meta / Config Store
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", { keyPath: "key" });
        }
      };

      request.onsuccess = async (event) => {
        this.db = event.target.result;
        await this._syncWithBackendOrClearIfEmpty();
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error("IndexedDB Open Error:", event.target.error);
        reject(event.target.error);
      };
    });
  }

  async _syncWithBackendOrClearIfEmpty() {
    try {
      const res = await fetch("/api/customers").then((r) => r.json());
      if (res && Array.isArray(res.customers) && res.customers.length > 0) {
        // Backend has customers: merge any we don't have locally.
        // NEVER wipe local stores — IndexedDB is the source of truth offline.
        const existing = await this.getAll("customers");
        const existingIds = new Set(existing.map((c) => c.id));
        for (const c of res.customers) {
          if (!existingIds.has(c.id)) {
            await this.put("customers", c);
          }
        }
      }
      // Backend empty → do nothing. Local data must survive (offline-first).
    } catch (err) {
      console.log("Offline mode or sync notice:", err);
    }
  }

  // Generic DB Operations
  async get(storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async getAll(storeName) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async put(storeName, value) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      const req = store.put(value);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async delete(storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async count(storeName) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const req = store.count();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async clear(storeName) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async clearAllData() {
    await this.clear("customers");
    await this.clear("transactions");
    await this.clear("interest_settings");
    await this.clear("reminders");
    await this.put("meta", { key: "initialized", value: true });
    return { success: true };
  }

  async getProfile() {
    const item = await this.get("meta", "merchant_profile");
    return item ? item.value : null;
  }

  async saveProfile(profile) {
    await this.put("meta", { key: "merchant_profile", value: profile });
    return { success: true };
  }

  // Domain Queries
  async getCustomersWithSettings() {
    const customers = await this.getAll("customers");
    const settings = await this.getAll("interest_settings");
    const transactions = await this.getAll("transactions");

    const settingsMap = new Map();
    settings.forEach((s) => settingsMap.set(s.customer_id, s));

    return customers.map((c) => {
      const s = settingsMap.get(c.id) || { is_enabled: false, monthly_rate_pct: 0, compounding_mode: "NONE" };
      
      // Calculate earliest due date among unpaid credit
      const custTxs = transactions.filter((t) => t.customer_id === c.id && t.due_date);
      custTxs.sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
      const earliestDue = custTxs.length > 0 ? custTxs[0].due_date : null;
      const dueInfo = RuralInterestEngine.determineDueStatus(earliestDue);

      return {
        ...c,
        interest_enabled: s.is_enabled,
        monthly_rate_pct: s.monthly_rate_pct,
        compounding_mode: s.compounding_mode,
        calculation_basis: s.calculation_basis || "30_DAYS_MONTH",
        earliest_due_date: earliestDue,
        due_status: dueInfo.status,
        due_label: dueInfo.label,
        due_badge_class: dueInfo.badgeClass
      };
    });
  }

  async getCustomerFullDetails(customerId) {
    const customer = await this.get("customers", customerId);
    if (!customer) return null;

    const allSettings = await this.getAll("interest_settings");
    const settings = allSettings.find((s) => s.customer_id === customerId) || {
      is_enabled: false,
      monthly_rate_pct: 0,
      compounding_mode: "NONE"
    };

    const allTransactions = await this.getAll("transactions");
    const transactions = allTransactions
      .filter((t) => t.customer_id === customerId)
      .sort((a, b) => new Date(b.transaction_date) - new Date(a.transaction_date));

    // Calculate accrued interest on active credit given
    let accruedTotal = 0;
    const todayStr = new Date().toISOString().split("T")[0];

    if (settings.is_enabled && settings.monthly_rate_pct > 0) {
      // Interest already posted (INTEREST_APPLIED) must not be counted again.
      // Accrue only from the last interest-posting date onwards.
      let lastInterestDate = null;
      transactions.forEach((t) => {
        if (t.type === "INTEREST_APPLIED" && (!lastInterestDate || t.transaction_date > lastInterestDate)) {
          lastInterestDate = t.transaction_date;
        }
      });

      transactions.forEach((tx) => {
        if (tx.type !== "CREDIT_GIVEN") return;
        const effectiveStart =
          lastInterestDate && lastInterestDate > tx.transaction_date ? lastInterestDate : tx.transaction_date;
        if (effectiveStart < todayStr) {
          const calc = RuralInterestEngine.calculateCompoundInterest(
            tx.total_amount,
            settings.monthly_rate_pct,
            effectiveStart,
            todayStr,
            settings.compounding_mode,
            settings.calculation_basis || "30_DAYS_MONTH"
          );
          accruedTotal += calc.totalInterest;
        }
      });
    }

    accruedTotal = parseFloat(accruedTotal.toFixed(2));
    const totalPayable = parseFloat((customer.current_balance + accruedTotal).toFixed(2));

    return {
      ...customer,
      interest_settings: settings,
      transactions,
      live_accrued_interest: accruedTotal,
      total_payable_now: totalPayable
    };
  }

  async addTransaction({ customer_id, type, amount, date, due_date, item_details, payment_mode }) {
    const txId = `tx-${Date.now()}`;
    const numAmount = parseFloat(amount) || 0;

    const txRecord = {
      id: txId,
      customer_id,
      type,
      principal_amount: numAmount,
      interest_amount: 0,
      total_amount: numAmount,
      transaction_date: date,
      due_date: due_date || null,
      bill_no: "",
      item_details: item_details || "",
      payment_mode: payment_mode || "CASH"
    };

    await this.put("transactions", txRecord);

    // Update customer running balance
    const customer = await this.get("customers", customer_id);
    if (customer) {
      if (type === "CREDIT_GIVEN" || type === "INTEREST_APPLIED") {
        customer.current_balance += numAmount;
      } else if (type === "PAYMENT_RECEIVED" || type === "DISCOUNT_WAIVED") {
        customer.current_balance -= numAmount;
      }
      customer.current_balance = parseFloat(customer.current_balance.toFixed(2));
      customer.updated_at = new Date().toISOString();
      await this.put("customers", customer);
    }

    return { success: true, transaction: txRecord, updated_balance: customer ? customer.current_balance : 0 };
  }

  async deleteCustomer(customerId) {
    // 1. Delete customer
    await this.delete("customers", customerId);

    // 2. Delete interest settings
    const allSettings = await this.getAll("interest_settings");
    for (const s of allSettings) {
      if (s.customer_id === customerId) {
        await this.delete("interest_settings", s.id);
      }
    }

    // 3. Delete customer transactions
    const allTxs = await this.getAll("transactions");
    for (const t of allTxs) {
      if (t.customer_id === customerId) {
        await this.delete("transactions", t.id);
      }
    }

    // 4. Delete reminders
    const allReminders = await this.getAll("reminders");
    for (const r of allReminders) {
      if (r.customer_id === customerId) {
        await this.delete("reminders", r.id);
      }
    }

    return { success: true };
  }

  async addCustomer({ name, phone, village, credit_limit, notes, interest_enabled, monthly_rate_pct, compounding_mode, photo }) {
    const custId = `cust-${Date.now()}`;
    const customer = {
      id: custId,
      name,
      phone,
      village_address: village || "",
      credit_limit: parseFloat(credit_limit) || 50000,
      current_balance: 0.0,
      notes: notes || "",
      photo: photo || "",
      created_at: new Date().toISOString()
    };

    const setting = {
      id: `is-${Date.now()}`,
      customer_id: custId,
      is_enabled: !!interest_enabled,
      monthly_rate_pct: parseFloat(monthly_rate_pct) || 0,
      compounding_mode: compounding_mode || "NONE",
      calculation_basis: "30_DAYS_MONTH",
      grace_period_days: 0
    };

    await this.put("customers", customer);
    await this.put("interest_settings", setting);

    return { success: true, customer_id: custId };
  }

  async updateInterestSettings(customer_id, { is_enabled, monthly_rate_pct, compounding_mode }) {
    const all = await this.getAll("interest_settings");
    let setting = all.find((s) => s.customer_id === customer_id);

    if (!setting) {
      setting = {
        id: `is-${Date.now()}`,
        customer_id,
        calculation_basis: "30_DAYS_MONTH",
        grace_period_days: 0
      };
    }

    setting.is_enabled = !!is_enabled;
    setting.monthly_rate_pct = parseFloat(monthly_rate_pct) || 0;
    setting.compounding_mode = compounding_mode || "NONE";

    await this.put("interest_settings", setting);
    return { success: true };
  }

  // ------------------------------------------------------------------
  // Profile / Customer photos (offline-first, stored as data URLs)
  // ------------------------------------------------------------------

  /**
   * Resizes an image File to a small JPEG data URL (keeps IndexedDB lean).
   * @param {File} file
   * @param {number} maxSize longest edge in px
   * @param {number} quality JPEG quality 0–1
   * @returns {Promise<string>} data URL
   */
  resizeImage(file, maxSize = 320, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("Not an image file"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("File read failed"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Image decode failed"));
        img.onload = () => {
          let { width, height } = img;
          const scale = Math.min(1, maxSize / Math.max(width, height));
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          // White background so JPEG (no alpha) doesn't turn transparent areas black
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async saveOwnerPhoto(dataURL) {
    await this.put("meta", { key: "owner_photo", value: dataURL });
    return { success: true };
  }

  async getOwnerPhoto() {
    const rec = await this.get("meta", "owner_photo");
    return (rec && rec.value) || null;
  }

  async clearOwnerPhoto() {
    await this.delete("meta", "owner_photo");
    return { success: true };
  }

  async updateCustomerPhoto(customerId, dataURL) {
    const customer = await this.get("customers", customerId);
    if (!customer) return { success: false };
    customer.photo = dataURL || "";
    await this.put("customers", customer);
    return { success: true };
  }

  // ------------------------------------------------------------------
  // Customer / Transaction editing (with balance recalculation)
  // ------------------------------------------------------------------

  async recalcCustomerBalance(customerId) {
    const customer = await this.get("customers", customerId);
    if (!customer) return 0;
    const txs = (await this.getAll("transactions")).filter((t) => t.customer_id === customerId);
    let balance = 0;
    txs.forEach((t) => {
      const amt = parseFloat(t.total_amount) || 0;
      if (t.type === "CREDIT_GIVEN" || t.type === "INTEREST_APPLIED") balance += amt;
      else if (t.type === "PAYMENT_RECEIVED" || t.type === "DISCOUNT_WAIVED") balance -= amt;
    });
    customer.current_balance = parseFloat(balance.toFixed(2));
    customer.updated_at = new Date().toISOString();
    await this.put("customers", customer);
    return customer.current_balance;
  }

  async updateCustomer(customerId, { name, phone, village, credit_limit, photo }) {
    const customer = await this.get("customers", customerId);
    if (!customer) return { success: false };
    customer.name = (name || "").trim();
    customer.phone = (phone || "").trim();
    customer.village_address = (village || "").trim();
    customer.credit_limit = parseFloat(credit_limit) || 50000;
    if (photo !== undefined) customer.photo = photo || "";
    customer.updated_at = new Date().toISOString();
    await this.put("customers", customer);
    return { success: true };
  }

  async updateTransaction(txId, { type, amount, date, due_date, item_details, payment_mode }) {
    const tx = await this.get("transactions", txId);
    if (!tx) return { success: false };
    const numAmount = parseFloat(amount) || 0;
    tx.type = type || tx.type;
    tx.principal_amount = numAmount;
    tx.total_amount = numAmount;
    tx.transaction_date = date || tx.transaction_date;
    tx.due_date = due_date || null;
    tx.item_details = item_details || "";
    tx.payment_mode = payment_mode || tx.payment_mode || "CASH";
    await this.put("transactions", tx);
    const balance = await this.recalcCustomerBalance(tx.customer_id);
    return { success: true, balance };
  }

  async deleteTransaction(txId) {
    const tx = await this.get("transactions", txId);
    if (!tx) return { success: false };
    await this.delete("transactions", txId);
    const balance = await this.recalcCustomerBalance(tx.customer_id);
    return { success: true, balance };
  }

  // ------------------------------------------------------------------
  // Monthly interest: post accrued interest for all interest accounts
  // (once per month per customer — duplicate-safe)
  // ------------------------------------------------------------------

  async applyMonthlyInterest() {
    const todayStr = new Date().toISOString().split("T")[0];
    const monthKey = todayStr.slice(0, 7);
    const monthNames = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
    const [year, month] = monthKey.split("-").map(Number);
    const monthLabel = `${monthNames[month - 1]} ${year}`;

    const customers = await this.getCustomersWithSettings();
    const applied = [];
    const alreadyApplied = [];
    let totalInterest = 0;
    let seq = 0;

    for (const cust of customers) {
      if (!cust.interest_enabled || !(cust.monthly_rate_pct > 0)) continue;
      if (!(cust.current_balance > 0)) continue;

      const details = await this.getCustomerFullDetails(cust.id);
      if (!details) continue;

      const already = details.transactions.some(
        (t) =>
          t.type === "INTEREST_APPLIED" &&
          (t.auto_month === monthKey ||
            ((t.transaction_date || "").startsWith(monthKey) && (t.item_details || "").includes("मासिक ब्याज")))
      );
      if (already) {
        alreadyApplied.push(cust.name);
        continue;
      }

      const amount = parseFloat((details.live_accrued_interest || 0).toFixed(2));
      if (!(amount > 0)) continue;

      seq += 1;
      const txRecord = {
        id: `tx-${Date.now()}-${seq}`,
        customer_id: cust.id,
        type: "INTEREST_APPLIED",
        principal_amount: amount,
        interest_amount: amount,
        total_amount: amount,
        transaction_date: todayStr,
        due_date: null,
        bill_no: "",
        item_details: `मासिक ब्याज जोड़ा (${monthLabel})`,
        payment_mode: "ADJUSTMENT",
        auto_month: monthKey
      };
      await this.put("transactions", txRecord);
      await this.recalcCustomerBalance(cust.id);
      applied.push({ customer_id: cust.id, name: cust.name, amount });
      totalInterest += amount;
    }

    return {
      success: true,
      applied,
      alreadyApplied,
      totalInterest: parseFloat(totalInterest.toFixed(2)),
      monthKey,
      monthLabel
    };
  }

  // ------------------------------------------------------------------
  // Backup / Restore (full local data as one JSON file)
  // ------------------------------------------------------------------

  async exportAllData() {
    return {
      app: "MeriUdharBakiDiary",
      version: 1,
      exported_at: new Date().toISOString(),
      customers: await this.getAll("customers"),
      transactions: await this.getAll("transactions"),
      interest_settings: await this.getAll("interest_settings"),
      reminders: await this.getAll("reminders"),
      meta: await this.getAll("meta")
    };
  }

  async importAllData(data) {
    if (!data || typeof data !== "object") return { success: false, error: "invalid" };
    const stores = ["customers", "transactions", "interest_settings", "reminders", "meta"];
    const isOurBackup = data.app === "MeriUdharBakiDiary" || stores.some((s) => Array.isArray(data[s]));
    if (!isOurBackup) return { success: false, error: "invalid" };

    const counts = {};
    for (const store of stores) {
      const rows = Array.isArray(data[store]) ? data[store] : [];
      await this.clear(store);
      for (const row of rows) {
        if (row && typeof row === "object") await this.put(store, row);
      }
      counts[store] = rows.length;
    }

    // Keep balances consistent with restored transactions
    const customers = await this.getAll("customers");
    for (const c of customers) {
      await this.recalcCustomerBalance(c.id);
    }

    return { success: true, counts };
  }
}

// Global storage singleton
const Storage = new BahiKhataStorage();
if (typeof window !== "undefined") {
  window.Storage = Storage;
}
