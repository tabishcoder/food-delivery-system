/**
 * @param {{ deliveryTime?: string, deliveryTimeDinner?: string, deliveryTimeLunch?: string }} area
 * @param {"lunch" | "dinner"} meal
 */
export function getDeliveryClockForMeal(area, meal) {
  const a = area?.toObject?.() ?? area ?? {};
  if (meal === "lunch") {
    const t =
      typeof a.deliveryTimeLunch === "string" && a.deliveryTimeLunch.trim();
    if (t) return a.deliveryTimeLunch.trim();
    return typeof a.deliveryTime === "string" ? a.deliveryTime.trim() : "";
  }
  const d =
    typeof a.deliveryTimeDinner === "string" && a.deliveryTimeDinner.trim();
  if (d) return a.deliveryTimeDinner.trim();
  return typeof a.deliveryTime === "string" ? a.deliveryTime.trim() : "";
}
