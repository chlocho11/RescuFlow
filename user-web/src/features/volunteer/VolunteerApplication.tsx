import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { useLocation } from 'react-router'
import Page from '../../shared/Page'
import { Check } from 'lucide-react'

type ApplicationErrors = {
  name?: string
  email?: string
  nric?: string
  ic?: string
  certificates?: string
}

export default function VolunteerApplication({ onPreview }: { onPreview: () => void }) {
  const { state } = useLocation()
  const [name, setName] = useState(typeof state?.fullName === 'string' ? state.fullName : '')
  const [email, setEmail] = useState('')
  const [nric, setNric] = useState(typeof state?.nric === 'string' ? state.nric : '')
  const [icName, setIcName] = useState('')
  const [certificates, setCertificates] = useState<string[]>([])
  const [errors, setErrors] = useState<ApplicationErrors>({})
  const [submitted, setSubmitted] = useState(false)
  const confirmation = useRef<HTMLDialogElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const emailInput = useRef<HTMLInputElement>(null)
  const nricInput = useRef<HTMLInputElement>(null)
  const icInput = useRef<HTMLInputElement>(null)
  const certificateInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (submitted) confirmation.current?.showModal()
  }, [submitted])

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: ApplicationErrors = {}
    if (!name.trim()) nextErrors.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address.'
    if (!/^\d{12}$/.test(nric)) nextErrors.nric = 'Enter a 12-digit NRIC without dashes.'
    if (!icName) nextErrors.ic = 'Select an IC document.'
    if (certificates.length === 0) nextErrors.certificates = 'Select at least one certificate.'
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameInput.current?.focus()
      else if (nextErrors.email) emailInput.current?.focus()
      else if (nextErrors.nric) nricInput.current?.focus()
      else if (nextErrors.ic) icInput.current?.focus()
      else certificateInput.current?.focus()
      return
    }
    setSubmitted(true)
  }

  return (
    <Page role="volunteer" backTo="/volunteer/home" layout="auth">
      <div className="auth-content auth-reveal">
      <h1>Volunteer application</h1>
      <form className="form-stack profile-form" noValidate onSubmit={submit}>
        <div className="field">
          <label htmlFor="full-name">Full name as shown on your IC</label>
          <input ref={nameInput} id="full-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required aria-invalid={Boolean(errors.name)} aria-describedby="name-error" />
          <p id="name-error" className="field-error" role="alert">{errors.name}</p>
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input ref={emailInput} id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required aria-invalid={Boolean(errors.email)} aria-describedby="email-help email-error" />
          <span id="email-help" className="sr-only">Contact information, not a login credential.</span>
          <p id="email-error" className="field-error" role="alert">{errors.email}</p>
        </div>
        <div className="field">
          <label htmlFor="nric">NRIC</label>
          <input ref={nricInput} id="nric" value={nric} onChange={(event) => setNric(event.target.value)} inputMode="numeric" required aria-invalid={Boolean(errors.nric)} aria-describedby="nric-help nric-error" />
          <span id="nric-help" className="sr-only">12 digits without dashes.</span>
          <p id="nric-error" className="field-error" role="alert">{errors.nric}</p>
        </div>
        <div className="field">
          <label htmlFor="ic-file">IC document</label>
          <input ref={icInput} id="ic-file" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setIcName(event.target.files?.[0]?.name ?? '')} required aria-invalid={Boolean(errors.ic)} aria-describedby="ic-error" />
          <p id="ic-error" className="field-error" role="alert">{errors.ic}</p>
          {icName && (
            <>
              <p className="field-help">{icName}</p>
              <button type="button" className="text-button" onClick={() => {
                setIcName('')
                if (icInput.current) icInput.current.value = ''
              }}>Remove IC selection</button>
            </>
          )}
        </div>
        <div className="field">
          <label htmlFor="certificate-files">Certificates</label>
          <input ref={certificateInput} id="certificate-files" type="file" accept=".pdf,.jpg,.jpeg,.png" multiple onChange={(event) => setCertificates(Array.from(event.target.files ?? []).map((file) => file.name))} required aria-invalid={Boolean(errors.certificates)} aria-describedby="certificate-help certificate-error" />
          <span id="certificate-help" className="sr-only">Select PDF, JPG or PNG files.</span>
          <p id="certificate-error" className="field-error" role="alert">{errors.certificates}</p>
          {certificates.length > 0 && (
            <>
              <ul>{certificates.map((file, index) => <li key={`${file}-${index}`}>{file}</li>)}</ul>
              <button type="button" className="text-button" onClick={() => {
                setCertificates([])
                if (certificateInput.current) certificateInput.current.value = ''
              }}>Remove certificate selections</button>
            </>
          )}
        </div>
        <div className="form-actions">
          <button className="button primary" type="submit" disabled={submitted}>Submit application</button>
        </div>
      </form>
      <dialog ref={confirmation} className="submission-dialog" aria-labelledby="submission-title" aria-describedby="submission-description" onCancel={(event) => { event.preventDefault(); onPreview() }}>
        <div className="submission-check"><Check aria-hidden="true" /></div>
        <h2 id="submission-title">Application submitted</h2>
        <p id="submission-description">Your application is awaiting review. Please wait for an approval email with your unique Volunteer ID before logging in.</p>
        <p className="submission-email">Check your inbox at<br /><strong>{email.trim()}</strong></p>
        <button className="button primary" type="button" autoFocus onClick={onPreview}>Back to log in</button>
      </dialog>
      </div>
    </Page>
  )
}
