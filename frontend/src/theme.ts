// Dark/light theme handling. Kept separate from app wiring so the logic is
// easy to follow and unit test. The chosen theme is stored on the <html>
// element via a data-theme attribute (see index.html CSS) and remembered in
// localStorage so it survives reloads.

export type Theme = "light" | "dark";

const STORAGE_KEY = "todo-theme";

// Work out which theme to start with: a previously saved choice wins, then the
// operating-system preference, falling back to light.
export function initialTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "light" || saved === "dark") {
    return saved;
  }
  const prefersDark = window.matchMedia(
    "(prefers-color-scheme: dark)",
  ).matches;
  return prefersDark ? "dark" : "light";
}

// Apply a theme to the page and update the toggle button's icon.
export function applyTheme(theme: Theme, toggle: HTMLButtonElement): void {
  document.documentElement.setAttribute("data-theme", theme);
  // Show the icon for the theme you would switch *to*.
  toggle.textContent = theme === "dark" ? "☀️" : "🌙";
}

// Wire up the toggle button so clicking it flips and persists the theme.
export function setupTheme(toggle: HTMLButtonElement): void {
  let current = initialTheme();
  applyTheme(current, toggle);

  toggle.addEventListener("click", () => {
    current = current === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEY, current);
    applyTheme(current, toggle);
  });
}
