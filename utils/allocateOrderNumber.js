import counterModel from "../models/counterModel.js";

const COUNTER_ID = "globalOrderNumber";

/**
 * Atomically allocates the next global display order number (ORD-1, ORD-2, …).
 */
export async function allocateOrderNumber() {
  const doc = await counterModel.findOneAndUpdate(
    { _id: COUNTER_ID },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `ORD-${doc.seq}`;
}
