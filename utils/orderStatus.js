// utils/orderStatus.js

export const ORDER_STATUSES = ["placed", "approved", "delivered", "rejected"];

export const STATUS_TRANSITIONS = {
  // Allow jumping straight to delivered if you don't need an intermediate "approved" step
  placed: ["approved", "delivered", "rejected"],
  approved: ["delivered", "rejected"],
  delivered: [],
  rejected: [],
};

export const isValidTransition = (from, to) => {
  return STATUS_TRANSITIONS[from]?.includes(to);
};
