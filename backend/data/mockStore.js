const { randomUUID } = require("crypto");
const { db, dateFromToday } = require("../db/database");

function mapRow(row) {
  if (!row) return undefined;
  return {
    id: row.id,
    name: row.name,
    historicQuantity: Number(row.historicQuantity),
    availableQuantity: Number(row.availableQuantity),
    expirationDate: row.expirationDate,
    holderUsername: row.holderUsername,
    suggestionDismissed: Boolean(row.suggestionDismissed),
  };
}

function findAll() {
  const rows = db.prepare("SELECT * FROM groceries").all();
  return rows.map(mapRow);
}

function findByHolder(holder) {
  if (!holder) return [];
  const rows = db
    .prepare("SELECT * FROM groceries WHERE LOWER(holderUsername) = LOWER(?)")
    .all(String(holder));
  return rows.map(mapRow);
}

function findById(id) {
  const row = db.prepare("SELECT * FROM groceries WHERE id = ?").get(id);
  return mapRow(row);
}

function save(newItem) {
  const id = newItem.id || randomUUID();
  const itemToSave = {
    id,
    name: newItem.name,
    historicQuantity: Number(newItem.historicQuantity) || 0,
    availableQuantity: Number(newItem.availableQuantity) || 0,
    expirationDate: newItem.expirationDate,
    holderUsername: newItem.holderUsername,
    suggestionDismissed: Boolean(newItem.suggestionDismissed),
  };

  db.prepare(`
    INSERT INTO groceries (
      id, name, historicQuantity, availableQuantity,
      expirationDate, holderUsername, suggestionDismissed
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    itemToSave.id,
    itemToSave.name,
    itemToSave.historicQuantity,
    itemToSave.availableQuantity,
    itemToSave.expirationDate,
    itemToSave.holderUsername,
    itemToSave.suggestionDismissed ? 1 : 0
  );

  return findById(id);
}

function update(item) {
  const updated = {
    id: item.id,
    name: item.name,
    historicQuantity: Number(item.historicQuantity) || 0,
    availableQuantity: Number(item.availableQuantity) || 0,
    expirationDate: item.expirationDate,
    holderUsername: item.holderUsername,
    suggestionDismissed: Boolean(item.suggestionDismissed),
  };

  db.prepare(`
    UPDATE groceries
    SET name = ?,
        historicQuantity = ?,
        availableQuantity = ?,
        expirationDate = ?,
        holderUsername = ?,
        suggestionDismissed = ?
    WHERE id = ?
  `).run(
    updated.name,
    updated.historicQuantity,
    updated.availableQuantity,
    updated.expirationDate,
    updated.holderUsername,
    updated.suggestionDismissed ? 1 : 0,
    updated.id
  );

  return findById(updated.id);
}

module.exports = {
  findAll,
  findByHolder,
  findById,
  save,
  update,
  dateFromToday,
};