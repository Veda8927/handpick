import { describe, expect, it } from "vitest";
import {
  buildLocalDateTime,
  generateTimeSlots,
  isoDayOfWeek,
  parseDateYMD,
} from "./scheduling";

describe("scheduling date helpers", () => {
  it("computes ISO weekdays from UTC calendar dates", () => {
    // 2026-04-13 is a Monday. This must not depend on the server timezone.
    expect(isoDayOfWeek(parseDateYMD("2026-04-13"))).toBe(0);
  });

  it("rejects nonexistent Denver spring-forward times", () => {
    expect(buildLocalDateTime("2026-03-08", "02:30")).toBeNull();
  });
});

describe("generateTimeSlots", () => {
  it("does not offer invalid DST spring-forward slots", () => {
    const slots = generateTimeSlots({
      date: "2026-03-08",
      serviceDurationMins: 30,
      basePrice: 50,
      weeklyHours: [
        {
          day_of_week: 6,
          shift_index: 0,
          open_at: "01:30",
          close_at: "03:30",
          pricing_rule_id: null,
        },
      ],
      exceptions: [],
      pricingRules: {},
      existingBookings: [],
      now: new Date("2026-03-01T00:00:00Z"),
    });

    expect(slots.map((slot) => `${slot.localHour}:${slot.localMinute}`)).toEqual([
      "1:30",
      "3:0",
    ]);
  });
});
