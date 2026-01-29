import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import './WhatsAppTheme.css';

/**
 * WhatsApp Theme Context
 * Similar to WhatsAppChatTheme in Android
 * Provides theme management with dark/light mode support
 */

export type ThemeMode = 'light' | 'dark' | 'system';

interface WhatsAppColors {
  // Primary colors
  primaryAccent: string;        // GREEN450 - Main accent color
  ownMessagesBackground: string; // GREEN200 (light) / GREEN600 (dark) - Own message bubbles
  appBackground: string;         // Background color
  surface: string;               // Surface/card background
  textPrimary: string;           // Primary text color
  textSecondary: string;         // Secondary text color
  border: string;                // Border color
  divider: string;               // Divider color
  
  // WhatsApp specific
  whatsappGreen: string;          // #25d366 - WhatsApp green
  whatsappGreenDark: string;     // #20ba5a - Darker green
  whatsappGreenLight: string;   // #d9fdd3 - Light green (own messages)
  whatsappGreenDarkMode: string; // Dark mode green variant
}

interface ThemeContextType {
  mode: ThemeMode;
  isDark: boolean;
  colors: WhatsAppColors;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Light theme colors (similar to Android's defaultColors)
const lightColors: WhatsAppColors = {
  primaryAccent: '#25d366',        // GREEN450
  ownMessagesBackground: '#d9fdd3', // GREEN200
  appBackground: '#f0f2f5',
  surface: '#ffffff',
  textPrimary: '#111b21',
  textSecondary: '#667781',
  border: '#e9edef',
  divider: '#e9edef',
  whatsappGreen: '#25d366',
  whatsappGreenDark: '#20ba5a',
  whatsappGreenLight: '#d9fdd3',
  whatsappGreenDarkMode: '#128c7e',
};

// Dark theme colors (similar to Android's defaultDarkColors)
const darkColors: WhatsAppColors = {
  primaryAccent: '#25d366',        // GREEN450
  ownMessagesBackground: '#005c4b', // GREEN600
  appBackground: '#0b141a',        // DARK_GREEN300
  surface: '#202c33',
  textPrimary: '#e9edef',
  textSecondary: '#8696a0',
  border: '#313d45',
  divider: '#313d45',
  whatsappGreen: '#25d366',
  whatsappGreenDark: '#20ba5a',
  whatsappGreenLight: '#d9fdd3',
  whatsappGreenDarkMode: '#128c7e',
};

export const WhatsAppThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('theme-mode');
    return (saved as ThemeMode) || 'system';
  });

  const [isDark, setIsDark] = useState(() => {
    if (mode === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return mode === 'dark';
  });

  // Listen to system theme changes
  useEffect(() => {
    if (mode !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setIsDark(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [mode]);

  // Update dark mode when mode changes
  useEffect(() => {
    if (mode === 'system') {
      setIsDark(window.matchMedia('(prefers-color-scheme: dark)').matches);
    } else {
      setIsDark(mode === 'dark');
    }
  }, [mode]);

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;
    const colors = isDark ? darkColors : lightColors;

    // Set CSS variables
    root.style.setProperty('--whatsapp-primary', colors.primaryAccent);
    root.style.setProperty('--whatsapp-own-message-bg', colors.ownMessagesBackground);
    root.style.setProperty('--whatsapp-app-bg', colors.appBackground);
    root.style.setProperty('--whatsapp-surface', colors.surface);
    root.style.setProperty('--whatsapp-text-primary', colors.textPrimary);
    root.style.setProperty('--whatsapp-text-secondary', colors.textSecondary);
    root.style.setProperty('--whatsapp-border', colors.border);
    root.style.setProperty('--whatsapp-divider', colors.divider);
    root.style.setProperty('--whatsapp-green', colors.whatsappGreen);
    root.style.setProperty('--whatsapp-green-dark', colors.whatsappGreenDark);
    root.style.setProperty('--whatsapp-green-light', colors.whatsappGreenLight);
    root.style.setProperty('--whatsapp-green-dark-mode', colors.whatsappGreenDarkMode);

    // Add/remove dark class
    if (isDark) {
      root.classList.add('dark-theme');
      root.classList.remove('light-theme');
    } else {
      root.classList.add('light-theme');
      root.classList.remove('dark-theme');
    }
  }, [isDark]);

  const setMode = (newMode: ThemeMode) => {
    setModeState(newMode);
    localStorage.setItem('theme-mode', newMode);
  };

  const toggleTheme = () => {
    if (mode === 'light') {
      setMode('dark');
    } else if (mode === 'dark') {
      setMode('light');
    } else {
      // If system, toggle to opposite of current system preference
      setMode(isDark ? 'light' : 'dark');
    }
  };

  const colors = isDark ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{ mode, isDark, colors, setMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useWhatsAppTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useWhatsAppTheme must be used within a WhatsAppThemeProvider');
  }
  return context;
};

export default WhatsAppThemeProvider;
