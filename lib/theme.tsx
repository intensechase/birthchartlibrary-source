import { createContext, useContext } from 'react'

type Theme = 'light' | 'dark'

// The site is dark only (owner, 11/19): no toggle. Kept as a context so the few
// components that read the theme (components/ZodiacIcon.tsx) keep one place to ask.
const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void; canToggle: boolean }>({
  theme: 'dark',
  toggleTheme: () => {},
  canToggle: false,
})

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeContext.Provider value={{ theme: 'dark', toggleTheme: () => {}, canToggle: false }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
