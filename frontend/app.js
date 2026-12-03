const USE_MOCK = false;
const API_BASE_URL = "http://localhost:8080/api";

let currentHolder = localStorage.getItem("grocery_holder") || "";
let groceries = USE_MOCK ? JSON.parse(JSON.stringify(INITIAL_MOCK_GROCERIES)) : [];
let shoppingSuggestions = [];
let notificationEventSource = null;

const loginSection = document.getElementById("login-section");
const appSection = document.getElementById("app-section");
const userBar = document.getElementById("user-bar");
const currentHolderEl = document.getElementById("current-holder");
const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username-input");
const logoutBtn = document.getElementById("logout-btn");

const consultingSection = document.getElementById("consulting-section");
const shoppingSection = document.getElementById("shopping-section");
const showConsultingBtn = document.getElementById("show-consulting-btn");
const showShoppingBtn = document.getElementById("show-shopping-btn");
const checkNotificationsBtn = document.getElementById("check-notifications-btn");

const addGroceryForm = document.getElementById("add-grocery-form");
const groceryNameInput = document.getElementById("grocery-name");
const groceryQtyInput = document.getElementById("grocery-qty");
const groceryExpInput = document.getElementById("grocery-exp");

const groceriesListEl = document.getElementById("groceries-list");
const shoppingListEl = document.getElementById("shopping-list");
const shoppingCountEl = document.getElementById("shopping-count");
const notificationBannerEl = document.getElementById("notification-banner");

