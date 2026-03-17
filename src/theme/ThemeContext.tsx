import React, { createContext, useContext, useState, useEffect } from 'react';
import { ThemeColor } from '../types';
import { getThemeColors } from './index';

type ThemeContextType = {
  themeColor: ThemeColor;
  colors: ReturnType<typeof getThemeColors>;
  setThemeColor: (color: ThemeColor) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode, initialTheme?: ThemeColor }> = ({ 
  children, 
  initialTheme = 'blue' 
}) => {
  const [themeColor, setThemeColor] = useState<ThemeColor>(initialTheme);

  // When initialTheme prop changes (e.g. settings loaded), update it
  useEffect(() => {
    setThemeColor(initialTheme);
  }, [initialTheme]);

  const colors = getThemeColors(themeColor);

  return (
    <ThemeContext.Provider value={{ themeColor, colors, setThemeColor }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
