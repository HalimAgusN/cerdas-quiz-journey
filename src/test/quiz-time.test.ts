import { describe, expect, it } from "vitest";

import { quizMinutes } from "@/lib/queries";

describe("quiz time", () => {
  it("gives at least 1 minute per question", () => {
    expect(quizMinutes(10, 40)).toBe(40);
  });

  it("keeps a longer time the admin set", () => {
    expect(quizMinutes(60, 40)).toBe(60);
  });
});
