import { describe, expect, it } from "vitest";
import { PACKS, ROUTER_PACK_ID } from "@/core/packs";
import { allPackSummaries, reviewStatuses, specialtyBots } from "./packs";

describe("specialtyBots", () => {
  it("lists only specialties that have a bot, with the router serving primary care", () => {
    const bots = specialtyBots();
    const primary = bots.find((b) => b.specialty.id === "primary-care");
    expect(primary?.pack.id).toBe(ROUTER_PACK_ID);
    for (const { specialty, pack } of bots) {
      expect(PACKS).toContain(pack);
      if (pack.id !== ROUTER_PACK_ID) expect(pack.specialty).toBe(specialty.id);
    }
  });

  it("skips specialties with no pack", () => {
    const onlyRouter = PACKS.filter((p) => p.id === ROUTER_PACK_ID);
    expect(specialtyBots(onlyRouter).map((b) => b.specialty.id)).toEqual(["primary-care"]);
  });
});

describe("reviewStatuses", () => {
  it("returns each status once", () => {
    const statuses = reviewStatuses(allPackSummaries());
    expect(new Set(statuses).size).toBe(statuses.length);
  });
});
