"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Scheme = "light dark" | "light" | "dark";

const THEME_EVENT = "freshround-theme-change";

function subscribe(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === "color-scheme") {
      const meta = document.querySelector('meta[name="color-scheme"]');
      const next =
        event.newValue === "light" || event.newValue === "dark"
          ? event.newValue
          : "light dark";
      if (meta) meta.setAttribute("content", next);
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getSnapshot(): Scheme {
  try {
    const stored = localStorage.getItem("color-scheme");
    if (stored === "light" || stored === "dark") {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return "light dark";
}

export function ThemeSettingsControl() {
  const scheme = useSyncExternalStore<Scheme>(
    subscribe,
    getSnapshot,
    () => "light dark"
  );

  function applyScheme(next: Scheme) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute("content", next);
    }
    try {
      if (next === "light dark") {
        localStorage.removeItem("color-scheme");
      } else {
        localStorage.setItem("color-scheme", next);
      }
    } catch {
      // Ignore storage access errors
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  const options: { value: Scheme; label: string; icon: typeof Sun }[] = [
    { value: "light dark", label: "System", icon: Monitor },
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
  ];

  return (
    <div role="radiogroup" aria-label="Color theme" className="grid grid-cols-3 gap-2">
      {options.map(({ value, label, icon: Icon }) => {
        const active = scheme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => applyScheme(value)}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] border px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--text)]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
