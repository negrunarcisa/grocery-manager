// Verificarea zilnica a datelor de expirare, cu libraria node-cron.
const cron = require("node-cron");
const notificationService = require("../services/notificationService");

function startScheduler() {
  // "0 8 * * *" = in fiecare zi la ora 08:00 (minut ora zi luna zi-din-saptamana)
  cron.schedule("0 8 * * *", () => {
    console.log("Verificare zilnica a produselor care expira...");
    notificationService.checkAllHolders();
  });
  console.log("Verificarea zilnica e programata la ora 08:00.");
}

module.exports = { startScheduler };
