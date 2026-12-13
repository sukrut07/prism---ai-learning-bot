import React, { createContext, useContext, useLayoutEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import './theme.css';

const Theme = createContext(null);

export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('prism.theme') === 'dark';
    } catch {
      return false;
    }
  });

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('night', dark);
    document.querySelector('meta[name="theme-color"]').content = dark ? '#24222a' : '#f8f6ef';
  }, [dark]);

  function chooseTheme(next) {
    setDark(next);
    try {
      localStorage.setItem('prism.theme', next ? 'dark' : 'light');
    } catch {
      // Keep this tab usable even if storage is disabled.
    }
  }

  return <Theme.Provider value={{ dark, chooseTheme }}>{children}</Theme.Provider>;
}

export function useTheme() {
  return useContext(Theme);
}

export function ThemeSwitch({ compact = false }) {
  const { dark, chooseTheme } = useTheme();
  function option(night) {
    const label = night ? 'Dark theme' : 'Light theme';
    const Icon = night ? Moon : Sun;
    return (
      <button type="button" title={label} aria-label={label}
        aria-pressed={compact ? undefined : dark === night}
        onClick={() => chooseTheme(night)}>
        <Icon size={18} aria-hidden="true" />
      </button>
    );
  }

  if (compact) return option(!dark);
  return (
    <div className="theme-switch" role="group" aria-label="Appearance">
      {option(false)}
      {option(true)}
    </div>
  );
}
