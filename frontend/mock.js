function daysFromToday(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().split("T")[0];
}

const INITIAL_MOCK_GROCERIES = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    name: "Lapte",
    historicQuantity: 5,
    availableQuantity: 1,
    expirationDate: daysFromToday(1), // expiră mâine -> declanșează alertă/notificare
    holderUsername: "ana",
    suggestionDismissed: false
  },
  {
    id: "22222222-2222-2222-2222-222222222222",
    name: "Iaurt grecesc",
    historicQuantity: 3,
    availableQuantity: 0,
    expirationDate: daysFromToday(7), // cantitate 0 -> intră în shopping list
    holderUsername: "ana",
    suggestionDismissed: false
  },
  {
    id: "33333333-3333-3333-3333-333333333333",
    name: "Pâine",
    historicQuantity: 4,
    availableQuantity: 1,
    expirationDate: daysFromToday(-1), // expirat -> declanșează alertă/notificare + shopping list
    holderUsername: "ana",
    suggestionDismissed: false
  },
  {
    id: "44444444-4444-4444-4444-444444444444",
    name: "Orez",
    historicQuantity: 2,
    availableQuantity: 2,
    expirationDate: daysFromToday(60),
    holderUsername: "ana",
    suggestionDismissed: false
  }
];