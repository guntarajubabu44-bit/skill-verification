import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, useTheme } from '@/providers/ThemeProvider'

function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useTheme()
  return <button onClick={toggleTheme}>{resolvedTheme}</button>
}

describe('ThemeProvider', () => {
  it('uses the system preference by default and toggles the document theme', () => {
    localStorage.removeItem('theme')
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    )
    expect(screen.getByRole('button').textContent).toBe('light')
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('button').textContent).toBe('dark')
    expect(document.documentElement).toHaveClass('dark')
    fireEvent.click(screen.getByRole('button'))
    expect(document.documentElement).not.toHaveClass('dark')
  })
})
