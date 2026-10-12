import { useState } from 'react'
import type { RefObject } from 'react'

export default function OtpInput({ value, onChange, length, inputRef, invalid }: {
  value: string
  onChange: (value: string) => void
  length: number
  inputRef: RefObject<HTMLInputElement | null>
  invalid: boolean
}) {
  const [focused, setFocused] = useState(false)
  const [cursor, setCursor] = useState(0)

  return (
    <div className="field otp-field">
      <label htmlFor="code" className="sr-only">Verification code</label>
      <div className={`otp-control ${invalid ? 'invalid' : ''}`}>
        <div className="otp-cells" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}>
          {Array.from({ length }, (_, index) => (
            <span key={index} className={`otp-cell ${focused && index === Math.min(cursor, length - 1) ? 'active' : ''}`}>
              {value[index] ?? ''}
            </span>
          ))}
        </div>
        {/* A single native input preserves paste, selection and OTP autofill. */}
        <input
          ref={inputRef}
          className="otp-native"
          id="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={value}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '').slice(0, length)
            onChange(digits)
            setCursor(event.target.selectionStart ?? digits.length)
          }}
          onSelect={(event) => setCursor(event.currentTarget.selectionStart ?? value.length)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-invalid={invalid}
          aria-describedby="code-help auth-error"
        />
      </div>
    </div>
  )
}
