const express = require("express");
const groceryService = require("../services/groceryService");
const handleError = require("./handleError");

const router = express.Router();

// GET /api/groceries?holder=ana  -> produsele holder-ului
router.get("/", (req, res) => {
  if (!req.query.holder) return res.status(400).json({ error: "Lipseste ?holder=" });
  res.json(groceryService.getGroceries(req.query.holder));
});

// POST /api/groceries  -> adauga produs
// body: { "name": "Lapte", "availableQuantity": 2, "expirationDate": "2026-12-10", "holderUsername": "ana" }
router.post("/", (req, res) => {
  try {
    res.status(201).json(groceryService.addGrocery(req.body || {}));
  } catch (err) {
    handleError(res, err);
  }
});

// PATCH /api/groceries/:id/use  -> butonul "Mark as used"
router.patch("/:id/use", (req, res) => {
  try {
    res.json(groceryService.markAsUsed(req.params.id));
  } catch (err) {
    handleError(res, err);
  }
});

module.exports = router;
