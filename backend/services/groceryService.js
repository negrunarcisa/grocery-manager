// Toata logica pentru produse si pentru lista de cumparaturi.
const store = require("../data/mockStore");

const EXPIRING_DAYS = 3; // cate zile inainte de expirare consideram ca "expira curand"

// Cate zile mai sunt pana la expirare (negativ = a expirat deja)
function daysUntil(expirationDate) {
  const today = new Date(store.dateFromToday(0));
  const exp = new Date(expirationDate);
  return Math.round((exp - today) / (1000 * 60 * 60 * 24));
}

function isExpired(item) {
  return daysUntil(item.expirationDate) < 0;
}

function isExpiringSoon(item) {
  const days = daysUntil(item.expirationDate);
  return days >= 0 && days <= EXPIRING_DAYS;
}

function needsToBuy(item) {
  return isExpired(item) || isExpiringSoon(item) || item.availableQuantity === 0;
}

function sortByDate(list) {
  return [...list].sort((a, b) => a.expirationDate.localeCompare(b.expirationDate));
}

// ---------- Consulting interface ----------

function getGroceries(holder) {
  return sortByDate(store.findByHolder(holder));
}

function addGrocery(data) {
  if (!data.name) throw { status: 400, message: "name este obligatoriu" };
  if (!data.holderUsername) throw { status: 400, message: "holderUsername este obligatoriu" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.expirationDate || ""))
    throw { status: 400, message: "expirationDate este obligatoriu, format AAAA-LL-ZZ (ex: 2026-12-31)" };

  const available = Number(data.availableQuantity) || 0;
  if (available < 0) throw { status: 400, message: "availableQuantity nu poate fi negativ" };

  return store.save({
    name: data.name,
    // cantitatea istorica e cel putin cat ai acum
    historicQuantity: Math.max(Number(data.historicQuantity) || 0, available),
    availableQuantity: available,
    expirationDate: data.expirationDate,
    holderUsername: data.holderUsername,
    suggestionDismissed: false,
  });
}

// "Mark as used": scade cantitatea cu 1 (nu coboara sub 0)
function markAsUsed(id) {
  const item = store.findById(id);
  if (!item) throw { status: 404, message: "Produsul nu exista: " + id };
  if (item.availableQuantity > 0) item.availableQuantity -= 1;
  // daca s-a terminat, il readucem in lista de cumparaturi
  if (item.availableQuantity === 0) item.suggestionDismissed = false;
  store.update(item);
  return item;
}

// ---------- Shopping list interface ----------

// Expirate, care expira in urmatoarele 3 zile sau cu cantitate 0 – si neeliminate
function getShoppingList(holder) {
  return sortByDate(
    store.findByHolder(holder).filter((i) => !i.suggestionDismissed && needsToBuy(i))
  );
}

// Butonul "Remove"
function dismissSuggestion(id) {
  const item = store.findById(id);
  if (!item) throw { status: 404, message: "Produsul nu exista: " + id };
  item.suggestionDismissed = true;
  store.update(item);
  return item;
}

// ---------- pentru notificari ----------

// Produse inca in casa (cantitate > 0) care au expirat sau expira curand
function getExpiringItems(holder) {
  return store
    .findByHolder(holder)
    .filter((i) => i.availableQuantity > 0 && (isExpired(i) || isExpiringSoon(i)));
}

function getAllHolders() {
  return [...new Set(store.findAll().map((i) => i.holderUsername))];
}

module.exports = {
  getGroceries, addGrocery, markAsUsed,
  getShoppingList, dismissSuggestion,
  getExpiringItems, getAllHolders, daysUntil,
};
