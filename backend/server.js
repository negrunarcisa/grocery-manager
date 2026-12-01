// Punctul de pornire al serverului. Porneste cu: node server.js
const express = require("express");
const cors = require("cors");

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
app.listen(PORT, () => {
  console.log(`Server pornit pe http://localhost:${PORT}`);
});
