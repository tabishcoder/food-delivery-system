import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AGENT_DEBUG_LOG = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "debug-c737a2.log",
);

/**
 * Pakistan (Asia/Karachi) wall-clock hour/minute/second for an instant.
 * Never use `new Date(localeString)` + getHours() — that parses in the server TZ and breaks scheduling.
 */
export function getPakistanWallClockHMS(instant = new Date()) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = dtf.formatToParts(instant);
  const n = (t) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { hour: n("hour"), minute: n("minute"), second: n("second") };
}

/** Real UTC instant “now”; pair with {@link getPakistanWallClockHMS} for PK wall time. */
export function getPakistanWallDate() {
  return new Date();
}

/** Minimum gap after close before next-day preview can open (same PK day). */
export const MIN_PREVIEW_GAP_MINUTES = 15;

function clampMinute(m) {
  const n = Number(m);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(59, Math.floor(n)));
}

function clampHour(h) {
  const n = Number(h);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(23, Math.floor(n)));
}

/**
 * Strip config to dinner timing fields only (avoids any cross-read with lunch keys).
 */
export function pickDinnerScheduleConfig(doc) {
  const o = doc?.toObject?.() ?? doc ?? {};
  return {
    orderClosingHour: o.orderClosingHour,
    orderClosingMinute: o.orderClosingMinute,
    nextDinnerDisplayHour: o.nextDinnerDisplayHour,
    nextDinnerDisplayMinute: o.nextDinnerDisplayMinute,
  };
}

/**
 * Strip config to lunch timing fields only (avoids any cross-read with dinner keys).
 */
export function pickLunchScheduleConfig(doc) {
  const o = doc?.toObject?.() ?? doc ?? {};
  return {
    lunchOrderClosingHour: o.lunchOrderClosingHour,
    lunchOrderClosingMinute: o.lunchOrderClosingMinute,
    nextLunchDisplayHour: o.nextLunchDisplayHour,
    nextLunchDisplayMinute: o.nextLunchDisplayMinute,
  };
}

/**
 * Dinner schedule only — uses existing global dinner fields (never lunch fields).
 * @param {boolean} previewOpensSameDay - When false, preview time is on the **next** PK calendar day.
 */
export function resolveDinnerSchedule(config, previewOpensSameDay = true) {
  const c = config || {};
  let orderClosingHour = Number.isFinite(Number(c.orderClosingHour))
    ? Number(c.orderClosingHour)
    : 13;
  let orderClosingMinute = Number.isFinite(Number(c.orderClosingMinute))
    ? Number(c.orderClosingMinute)
    : 0;
  let nextDisplayHour = Number.isFinite(Number(c.nextDinnerDisplayHour))
    ? Number(c.nextDinnerDisplayHour)
    : 15;
  let nextDisplayMinute = Number.isFinite(Number(c.nextDinnerDisplayMinute))
    ? Number(c.nextDinnerDisplayMinute)
    : 0;
  orderClosingHour = clampHour(orderClosingHour);
  orderClosingMinute = clampMinute(orderClosingMinute);
  nextDisplayHour = clampHour(nextDisplayHour);
  nextDisplayMinute = clampMinute(nextDisplayMinute);

  if (previewOpensSameDay !== false) {
    const closeT = orderClosingHour * 60 + orderClosingMinute;
    let openT = nextDisplayHour * 60 + nextDisplayMinute;
    if (openT <= closeT) {
      openT = closeT + MIN_PREVIEW_GAP_MINUTES;
      if (openT >= 24 * 60) {
        openT = 24 * 60 - 1;
      }
      nextDisplayHour = Math.floor(openT / 60);
      nextDisplayMinute = openT % 60;
    }
  }
  return {
    meal: "dinner",
    orderClosingHour,
    orderClosingMinute,
    nextDisplayHour,
    nextDisplayMinute,
  };
}

/**
 * Lunch schedule only — independent defaults; never reads dinner hours.
 */
export function resolveLunchSchedule(config, previewOpensSameDay = true) {
  const c = config || {};
  let orderClosingHour = Number.isFinite(Number(c.lunchOrderClosingHour))
    ? Number(c.lunchOrderClosingHour)
    : 11;
  let orderClosingMinute = Number.isFinite(Number(c.lunchOrderClosingMinute))
    ? Number(c.lunchOrderClosingMinute)
    : 0;
  let nextDisplayHour = Number.isFinite(Number(c.nextLunchDisplayHour))
    ? Number(c.nextLunchDisplayHour)
    : 13;
  let nextDisplayMinute = Number.isFinite(Number(c.nextLunchDisplayMinute))
    ? Number(c.nextLunchDisplayMinute)
    : 0;
  orderClosingHour = clampHour(orderClosingHour);
  orderClosingMinute = clampMinute(orderClosingMinute);
  nextDisplayHour = clampHour(nextDisplayHour);
  nextDisplayMinute = clampMinute(nextDisplayMinute);

  if (previewOpensSameDay !== false) {
    const closeT = orderClosingHour * 60 + orderClosingMinute;
    let openT = nextDisplayHour * 60 + nextDisplayMinute;
    if (openT <= closeT) {
      openT = closeT + MIN_PREVIEW_GAP_MINUTES;
      if (openT >= 24 * 60) {
        openT = 24 * 60 - 1;
      }
      nextDisplayHour = Math.floor(openT / 60);
      nextDisplayMinute = openT % 60;
    }
  }
  return {
    meal: "lunch",
    orderClosingHour,
    orderClosingMinute,
    nextDisplayHour,
    nextDisplayMinute,
  };
}

