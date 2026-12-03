// Trimite eroarea catre frontend cu codul potrivit (400, 404, 500)
module.exports = function handleError(res, err) {
  if (err && err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: "Eroare pe server" });
};
