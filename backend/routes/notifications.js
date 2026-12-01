const express = require("express");
const notificationService = require("../services/notificationService");

const router = express.Router();

// GET /api/notifications/stream?holder=ana  -> push in timp real
router.get("/stream", (req, res) => {
  if (!req.query.holder) return res.status(400).json({ error: "Lipseste ?holder=" });
  notificationService.subscribe(req.query.holder, res);
});

// GET /api/notifications?holder=ana  -> ultimele notificari
router.get("/", (req, res) => {
  if (!req.query.holder) return res.status(400).json({ error: "Lipseste ?holder=" });
  res.json(notificationService.getHistory(req.query.holder));
});

// POST /api/notifications/test?holder=ana  -> pentru demo: verifica acum
router.post("/test", (req, res) => {
  if (!req.query.holder) return res.status(400).json({ error: "Lipseste ?holder=" });
  const n = notificationService.checkAndNotify(req.query.holder);
  res.json(n || { message: `Nimic nu expira curand pentru ${req.query.holder}` });
});

module.exports = router;
