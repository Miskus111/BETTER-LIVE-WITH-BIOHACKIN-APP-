'use client'

import { useState, type InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  /** the stored value, formatted for display */
  value: string
  /** number to store, null for empty, undefined for text that is not (yet) a valid value */
  parse: (text: string) => number | null | undefined
  onValue: (value: number | null) => void
}

/**
 * A number field that keeps what is being typed ("22," on the way to "22,5") instead of re-rendering the parsed
 * number on every keystroke, and stores only values the parser accepts. Leaving the field shows the stored value.
 */
export function SetNumberInput({ value, parse, onValue, onFocus, onBlur, ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      {...rest}
      value={draft ?? value}
      onFocus={(e) => {
        setDraft(value)
        onFocus?.(e)
      }}
      onBlur={(e) => {
        setDraft(null)
        onBlur?.(e)
      }}
      onChange={(e) => {
        const text = e.target.value
        setDraft(text)
        const v = parse(text)
        if (v !== undefined) onValue(v)
      }}
    />
  )
}
