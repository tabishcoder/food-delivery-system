import mongoose from "mongoose";
import orderModel from "../models/orderModel.js";

export const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URL);
  console.log("DB Connected");
  await orderModel.syncIndexes();
  try {
    await orderModel.collection.dropIndex("orderNumber_1");
  } catch (e) {
    const msg = String(e?.message ?? "");
    if (!/not found|does not exist|namespace not found/i.test(msg)) {
      console.warn("Could not drop legacy orderNumber_1 index:", msg);
    }
  }

  // #region agent log
  try {
    const idx = await orderModel.collection.indexes();
    fetch("http://127.0.0.1:7522/ingest/cde3bf43-46fc-41c1-8ad8-9fdafce003c7", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "724ba9",
      },
      body: JSON.stringify({
        sessionId: "724ba9",
        runId: "post-fix",
        hypothesisId: "H1",
        location: "db.js:afterSyncIndexes",
        message: "orders collection index names after syncIndexes",
        data: {
          indexNames: idx.map((i) => i.name),
          orderNumberSingleFieldIndexes: idx.filter(
            (i) => i.key && Object.keys(i.key).length === 1 && i.key.orderNumber != null,
          ),
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
  } catch (_) {}
  // #endregion
};
