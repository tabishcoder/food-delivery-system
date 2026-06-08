import counterModel from "../models/counterModel.js";

function counterIdForDay(serviceDateKey) {
  return `orderDay:${serviceDateKey}`;
}

/**
 * Atomically allocates the next display order number for a Pakistan service day (ORD-1, ORD-2, …).
 * Sequence resets each calendar service date (same semantics as order deliveryDate).
 *
 * @param {string} serviceDateKey — YYYY-MM-DD (Asia/Karachi service day)
 */
export async function allocateOrderNumber(serviceDateKey) {
  const doc = await counterModel.findOneAndUpdate(
    { _id: counterIdForDay(serviceDateKey) },
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );
  return `ORD-${doc.seq}`;
}
