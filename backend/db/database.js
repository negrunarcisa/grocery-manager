const path = require("path");
const { randomUUID } = require("crypto");
const Database = require("better-sqlite3");

const dbPath = path.join(__dirname, "..", "freshkeepers.db");
const db = new Database(dbPath);

function dateFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const z = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${z}`;
}

db.exec(`
  CREATE TABLE IF NOT EXISTS holders (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS groceries (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    historicQuantity INTEGER NOT NULL,
    availableQuantity INTEGER NOT NULL,
    expirationDate TEXT NOT NULL,
    holderUsername TEXT NOT NULL,
    suggestionDismissed INTEGER NOT NULL DEFAULT 0
  );
`);

function seedIfEmpty() {
  const insertHolder = db.prepare(
    "INSERT OR IGNORE INTO holders (id, username) VALUES (?, ?)"
  );
  insertHolder.run(randomUUID(), "ana");
  insertHolder.run(randomUUID(), "maria");

  const countRow = db.prepare("SELECT COUNT(*) AS cnt FROM groceries").get();
  if (countRow.cnt > 0) return;

  const insertItem = db.prepare(`
    INSERT INTO groceries (
      id, name, historicQuantity, availableQuantity,
      expirationDate, holderUsername, suggestionDismissed
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const seedItems = [
    ["Lapte", 2, 1, 1, "ana"],
    ["Oua", 10, 6, 10, "ana"],
    ["Iaurt", 4, 2, -2, "ana"],
    ["Paine", 1, 0, 2, "ana"],
    ["Branza", 1, 1, 20, "ana"],
    ["Rosii", 5, 3, 0, "maria"],
    ["Unt", 2, 0, 30, "maria"],
  ];

  for (const [name, hist, avail, daysUntilExpiry, holder] of seedItems) {
    insertItem.run(
      randomUUID(),
      name,
      hist,
      avail,
      dateFromToday(daysUntilExpiry),
      holder,
      0
    );
  }
}

seedIfEmpty();

module.exports = { db, dateFromToday };