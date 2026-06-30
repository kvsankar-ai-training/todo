import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { applyTheme, initialTheme, setupTheme } from "./theme";

// Stub window.matchMedia (jsdom does not implement it) so initialTheme can read
// the OS preference. Defaults to "no preference" unless a test overrides it.
function stubMatchMedia(prefersDark: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({ matches: prefersDark }),
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  stubMatchMedia(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("initialTheme", () => {
  it("uses a saved choice when present", () => {
    localStorage.setItem("todo-theme", "dark");
    expect(initialTheme()).toBe("dark");
  });

  it("falls back to the OS preference when nothing is saved", () => {
    stubMatchMedia(true);
    expect(initialTheme()).toBe("dark");
  });

  it("defaults to light when no preference is set", () => {
    expect(initialTheme()).toBe("light");
  });
});

describe("applyTheme", () => {
  it("sets the data-theme attribute and a sun icon for dark", () => {
    const toggle = document.createElement("button");
    applyTheme("dark", toggle);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(toggle.textContent).toBe("☀️");
  });

  it("sets a moon icon for light", () => {
    const toggle = document.createElement("button");
    applyTheme("light", toggle);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(toggle.textContent).toBe("🌙");
  });
});

describe("setupTheme", () => {
  it("toggles and persists the theme on click", () => {
    const toggle = document.createElement("button");
    setupTheme(toggle); // starts light (no saved value, no OS preference)

    toggle.dispatchEvent(new MouseEvent("click"));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem("todo-theme")).toBe("dark");

    toggle.dispatchEvent(new MouseEvent("click"));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(localStorage.getItem("todo-theme")).toBe("light");
  });
});
