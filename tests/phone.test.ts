import { describe, expect, it } from "vitest";
import { toWhatsAppNumber } from "@/lib/phone";

describe("toWhatsAppNumber", () => {
  it.each([
    ["08012345678", "2348012345678"],
    ["0801 234 5678", "2348012345678"],
    ["+234 801 234 5678", "2348012345678"],
    ["234-801-234-5678", "2348012345678"],
    ["2348012345678", "2348012345678"],
    ["+44 7700 900123", "447700900123"],
  ])("%s -> %s", (input, expected) => {
    expect(toWhatsAppNumber(input)).toBe(expected);
  });
});
