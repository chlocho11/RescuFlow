import { useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import Page from '../../shared/Page'
import DemoNotice from '../../shared/DemoNotice'

type ApplicationErrors = {
  name?: string
  email?: string
  nric?: string
  ic?: string
  certificates?: string
}

export default function VolunteerApplication({ onPreview }: { onPreview: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [nric, setNric] = useState('')
  const [icName, setIcName] = useState('')
  const [certificates, setCertificates] = useState<string[]>([])
  const [errors, setErrors] = useState<ApplicationErrors>({})
  const nameInput = useRef<HTMLInputElement>(null)
  const emailInput = useRef<HTMLInputElement>(null)
  const nricInput = useRef<HTMLInputElement>(null)
  const icInput = useRef<HTMLInputElement>(null)
  const certificateInput = useRef<HTMLInputElement>(null)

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
    onPreview()
  }

  return (
    <Page role="volunteer" backTo="/volunteer/home">
      <h1>Volunteer application</h1>
      <p>After phone verification, your details and documents are reviewed before operational access is available.</p>
      <DemoNotice>Phone verification was simulated. Use fictional profile details and sample files. Only filenames are displayed; nothing is uploaded or submitted.</DemoNotice>
      <form className="form-stack" noValidate onSubmit={submit}>
        <div className="field">
          <label htmlFor="full-name">Full name as shown on your IC</label>
          <input ref={nameInput} id="full-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required aria-invalid={Boolean(errors.name)} aria-describedby="name-error" />
          <p id="name-error" className="field-error" role="alert">{errors.name}</p>
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input ref={emailInput} id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required aria-invalid={Boolean(errors.email)} aria-describedby="email-help email-error" />
          <p id="email-help" className="field-help">Contact information, not a login credential.</p>
          <p id="email-error" className="field-error" role="alert">{errors.email}</p>
        </div>
        <div className="field">
          <label htmlFor="nric">NRIC</label>
          <input ref={nricInput} id="nric" value={nric} onChange={(event) => setNric(event.target.value)} inputMode="numeric" required aria-invalid={Boolean(errors.nric)} aria-describedby="nric-help nric-error" />
          <p id="nric-help" className="field-help">12 digits without dashes. Use fictional information in this demo.</p>
          <p id="nric-error" className="field-error" role="alert">{errors.nric}</p>
        </div>
        <div className="field">
          <label htmlFor="ic-file">IC document</label>
          <input ref={icInput} id="ic-file" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setIcName(event.target.files?.[0]?.name ?? '')} required aria-invalid={Boolean(errors.ic)} aria-describedby="ic-error" />
          <p id="ic-error" className="field-error" role="alert">{errors.ic}</p>
          {icName && (
            <>
              <p className="field-help">{icName} — not uploaded</p>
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
          <p id="certificate-help" className="field-help">Select sample PDF, JPG or PNG files. File filters are not production upload validation.</p>
          <p id="certificate-error" className="field-error" role="alert">{errors.certificates}</p>
          {certificates.length > 0 && (
            <>
              <ul>{certificates.map((file, index) => <li key={`${file}-${index}`}>{file} — not uploaded</li>)}</ul>
              <button type="button" className="text-button" onClick={() => {
                setCertificates([])
                if (certificateInput.current) certificateInput.current.value = ''
              }}>Remove certificate selections</button>
            </>
          )}
        </div>
        <button className="button primary" type="submit">Preview pending application</button>
        <p className="field-help">This sets only a local pending example. No application or Volunteer ID is created.</p>
      </form>
    </Page>
  )
}