function generateUUID() {
  if (crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function daysUntilExpiration(expirationDateStr) {
  if (!expirationDateStr) return 999;
  const datePart = String(expirationDateStr).slice(0, 10);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const exp = new Date(datePart + "T00:00:00");
  const diffMs = exp - today;
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

function getHolderGroceries() {
  if (USE_MOCK) {
    const holderMatches = groceries.filter(
      (item) => (item.holderUsername || "").toLowerCase() === currentHolder.toLowerCase()
    );
    return holderMatches.length > 0 ? holderMatches : groceries;
  }
  return groceries;
}

function getShoppingSuggestions() {
  if (!USE_MOCK) {
    return shoppingSuggestions;
  }

  return getHolderGroceries().filter((item) => {
    if (item.suggestionDismissed) return false;
    const daysLeft = daysUntilExpiration(item.expirationDate);
    return item.availableQuantity === 0 || daysLeft <= 2;
  });
}

function showNotificationBanner(text, triggerBrowserPush = false) {
  if (!text) {
    notificationBannerEl.classList.add("hidden");
    notificationBannerEl.textContent = "";
    return;
  }

  notificationBannerEl.textContent = text;
  notificationBannerEl.classList.remove("hidden");

  if (triggerBrowserPush && "Notification" in window) {
    if (Notification.permission === "granted") {
      new Notification("Grocery Manager – Alertă expirare", { body: text });
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission().then((permission) => {
        if (permission === "granted") {
          new Notification("Grocery Manager – Alertă expirare", { body: text });
        }
      });
    }
  }
}

function checkExpirationNotifications(triggerBrowserPush = false) {
  if (USE_MOCK) {
    const alerts = getHolderGroceries().filter((item) => daysUntilExpiration(item.expirationDate) <= 2);
    if (alerts.length === 0) {
      showNotificationBanner("", false);
      return;
    }

    const messages = alerts.map((item) => {
      const daysLeft = daysUntilExpiration(item.expirationDate);
      if (daysLeft < 0) return `${item.name} (expirat)`;
      if (daysLeft === 0) return `${item.name} (expiră azi)`;
      return `${item.name} (expiră în ${daysLeft} zile)`;
    });

    showNotificationBanner(`Atenție la expirare: ${messages.join(", ")}.`, triggerBrowserPush);
    return;
  }

  fetch(`${API_BASE_URL}/notifications?holder=${encodeURIComponent(currentHolder)}`)
    .then((res) => res.json())
    .then((items) => {
      if (!Array.isArray(items) || items.length === 0) {
        showNotificationBanner("", false);
        return;
      }

      const text = items
        .map((n) => n.message || n.title || n.name || JSON.stringify(n))
        .join(" • ");
      showNotificationBanner(text, triggerBrowserPush);
    })
    .catch((err) => console.error("Eroare la citirea notificărilor:", err));
}

function triggerBackendNotificationTest(triggerBrowserPush = true) {
  if (USE_MOCK) {
    checkExpirationNotifications(triggerBrowserPush);
    return;
  }

  fetch(`${API_BASE_URL}/notifications/test?holder=${encodeURIComponent(currentHolder)}`, {
    method: "POST"
  })
    .then((res) => res.json())
    .then((result) => {
      const msg = result?.message || result?.title || JSON.stringify(result);
      showNotificationBanner(msg, triggerBrowserPush);
    })
    .catch((err) => console.error("Eroare la testarea notificărilor:", err));
}

function connectNotificationStream() {
  if (notificationEventSource) {
    notificationEventSource.close();
    notificationEventSource = null;
  }

  if (USE_MOCK || !currentHolder || typeof EventSource === "undefined") return;

  const url = `${API_BASE_URL}/notifications/stream?holder=${encodeURIComponent(currentHolder)}`;
  notificationEventSource = new EventSource(url);

  notificationEventSource.onmessage = (event) => {
    if (!event.data) return;
    try {
      const parsed = JSON.parse(event.data);
      const text = parsed.message || parsed.title || event.data;
      showNotificationBanner(text, true);
    } catch {
      showNotificationBanner(event.data, true);
    }
  };

  notificationEventSource.onerror = () => {
    // Reconnectarea este gestionată automat de EventSource când serverul este activ
  };
}

function renderGroceries() {
  const items = getHolderGroceries();
  groceriesListEl.innerHTML = "";

  if (items.length === 0) {
    groceriesListEl.innerHTML = `<p class="hint">Nu ai niciun produs înregistrat încă. Adaugă unul mai sus.</p>`;
    return;
  }

  items.forEach((item) => {
    const daysLeft = daysUntilExpiration(item.expirationDate);
    let badgeHtml = `<span class="badge badge-ok">În termen</span>`;

    if (daysLeft < 0) {
      badgeHtml = `<span class="badge badge-danger">Expirat</span>`;
    } else if (daysLeft <= 2) {
      badgeHtml = `<span class="badge badge-warning">Expiră în ${daysLeft} zile</span>`;
    }

    const card = document.createElement("div");
    card.className = "item-card";
    card.innerHTML = `
      <div>
        <div class="item-title">${item.name}</div>
        <div class="item-meta">
          Disponibil: <strong>${item.availableQuantity}</strong> | Istoric: ${item.historicQuantity ?? "-"}<br />
          Expiră la: <strong>${item.expirationDate}</strong>
        </div>
        ${badgeHtml}
      </div>
      <button
        class="btn btn-primary"
        data-id="${item.id}"
        ${item.availableQuantity <= 0 ? "disabled" : ""}
      >
        Mark as used
      </button>
    `;

    const useBtn = card.querySelector("button");
    useBtn.addEventListener("click", () => handleMarkAsUsed(item.id));
    groceriesListEl.appendChild(card);
  });
}

function renderShoppingList() {
  const suggestions = getShoppingSuggestions();
  shoppingCountEl.textContent = suggestions.length;
  shoppingListEl.innerHTML = "";

  if (suggestions.length === 0) {
    shoppingListEl.innerHTML = `<p class="hint">Nu ai produse sugerate pentru cumpărare momentan.</p>`;
    return;
  }

  suggestions.forEach((item) => {
    const daysLeft = daysUntilExpiration(item.expirationDate);
    const reasons = [];
    if (item.availableQuantity === 0) reasons.push("cantitate 0");
    if (daysLeft < 0) reasons.push("expirat");
    else if (daysLeft <= 2) reasons.push(`expiră în ${daysLeft} zile`);
    const reasonText = item.reason || (reasons.length > 0 ? reasons.join(", ") : "recomandat");

    const card = document.createElement("div");
    card.className = "item-card";
    card.innerHTML = `
      <div>
        <div class="item-title">${item.name}</div>
        <div class="item-meta">
          Motiv: <strong>${reasonText}</strong><br />
          Disponibil: ${item.availableQuantity ?? 0} | Istoric: ${item.historicQuantity ?? "-"}
        </div>
      </div>
      <button class="btn btn-danger" data-id="${item.id}">Remove</button>
    `;

    const removeBtn = card.querySelector("button");
    removeBtn.addEventListener("click", () => handleRemoveSuggestion(item.id));
    shoppingListEl.appendChild(card);
  });
}

function handleAddGrocery(e) {
  e.preventDefault();
  const name = groceryNameInput.value.trim();
  const qty = parseInt(groceryQtyInput.value, 10);
  const expirationDate = groceryExpInput.value;

  if (!name || isNaN(qty) || qty < 1 || !expirationDate) return;

  if (USE_MOCK) {
    const newItem = {
      id: generateUUID(),
      name,
      historicQuantity: qty,
      availableQuantity: qty,
      expirationDate,
      holderUsername: currentHolder,
      suggestionDismissed: false
    };
    groceries.unshift(newItem);
    addGroceryForm.reset();
    groceryQtyInput.value = 1;
    renderGroceries();
    renderShoppingList();
    checkExpirationNotifications(true);
    return;
  }

  const payload = {
    name,
    availableQuantity: qty,
    expirationDate,
    holderUsername: currentHolder
  };

  fetch(`${API_BASE_URL}/groceries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(() => {
      addGroceryForm.reset();
      groceryQtyInput.value = 1;
      loadFromBackend();
    })
    .catch((err) => console.error("Eroare la adăugarea produsului:", err));
}

function handleMarkAsUsed(id) {
  if (USE_MOCK) {
    const target = groceries.find((g) => g.id === id);
    if (target && target.availableQuantity > 0) {
      target.availableQuantity -= 1;
    }
    renderGroceries();
    renderShoppingList();
    return;
  }

  fetch(`${API_BASE_URL}/groceries/${encodeURIComponent(id)}/use`, { method: "PATCH" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(() => loadFromBackend())
    .catch((err) => console.error("Eroare la marcarea produsului ca folosit:", err));
}

function handleRemoveSuggestion(id) {
  if (USE_MOCK) {
    const target = groceries.find((g) => g.id === id);
    if (target) {
      target.suggestionDismissed = true;
    }
    renderShoppingList();
    return;
  }

  fetch(`${API_BASE_URL}/shopping-list/${encodeURIComponent(id)}`, { method: "DELETE" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return loadShoppingListFromBackend();
    })
    .catch((err) => console.error("Eroare la ștergerea sugestiei:", err));
}

function loadShoppingListFromBackend() {
  return fetch(`${API_BASE_URL}/shopping-list?holder=${encodeURIComponent(currentHolder)}`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      shoppingSuggestions = Array.isArray(data) ? data : [];
      renderShoppingList();
    })
    .catch((err) => console.error("Eroare la încărcarea shopping list:", err));
}

function loadFromBackend() {
  const holderParam = encodeURIComponent(currentHolder);

  fetch(`${API_BASE_URL}/groceries?holder=${holderParam}`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      groceries = Array.isArray(data) ? data : [];
      renderGroceries();
      checkExpirationNotifications(false);
    })
    .catch((err) => console.error("Eroare la încărcarea produselor:", err));

  loadShoppingListFromBackend();
}

function updateViewState() {
  if (!currentHolder) {
    if (notificationEventSource) {
      notificationEventSource.close();
      notificationEventSource = null;
    }
    loginSection.classList.remove("hidden");
    appSection.classList.add("hidden");
    userBar.classList.add("hidden");
    notificationBannerEl.classList.add("hidden");
    return;
  }

  loginSection.classList.add("hidden");
  appSection.classList.remove("hidden");
  userBar.classList.remove("hidden");
  currentHolderEl.textContent = currentHolder;

  if (USE_MOCK) {
    renderGroceries();
    renderShoppingList();
    checkExpirationNotifications(false);
  } else {
    connectNotificationStream();
    loadFromBackend();
  }
}

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = usernameInput.value.trim();
  if (!username) return;

  currentHolder = username;
  localStorage.setItem("grocery_holder", currentHolder);
  updateViewState();
});

logoutBtn.addEventListener("click", () => {
  currentHolder = "";
  localStorage.removeItem("grocery_holder");
  usernameInput.value = "";
  updateViewState();
});

addGroceryForm.addEventListener("submit", handleAddGrocery);

showConsultingBtn.addEventListener("click", () => {
  consultingSection.classList.remove("hidden");
  shoppingSection.classList.add("hidden");
  renderGroceries();
});

showShoppingBtn.addEventListener("click", () => {
  shoppingSection.classList.remove("hidden");
  consultingSection.classList.add("hidden");
  if (!USE_MOCK) {
    loadShoppingListFromBackend();
  } else {
    renderShoppingList();
  }
});

checkNotificationsBtn.addEventListener("click", () => {
  triggerBackendNotificationTest(true);
});

updateViewState();