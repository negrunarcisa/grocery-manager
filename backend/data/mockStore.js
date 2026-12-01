// TEMPORAR: "baza de date" tinuta in memorie, ca sa poti lucra fara codul Persoanei 1.
// La integrare, functiile de aici se inlocuiesc cu cele care citesc/scriu in baza de date reala.
const { randomUUID } = require("crypto");

// Data de azi + un numar de zile, in format "AAAA-LL-ZZ"
function dateFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const z = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${z}`;
}

function item(name, historicQuantity, availableQuantity, daysUntilExpiry, holderUsername) {
  return {
    id: randomUUID(),
    name,
    historicQuantity,                          // cat a avut in total
    availableQuantity,                         // cat mai are acum
    expirationDate: dateFromToday(daysUntilExpiry),
    holderUsername,
    suggestionDismissed: false,                // true = scos din lista de cumparaturi
  };
}

const items = [
  item("Lapte",  2, 1,  1, "ana"),    // expira maine
  item("Oua",   10, 6, 10, "ana"),    // ok
  item("Iaurt",  4, 2, -2, "ana"),    // expirat
  item("Paine",  1, 0,  2, "ana"),    // cantitate 0
  item("Branza", 1, 1, 20, "ana"),    // ok
  item("Rosii",  5, 3,  0, "maria"),  // expira azi
  item("Unt",    2, 0, 30, "maria"),  // cantitate 0
];

function findAll() {
  return items;
}

function findByHolder(holder) {
  return items.filter((i) => i.holderUsername.toLowerCase() === holder.toLowerCase());
}

function findById(id) {
  return items.find((i) => i.id === id);
}

function save(newItem) {
  newItem.id = randomUUID();
  items.push(newItem);
  return newItem;
}

module.exports = { findAll, findByHolder, findById, save, dateFromToday };
