/**
 * Karachi wall clock → local Date whose getHours()/getDay() reflect Pakistan calendar.
 */
export function getPakistanWallDate() {
  return new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" }),
  );
}

/**
 * Strip config to dinner timing fields only (avoids any cross-read with lunch keys).
 */
export function pickDinnerScheduleConfig(doc) {
  const o = doc?.toObject?.() ?? doc ?? {};
  return {
    orderClosingHour: o.orderClosingHour,
    nextDinnerDisplayHour: o.nextDinnerDisplayHour,
  };
}

/**
 * Strip config to lunch timing fields only (avoids any cross-read with dinner keys).
 */
export function pickLunchScheduleConfig(doc) {
  const o = doc?.toObject?.() ?? doc ?? {};
  return {
    lunchOrderClosingHour: o.lunchOrderClosingHour,
    nextLunchDisplayHour: o.nextLunchDisplayHour,
  };
}

/**
 * Dinner schedule only — uses existing global dinner fields (never lunch fields).
 */
export function resolveDinnerSchedule(config) {
  const c = config || {};
  let orderClosingHour = Number(c.orderClosingHour);
  let nextDisplayHour = Number(c.nextDinnerDisplayHour);

  if (!Number.isFinite(orderClosingHour)) orderClosingHour = 13;
  if (!Number.isFinite(nextDisplayHour)) nextDisplayHour = 15;

  if (nextDisplayHour <= orderClosingHour) {
    nextDisplayHour = Math.min(orderClosingHour + 2, 23);
  }
  return {
    meal: "dinner",
    orderClosingHour,
    nextDisplayHour,
  };
}

/**
 * Lunch schedule only — independent defaults; never reads dinner hours.
 */
export function resolveLunchSchedule(config) {
  const c = config || {};
  let orderClosingHour = Number(c.lunchOrderClosingHour);
  let nextDisplayHour = Number(c.nextLunchDisplayHour);

  if (!Number.isFinite(orderClosingHour)) orderClosingHour = 11;
  if (!Number.isFinite(nextDisplayHour)) nextDisplayHour = 13;

  if (nextDisplayHour <= orderClosingHour) {
    nextDisplayHour = Math.min(orderClosingHour + 2, 23);
  }
  return {
    meal: "lunch",
    orderClosingHour,
    nextDisplayHour,
  };
}

/**
 * Maps current hour vs this meal's own closing/next window to menu day offset.
 * @returns {{ dayOffset: 0 | 1, mode: string } | { dayOffset: null, mode: "ORDERS_CLOSED_GAP" }}
 */
export function computeServiceDayOffset(currentHour, orderClosingHour, nextDisplayHour) {
  if (currentHour < orderClosingHour) {
    return { dayOffset: 0, mode: "TODAY_MENU" };
  }
  if (currentHour < nextDisplayHour) {
    return { dayOffset: null, mode: "ORDERS_CLOSED_GAP" };
  }
  return { dayOffset: 1, mode: "NEXT_DAY_PREVIEW" };
}

/** Pakistan uses UTC+5 year-round (no DST). */
function instantFromPkWallClock(year, month1to12, day, hour, minute = 0, second = 0) {
  return new Date(
    Date.UTC(year, month1to12 - 1, day, hour - 5, minute, second),
  );
}

/**
 * Pakistan civil date for the menu service day (dayOffset 0 = today in Karachi, 1 = next day).
 * Uses only Asia/Karachi — never local-midnight `setHours`, which broke lunch vs dinner closing times on non-PK servers.
 */
export function getPkServiceCalendarParts(pkNow, dayOffset) {
  const ymd0 = pkNow.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  const [y0, m0, d0] = ymd0.split("-").map(Number);
  const noonPkUtcMs = Date.UTC(y0, m0 - 1, d0, 7, 0, 0, 0);
  const shifted = new Date(noonPkUtcMs + dayOffset * 86400000);
  const ymd = shifted.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  const [y, mo, d] = ymd.split("-").map(Number);
  const weekdayIndex = new Date(Date.UTC(y, mo - 1, d, 12, 0, 0)).getUTCDay();
  const formattedDate = shifted.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Karachi",
  });
  return { y, mo, d, weekdayIndex, formattedDate };
}

/**
 * Service-day label + order-close instant (ISO) in Pakistan wall time.
 * @param {Date} pkNow from getPakistanWallDate()
 * @param {0|1} dayOffset
 * @param {number} closingHour 0–23 Pakistan local
 */
export function computeServiceDeliveryMeta(pkNow, dayOffset, closingHour) {
  const { y, mo, d, formattedDate } = getPkServiceCalendarParts(pkNow, dayOffset);
  const closingAt = instantFromPkWallClock(y, mo, d, closingHour, 0, 0);
  return {
    formattedDate,
    closingAtIso: closingAt.toISOString(),
  };
}
