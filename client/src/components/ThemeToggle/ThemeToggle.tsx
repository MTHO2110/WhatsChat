import React from 'react';
import { useWhatsAppTheme } from '../../theme/WhatsAppTheme';
import { FiSun, FiMoon, FiMonitor } from 'react-icons/fi';
import './ThemeToggle.css';

const ThemeToggle: React.FC = () => {
  const { mode, isDark, setMode, toggleTheme } = useWhatsAppTheme();

  return (
    <div className="theme-toggle">
      <button
        className={`theme-button ${mode === 'light' ? 'active' : ''}`}
        onClick={() => setMode('light')}
        title="Light mode"
      >
        <FiSun />
      </button>
      <button
        className={`theme-button ${mode === 'dark' ? 'active' : ''}`}
        onClick={() => setMode('dark')}
        title="Dark mode"
      >
        <FiMoon />
      </button>
      <button
        className={`theme-button ${mode === 'system' ? 'active' : ''}`}
        onClick={() => setMode('system')}
        title="System theme"
      >
        <FiMonitor />
      </button>
    </div>
  );
};

export default ThemeToggle;
