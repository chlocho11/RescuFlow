import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { Smartphone } from 'lucide-react'
import Page from '../../shared/Page'
import type { UserRole } from './roles'

// Local preview only. Replace this entire check with Firebase Phone Auth later.
const DEMO_CODE = '123456'

export default function PhoneAuth({ role, onVerified }: {
  role: UserRole
  onVerified: (role: UserRole) => void
}) {
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'phone' | 'code'>('phone')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const codeInput = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (step === 'code') codeInput.current?.focus()
  }, [step])

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError('')
    if (step === 'phone') {
      const normalised = phone.replace(/[\s-]/g, '')
      if (!/^(?:0|\+?60)1\d{8,9}$/.test(normalised)) {
        setError('Enter a valid Malaysian mobile number.')
        return
      }
      setBusy(true)
      timer.current = setTimeout(() => {
        setStep('code')
        setBusy(false)
      }, 350)
      return
    }

    setBusy(true)
    timer.current = setTimeout(() => {
      setBusy(false)
      if (code !== DEMO_CODE) {
        setError('Use the demo code 123456. No real verification is performed.')
        codeInput.current?.focus()
        return
      }
      onVerified(role)
      navigate(role === 'citizen' ? '/citizen/home' : '/volunteer/apply')
    }, 350)
  }

  return (
    <Page role={role} backTo="/">
      <Smartphone className="page-symbol" aria-hidden="true" />
      <h1>{step === 'phone' ? 'Enter your phone number' : 'Verify your phone number'}</h1>
      <p>{step === 'phone' ? 'Use your Malaysian mobile number to preview the sign-in flow.' : `Code entry preview for ${phone}.`}</p>
      <div className="demo-notice">
        <strong>Frontend demo</strong>
        <p>{step === 'phone' ? 'No account is created. Use sample details, not personal information.' : 'No SMS was sent. Enter demo code 123456. This does not verify your phone.'}</p>
      </div>
      <form noValidate onSubmit={submit} className="form-stack" aria-busy={busy}>
        {step === 'phone' ? (
          <div className="field">
            <label htmlFor="phone">Phone number</label>
            <input id="phone" type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? 'auth-error phone-help' : 'phone-help'} />
            <p id="phone-help" className="field-help">For example, 012 345 6789 or +60 12 345 6789.</p>
          </div>
        ) : (
          <div className="field">
            <label htmlFor="code">Verification code</label>
            <input ref={codeInput} id="code" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} aria-invalid={Boolean(error)} aria-describedby="code-help auth-error" />
            <p id="code-help" className="field-help">123456 is a development example, not a production OTP requirement.</p>
          </div>
        )}
        <p id="auth-error" className="field-error" role="alert">{error}</p>
        <button className="button primary" disabled={busy} type="submit">{busy ? (step === 'phone' ? 'Preparing preview…' : 'Checking demo code…') : (step === 'phone' ? 'Send code' : 'Verify phone number')}</button>
        {step === 'code' && (
          <div className="text-actions">
            <button className="text-button" type="button" disabled={busy} onClick={() => { setStep('phone'); setError(''); setCode(''); setNotice('') }}>Change phone number</button>
            <button className="text-button" type="button" disabled={busy} onClick={() => setNotice('Demo code remains 123456. No SMS was resent.')}>Resend code</button>
          </div>
        )}
        <p className="field-help" role="status">{notice}</p>
      </form>
    </Page>
  )
}
