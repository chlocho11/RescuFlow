import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import OtpInput from './OtpInput'
import DemoNotice from '../../shared/DemoNotice'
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
    <Page role={role} backTo="/" layout="auth">
      <div className={`auth-content ${step === 'code' ? 'code-step' : ''}`}>
        <div className="auth-intro">
          <h1>{step === 'phone' ? 'Enter your phone number' : 'Enter OTP'}</h1>
          <p>{step === 'phone' ? 'Access your account through your phone number.' : 'Enter the verification code for'}</p>
          {step === 'code' && <strong className="verified-phone">{phone}</strong>}
        </div>
        <form noValidate onSubmit={submit} className="form-stack auth-form" aria-busy={busy}>
          {step === 'phone' ? (
            <div className="field">
              <label htmlFor="phone">Phone number</label>
              <div className="phone-control">
                <span className="country-label" aria-label="Malaysia">MY</span>
                <input id="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="012 345 6789" value={phone} onChange={(event) => setPhone(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? 'auth-error phone-help' : 'phone-help'} />
              </div>
              <p id="phone-help" className="field-help">Malaysian mobile number, including 0 or +60.</p>
            </div>
          ) : (
            <>
              <OtpInput value={code} onChange={setCode} length={DEMO_CODE.length} inputRef={codeInput} invalid={Boolean(error)} />
              <p id="code-help" className="field-help">Demo code: {DEMO_CODE}. No real verification is performed.</p>
            </>
          )}
          <p id="auth-error" className="field-error" role="alert">{error}</p>
          <button className="button primary" disabled={busy} type="submit">
            {busy ? (step === 'phone' ? 'Preparing preview…' : 'Checking demo code…') : (step === 'phone' ? 'Send code' : 'Verify phone number')}
          </button>
          {step === 'code' && (
            <div className="text-actions">
              <button className="text-button" type="button" disabled={busy} onClick={() => {
                setStep('phone')
                setError('')
                setCode('')
                setNotice('')
              }}>Change phone number</button>
              <button className="text-button" type="button" disabled={busy} onClick={() => setNotice('Demo code remains 123456. No SMS was resent.')}>Resend code</button>
            </div>
          )}
          {notice && <p className="field-help" role="status">{notice}</p>}
        </form>
        <DemoNotice>
          {step === 'phone' ? 'No account is created. Use sample details, not personal information.' : 'No SMS was sent. Enter demo code 123456. This does not verify your phone.'}
        </DemoNotice>
      </div>
    </Page>
  )
}
