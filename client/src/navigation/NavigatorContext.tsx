/**
 * Navigator context (aligned with Android Navigator.kt / AppComposeNavigator).
 * Wraps React Router's useNavigate and exposes an AppComposeNavigator-like API
 * so components can navigate without depending on react-router-dom directly.
 *
 * Android: Navigator base + AppComposeNavigator (navigationCommands SharedFlow,
 * navigate(route), navigateUp(), popUpTo, navigateAndClearBackStack, navigateBackWithResult).
 * Web: useNavigate() + this context.
 */

import React, { createContext, useContext, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

export interface NavigateOptions {
  /** Replace current entry instead of pushing (like navigateAndClearBackStack) */
  replace?: boolean;
}

export interface AppNavigator {
  /** Navigate to a route (like AppComposeNavigator.navigate) */
  navigate(route: string, options?: NavigateOptions): void;
  /** Go back one entry (like Navigator.navigateUp) */
  navigateUp(): void;
  /** Replace entire history and go to route (like navigateAndClearBackStack) */
  navigateAndClearBackStack(route: string): void;
}

const NavigatorContext = createContext<AppNavigator | null>(null);

export function NavigatorProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  const api: AppNavigator = {
    navigate(route: string, options?: NavigateOptions) {
      if (options?.replace) {
        navigate(route, { replace: true });
      } else {
        navigate(route);
      }
    },
    navigateUp() {
      navigate(-1);
    },
    navigateAndClearBackStack(route: string) {
      navigate(route, { replace: true });
    },
  };

  return (
    <NavigatorContext.Provider value={api}>
      {children}
    </NavigatorContext.Provider>
  );
}

/** Use the app navigator (must be inside Router and NavigatorProvider). */
export function useNavigator(): AppNavigator {
  const ctx = useContext(NavigatorContext);
  if (!ctx) {
    throw new Error('useNavigator must be used within NavigatorProvider (inside Router).');
  }
  return ctx;
}
