import { describe, expect, it, vi } from "vitest";
import { isStaleBuildError, reloadForNewBuild } from "../stale-build";

function memory() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

describe("stale build", () => {
  it("knows a failed chunk import from other errors", () => {
    expect(
      isStaleBuildError(
        new TypeError(
          "Failed to fetch dynamically imported module: https://x/assets/lib-DVcqwrRq.js",
        ),
      ),
    ).toBe(true);
    expect(
      isStaleBuildError(new TypeError("Importing a module script failed.")),
    ).toBe(true);
    expect(
      isStaleBuildError(new Error("Cannot read properties of undefined")),
    ).toBe(false);
    expect(isStaleBuildError(undefined)).toBe(false);
  });

  it("reloads once, not again within half a minute, then again later", () => {
    const storage = memory();
    const reload = vi.fn();
    expect(reloadForNewBuild(1_000_000, storage, reload)).toBe(true);
    expect(reloadForNewBuild(1_010_000, storage, reload)).toBe(false);
    expect(reloadForNewBuild(1_040_000, storage, reload)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
