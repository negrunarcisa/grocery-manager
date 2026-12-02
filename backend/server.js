// Punctul de pornire al serverului. Porneste cu: node server.js
const express = require("express");
const cors = require("cors");
const { randomUUID } = require("crypto");
const { db } = require("./db/database");

const groceriesRoutes = require("./routes/groceries");
const shoppingListRoutes = require("./routes/shoppingList");
const notificationsRoutes = require("./routes/notifications");
const { startScheduler } = require("./scheduler/expirationScheduler");

const app = express();
app.use(cors());          // permite frontend-ului sa trimita cereri catre server
app.use(express.json());  // ca serverul sa inteleaga JSON in body

app.get("/", (req, res) => {
  res.send("Serverul Grocery Manager merge!");
});

app.use("/api/groceries", groceriesRoutes);
app.use("/api/shopping-list", shoppingListRoutes);
app.use("/api/notifications", notificationsRoutes);

startScheduler(); // verificarea zilnica a datelor de expirare

const PORT = 8080;
app.post("/api/auth/login", (req, res) => {
  const rawUsername = req.body && req.body.username;
  if (!rawUsername || typeof rawUsername !== "string" || !rawUsername.trim()) {
    return res.status(400).json({ message: "username este obligatoriu" });
  }

  const username = rawUsername.trim();
  let holder = db
    .prepare("SELECT id, username FROM holders WHERE LOWER(username) = LOWER(?)")
    .get(username);

  if (!holder) {
    const newHolder = { id: randomUUID(), username };
    db.prepare("INSERT INTO holders (id, username) VALUES (?, ?)").run(
      newHolder.id,
      newHolder.username
    );
    holder = newHolder;
  }

  return res.status(200).json(holder);
});
app.listen(PORT, () => {
  console.log(`Server pornit pe http://localhost:${PORT}`);
});
