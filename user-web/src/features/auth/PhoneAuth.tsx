import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import OtpInput from './OtpInput'
import Page from '../../shared/Page'
import type { UserRole } from './roles'
import type { DemoApproval } from '../volunteer/demoApproval'

// Local preview only. Replace this entire check with Firebase Phone Auth later.
const DEMO_CODE = '123456'

function nationalPhone(value: string) {
  return value.replace(/[\s()-]/g, '').replace(/^\+?60/, '').replace(/^0/, '')
}

export default function PhoneAuth({ role, onVerified, volunteerStatus = 'not-submitted', assumeApprovedLogin = false }: {
  role: UserRole
  onVerified: (role: UserRole, mode: 'login' | 'signup') => void
  volunteerStatus?: DemoApproval
  assumeApprovedLogin?: boolean
}) {
  const [phone, setPhone] = useState('')
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [fullName, setFullName] = useState('')
  const [nric, setNric] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'phone' | 'code'>('phone')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [resendSeconds, setResendSeconds] = useState(30)
  const codeInput = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (step === 'code') codeInput.current?.focus()
  }, [step])

  useEffect(() => {
    if (step !== 'code') return
    const countdown = setInterval(() => setResendSeconds((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => clearInterval(countdown)
  }, [step])

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError('')
    if (step === 'phone') {
      if (mode === 'signup' && (!fullName.trim() || !nric.trim())) {
        setError('Enter your full name and NRIC.')
        return
      }
      const normalised = nationalPhone(phone)
      if (!/^1\d{8,9}$/.test(normalised)) {
        setError('Enter a valid Malaysian mobile number.')
        return
      }
      setPhone(normalised)
      setBusy(true)
      timer.current = setTimeout(() => {
        setResendSeconds(30)
        setStep('code')
        setBusy(false)
      }, 350)
      return
    }

    setBusy(true)
    timer.current = setTimeout(() => {
      setBusy(false)
      if (code !== DEMO_CODE) {
        setError('Incorrect code. Please try again.')
        codeInput.current?.focus()
        return
      }
      onVerified(role, mode)
      if (role === 'volunteer' && mode === 'signup') {
        navigate('/volunteer/apply', { state: { fullName, nric } })
      } else if (role === 'volunteer' && assumeApprovedLogin) {
        navigate('/volunteer/home')
      } else if (role === 'volunteer' && (volunteerStatus === 'pending' || volunteerStatus === 'rejected')) {
        navigate('/volunteer/application-status')
      } else if (role === 'volunteer' && volunteerStatus !== 'approved') {
        navigate('/volunteer/apply', { state: { fullName, nric } })
      } else {
        navigate(role === 'citizen' ? '/citizen/home' : '/volunteer/home')
      }
    }, 350)
  }

  return (
    <Page role={role} backTo="/" layout="auth">
      <div className={`auth-content ${step === 'code' ? 'code-step' : ''}`}>
        {step === 'phone' && (
          <div className={`auth-mode-switch mode-${mode}`} role="group" aria-label={`${role === 'citizen' ? 'Citizen' : 'Volunteer'} account access`}>
            <button type="button" aria-pressed={mode === 'login'} disabled={busy} onClick={() => { setMode('login'); setError('') }}>Log in</button>
            <button type="button" aria-pressed={mode === 'signup'} disabled={busy} onClick={() => { setMode('signup'); setError('') }}>Sign up</button>
          </div>
        )}
        <div key={`intro-${step}-${mode}`} className="auth-intro auth-reveal">
          <h1>{step === 'code' ? 'Enter OTP' : mode === 'login' ? 'Welcome back' : `Create your ${role === 'citizen' ? 'Citizen' : 'Volunteer'} account`}</h1>
          {step === 'code' && <><p>Enter the {DEMO_CODE.length}-digit OTP for</p><strong className="verified-phone">+60{phone}</strong></>}
        </div>
        <form key={`form-${step}-${mode}`} noValidate onSubmit={submit} className="form-stack auth-form auth-reveal" aria-busy={busy}>
          {mode === 'signup' && step === 'phone' && (
            <div className="field">
              <label htmlFor="full-name">Full name as on IC</label>
              <input id="full-name" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} />
            </div>
          )}
          {step === 'phone' ? (
            <div className="field">
              <label htmlFor="phone">Phone number</label>
              <div className="phone-control">
                <span className="country-label" aria-label="Malaysia">
                  <span className="sr-only">🇲🇾</span>
                  <img src="/malaysia-flag.svg" width="28" height="14" alt="" />
                  <span>+60</span>
                </span>
                <input id="phone" type="tel" autoComplete="tel-national" inputMode="tel" placeholder="16 789 3456" value={phone} onChange={(event) => setPhone(event.target.value)} onBlur={() => setPhone(nationalPhone(phone))} aria-invalid={Boolean(error)} aria-describedby={error ? 'auth-error phone-prefix' : 'phone-prefix'} />
                <span id="phone-prefix" className="sr-only">Malaysia country code +60. A leading zero is removed automatically.</span>
              </div>
            </div>
          ) : (
            <>
              <OtpInput value={code} onChange={setCode} length={DEMO_CODE.length} inputRef={codeInput} invalid={Boolean(error)} />
              <span id="code-help" className="sr-only">Enter the {DEMO_CODE.length}-digit verification code.</span>
            </>
          )}
          {mode === 'signup' && step === 'phone' && (
            <div className="field">
              <label htmlFor="nric">NRIC</label>
              <input id="nric" inputMode="numeric" autoComplete="off" value={nric} onChange={(event) => setNric(event.target.value)} aria-describedby="signup-help" />
              <span id="signup-help" className="sr-only">Enter your NRIC.</span>
            </div>
          )}
          <p id="auth-error" className="field-error" role="alert">{error}</p>
          <button className="button primary" disabled={busy} type="submit">
            {busy ? (step === 'phone' ? 'Please wait…' : 'Verifying…') : (step === 'phone' ? 'Send code' : 'Verify phone number')}
          </button>
          {step === 'code' && (
            <div className="text-actions">
              <button className="text-button" type="button" disabled={busy} onClick={() => {
                setStep('phone')
                setError('')
                setCode('')
                setNotice('')
              }}>Change phone number</button>
              <button className="text-button" type="button" disabled={busy || resendSeconds > 0} onClick={() => {
                setResendSeconds(30)
                setNotice('You can enter your code again.')
              }}>{resendSeconds > 0 ? `Resend OTP in 0:${String(resendSeconds).padStart(2, '0')}` : 'Resend OTP'}</button>
            </div>
          )}
          {notice && <p className="field-help" role="status">{notice}</p>}
        </form>
        {step === 'phone' && (
          <p className="auth-account-link">
            {mode === 'login' ? 'Don’t have an account?' : 'Already have an account?'}{' '}
            <button type="button" className="text-button" disabled={busy} onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError('') }}>{mode === 'login' ? 'Sign up' : 'Log in'}</button>
          </p>
        )}
      </div>
    </Page>
  )
}
