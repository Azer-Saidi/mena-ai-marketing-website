'use client'

import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useApp } from '@/components/providers'

export function ThemeToggle() {
  const { theme, toggleTheme } = useApp()
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
    >
      {theme === 'dark' ? <Sun /> : <Moon />}
    </Button>
  )
}
