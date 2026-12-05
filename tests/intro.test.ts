/**
 * The opening intro's boot script: plays once per session, never with reduced motion or when printing,
 * and never breaks the page if storage is unavailable.
 */
import { describe, expect, it } from "vitest";
import { INTRO_BOOT_SCRIPT, INTRO_DURATION_MS, INTRO_STORAGE_KEY } from "@/lib/intro";

function run({
  reduced = false,
  print = false,
  storage = new Map<string, string>(),
  storageThrows = false,
}: { reduced?: boolean; print?: boolean; storage?: Map<string, string>; storageThrows?: boolean } = {}) {
  const attrs: Record<string, string> = {};
  const document = { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } };
  const sessionStorage = {
    getItem: (k: string) => {
      if (storageThrows) throw new Error("SecurityError");
      return storage.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (storageThrows) throw new Error("SecurityError");
      storage.set(k, v);
    },
  };
  const window = {
    matchMedia: (q: string) => ({ matches: (q.includes("reduce") && reduced) || (q === "print" && print) }),
    get sessionStorage() {
      return sessionStorage;
    },
  };
  new Function("window", "document", INTRO_BOOT_SCRIPT)(window, document);
  return { intro: attrs["data-intro"] ?? null, storage };
}

describe("intro boot script", () => {
  it("plays on the first visit of a session and remembers it", () => {
    const first = run();
    expect(first.intro).toBe("play");
    expect(first.storage.get(INTRO_STORAGE_KEY)).toBe("1");
  });

  it("does not play again in the same session", () => {
    const storage = new Map([[INTRO_STORAGE_KEY, "1"]]);
    expect(run({ storage }).intro).toBeNull();
  });

  it("never plays when the visitor prefers reduced motion", () => {
    const r = run({ reduced: true });
    expect(r.intro).toBeNull();
    expect(r.storage.size).toBe(0);
  });

  it("never plays when printing", () => {
    expect(run({ print: true }).intro).toBeNull();
  });

  it("fails safe (no intro, no error) when storage is blocked", () => {
    expect(() => run({ storageThrows: true })).not.toThrow();
    expect(run({ storageThrows: true }).intro).toBeNull();
  });

  it("targets a 6–8 second sequence", () => {
    expect(INTRO_DURATION_MS).toBeGreaterThanOrEqual(6000);
    expect(INTRO_DURATION_MS).toBeLessThanOrEqual(8000);
  });
});