/**
 * Maps current hour vs this meal's own closing/next window to menu day offset (hour granularity; prefer computeServiceDayOffsetFromInstant).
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

/**
 * Full service window using Pakistan wall time (minute precision).
 * @param {boolean} previewOpensSameDay - If true (default), next display is **later the same PK day** after close. If false, preview opens on the **next PK calendar day** at that clock time.
 */
export function computeServiceDayOffsetFromInstant(
  instant,
  orderClosingHour,
  orderClosingMinute,
  nextDisplayHour,
  nextDisplayMinute,
  previewOpensSameDay,
) {
  const closeH = clampHour(orderClosingHour);
  const closeM = clampMinute(orderClosingMinute);
  const openH = clampHour(nextDisplayHour);
  const openM = clampMinute(nextDisplayMinute);

  let result;
  let dbg = {};

  if (previewOpensSameDay !== false) {
    const { y, mo, d } = getPkServiceCalendarParts(instant, 0);
    const nowMs = instant.getTime();
    const closeMs = instantFromPkWallClock(y, mo, d, closeH, closeM, 0).getTime();
    const openMs = instantFromPkWallClock(y, mo, d, openH, openM, 0).getTime();

    if (nowMs < closeMs) {
      result = { dayOffset: 0, mode: "TODAY_MENU" };
    } else if (nowMs < openMs) {
      result = { dayOffset: null, mode: "ORDERS_CLOSED_GAP" };
    } else {
      result = { dayOffset: 1, mode: "NEXT_DAY_PREVIEW" };
    }
    dbg = { branch: "previewOpensSameDay", nowMs, closeMs, openMs, y, mo, d };
  } else {
    const { y, mo, d } = getPkServiceCalendarParts(instant, 0);
    const { y: y1, mo: m1, d: d1 } = getPkServiceCalendarParts(instant, 1);
    const nowMs = instant.getTime();
    const closeTodayMs = instantFromPkWallClock(y, mo, d, closeH, closeM, 0).getTime();
    const openNextDayMs = instantFromPkWallClock(y1, m1, d1, openH, openM, 0).getTime();

    if (nowMs < closeTodayMs) {
      result = { dayOffset: 0, mode: "TODAY_MENU" };
    } else if (nowMs < openNextDayMs) {
      result = { dayOffset: null, mode: "ORDERS_CLOSED_GAP" };
    } else {
      result = { dayOffset: 1, mode: "NEXT_DAY_PREVIEW" };
    }
    dbg = {
      branch: "previewOpensNextPkDay",
      nowMs,
      closeTodayMs,
      openNextDayMs,
      y,
      mo,
      d,
      y1,
      m1,
      d1,
    };
  }

  // #region agent log
  try {
    fs.appendFileSync(
      AGENT_DEBUG_LOG,
      JSON.stringify({
        sessionId: "c737a2",
        runId: "pre-fix",
        hypothesisId: "H1-H5",
        location: "mealSchedule.js:computeServiceDayOffsetFromInstant",
        message: "service window",
        data: {
          ...dbg,
          previewOpensSameDayArg: previewOpensSameDay,
          closeH,
          closeM,
          openH,
          openM,
          mode: result.mode,
          dayOffset: result.dayOffset,
        },
        timestamp: Date.now(),
      }) + "\n",
    );
  } catch (_) {}
  // #endregion

  return result;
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
export function getPkServiceCalendarParts(instant, dayOffset) {
  const ymd0 = instant.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  const [y0, m0, d0] = ymd0.split("-").map(Number);
  const noonPkUtcMs = Date.UTC(y0, m0 - 1, d0, 7, 0, 0, 0);
  const shifted = new Date(noonPkUtcMs + dayOffset * 86400000);
  const serviceDateKey = shifted.toLocaleDateString("en-CA", {
    timeZone: "Asia/Karachi",
  });
  const [y, mo, d] = serviceDateKey.split("-").map(Number);
  const weekdayIndex = new Date(Date.UTC(y, mo - 1, d, 12, 0, 0)).getUTCDay();
  const formattedDate = shifted.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Karachi",
  });
  return { y, mo, d, weekdayIndex, formattedDate, serviceDateKey };
}

/**
 * Service-day label + order-close instant (ISO) in Pakistan wall time.
 * @param {Date} instant UTC instant (e.g. new Date()); calendar math uses Asia/Karachi via toLocaleDateString
 * @param {0|1} dayOffset
 * @param {number} closingHour 0–23 Pakistan local
 * @param {number} closingMinute 0–59 Pakistan local
 */
export function computeServiceDeliveryMeta(
  instant,
  dayOffset,
  closingHour,
  closingMinute = 0,
) {
  const { y, mo, d, formattedDate, serviceDateKey } = getPkServiceCalendarParts(
    instant,
    dayOffset,
  );
  const ch = clampHour(closingHour);
  const cm = clampMinute(closingMinute);
  const closingAt = instantFromPkWallClock(y, mo, d, ch, cm, 0);
  return {
    formattedDate,
    serviceDateKey,
    closingAtIso: closingAt.toISOString(),
  };
}
