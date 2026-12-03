// Trimite notificari "push" catre holder.
// Cum ajung in browser:
//  1) Push in timp real (Server-Sent Events): frontend-ul deschide
//     new EventSource("http://localhost:8080/api/notifications/stream?holder=ana")
//     si primeste imediat fiecare notificare (eveniment "grocery-alert").
//  2) Varianta de rezerva: GET /api/notifications?holder=ana -> ultimele notificari.
const groceryService = require("./groceryService");

const subscribers = {}; // holder -> lista de conexiuni deschise
const history = {};     // holder -> ultimele notificari

function subscribe(holder, res) {
  const key = holder.toLowerCase();
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.write(": conectat\n\n");
  (subscribers[key] ||= []).push(res);
  res.on("close", () => {
    subscribers[key] = subscribers[key].filter((r) => r !== res);
  });
}

function describe(expirationDate) {
  const days = groceryService.daysUntil(expirationDate);
  if (days < -1) return `a expirat acum ${-days} zile`;
  if (days === -1) return "a expirat ieri";
  if (days === 0) return "expira azi";
  if (days === 1) return "expira maine";
  return `expira in ${days} zile`;
}

function send(notification) {
  const key = notification.holderUsername.toLowerCase();
  const list = (history[key] ||= []);
  list.unshift(notification);      // cele mai noi primele
  if (list.length > 20) list.pop();

  console.log(`NOTIFICARE pentru ${notification.holderUsername}: ${notification.message}`);
  for (const res of subscribers[key] || []) {
    res.write(`event: grocery-alert\ndata: ${JSON.stringify(notification)}\n\n`);
  }
}

// Verifica produsele unui holder si trimite notificare daca ceva expira
function checkAndNotify(holder) {
  const expiring = groceryService.getExpiringItems(holder);
  if (expiring.length === 0) return null;

  const notification = {
    holderUsername: holder,
    title: `Produse care expira (${expiring.length})`,
    message: expiring.map((i) => `${i.name} – ${describe(i.expirationDate)}`).join("; "),
    createdAt: new Date().toISOString(),
  };
  send(notification);
  return notification;
}

function checkAllHolders() {
  for (const holder of groceryService.getAllHolders()) checkAndNotify(holder);
}

function getHistory(holder) {
  return history[holder.toLowerCase()] || [];
}

module.exports = { subscribe, checkAndNotify, checkAllHolders, getHistory };
