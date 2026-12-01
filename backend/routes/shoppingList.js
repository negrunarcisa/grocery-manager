const express = require("express");
const groceryService = require("../services/groceryService");
const handleError = require("./handleError");

const router = express.Router();

// GET /api/shopping-list?holder=ana  -> ce trebuie cumparat
router.get("/", (req, res) => {
  if (!req.query.holder) return res.status(400).json({ error: "Lipseste ?holder=" });
  res.json(groceryService.getShoppingList(req.query.holder));
});

// DELETE /api/shopping-list/:id  -> butonul "Remove"
router.delete("/:id", (req, res) => {
  try {
    groceryService.dismissSuggestion(req.params.id);
    res.status(204).end();
  } catch (err) {
    handleError(res, err);
  }
});

module.exports = router;
