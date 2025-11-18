export const getNextCashoutDate = (type) => {
  const now = new Date();
  switch (type) {
    case "daily":
      return new Date(now.setDate(now.getDate() + 1));
    case "weekly":
      return new Date(now.setDate(now.getDate() + 7));
    case "monthly":
      return new Date(now.setMonth(now.getMonth() + 1));
  
    default:
      return now;
  }
};

export const getCloseDate = (type) => {
  const now = new Date();
  switch (type) {
    case "daily":
      return new Date(now.setDate(now.getDate() + 1));
    case "weekly":
      return new Date(now.setDate(now.getDate() + 7));
    case "monthly":
      return new Date(now.setMonth(now.getMonth() + 1));
 
    default:
      return now;
  }
};

export const rollDiceForWinner = (participants) => {
  const eligible = participants.filter((p) => !p.hasReceived);
  if (eligible.length === 0) return null;
  const randomIndex = Math.floor(Math.random() * eligible.length);
  return eligible[randomIndex];
};
