import { useColorScheme } from 'nativewind';
import { useThemeContext, type ThemePreference } from '@/contexts/ThemeContext';

export function useTheme(): { isDark: boolean; theme: ThemePreference; setTheme: (t: ThemePreference) => void } {
  const { theme, setTheme } = useThemeContext();
  const { colorScheme } = useColorScheme();
  return {
    isDark: colorScheme === 'dark',
    theme,
    setTheme,
  };
}
