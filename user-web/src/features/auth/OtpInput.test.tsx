import { useRef, useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import OtpInput from './OtpInput'

function Example() {
  const [value, setValue] = useState('')
  const input = useRef<HTMLInputElement>(null)
  return <OtpInput value={value} onChange={setValue} length={6} inputRef={input} invalid={false} />
}

it('shows each digit in its own cell while retaining one labelled input', async () => {
  const user = userEvent.setup()
  const { container } = render(<Example />)
  const input = screen.getByLabelText('Verification code')
  await user.type(input, '123')
  expect(Array.from(container.querySelectorAll('.otp-cell')).map((cell) => cell.textContent)).toEqual(['1', '2', '3', '', '', ''])
  await user.keyboard('{Backspace}')
  expect(input).toHaveValue('12')
  expect(container.querySelectorAll('.otp-cell')[2]).toHaveTextContent('')
})

it('supports pasting a complete code and limits input to configured digits', async () => {
  const user = userEvent.setup()
  render(<Example />)
  const input = screen.getByLabelText('Verification code')
  await user.click(input)
  await user.paste('123456')
  expect(input).toHaveValue('123456')
  await user.clear(input)
  await user.paste('123 456')
  expect(input).toHaveValue('123456')
  await user.clear(input)
  await user.type(input, '1a234567')
  expect(input).toHaveValue('123456')
  expect(input).toHaveAttribute('autocomplete', 'one-time-code')
})
