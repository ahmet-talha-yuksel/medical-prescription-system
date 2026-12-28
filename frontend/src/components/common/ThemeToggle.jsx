import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { toggleTheme } from '../../utils/theme.js';

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-label="Dark mode"
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setIsDark(toggleTheme() === 'dark')}
    >
      <Icon size={19} aria-hidden="true" />
    </button>
  );
}
