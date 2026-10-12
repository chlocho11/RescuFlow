import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import Page from '../../shared/Page'
import DemoNotice from '../../shared/DemoNotice'
import type { SosPreview } from './sosPreview'

const vulnerableGroups = ['Children', 'Older adults', 'People with disabilities', 'Medical needs']

export default function SosForm({ onPreview }: { onPreview: (preview: SosPreview) => void }) {
  const [emergency, setEmergency] = useState('Trapped by floodwater')
  const [urgency, setUrgency] = useState('Not sure')
  const [waterLevel, setWaterLevel] = useState('Not sure')
  const [people, setPeople] = useState('1')
  const [vulnerabilities, setVulnerabilities] = useState<string[]>([])
  const [description, setDescription] = useState('')
  const [photoNames, setPhotoNames] = useState<string[]>([])
  const [errors, setErrors] = useState<{ people?: string; description?: string }>({})
  const [busy, setBusy] = useState(false)
  const descriptionInput = useRef<HTMLTextAreaElement>(null)
  const peopleInput = useRef<HTMLInputElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const nextErrors: typeof errors = {}
    const count = Number(people)
    if (!people.trim() || !Number.isInteger(count) || count < 1) nextErrors.people = 'Enter a whole number of at least 1.'
    if (!description.trim()) nextErrors.description = 'Describe your situation and the help needed.'
    setErrors(nextErrors)
    if (nextErrors.people || nextErrors.description) {
      if (nextErrors.people) peopleInput.current?.focus()
      else descriptionInput.current?.focus()
      return
    }
    setBusy(true)
    timer.current = setTimeout(() => {
      setBusy(false)
      onPreview({ emergency, urgency, waterLevel, people: count, vulnerabilities, description: description.trim(), photoNames })
    }, 350)
  }

  return (
    <Page role="citizen" backTo="/citizen/home">
      <h1>Request rescue</h1>
      <p>Tell us where help is needed and who is affected.</p>
      <DemoNotice>This creates a local form preview only. Nothing is sent to a rescue team. Do not enter real emergency or personal information.</DemoNotice>
      <section className="location-notice">
        <h2>Current location</h2>
        <p>No GPS is captured in this demo. The full service will request your location before sending a rescue request.</p>
      </section>
      <form className="form-stack" noValidate onSubmit={submit} aria-busy={busy}>
        <div className="field">
          <label htmlFor="emergency">Emergency type</label>
          <select id="emergency" value={emergency} onChange={(event) => setEmergency(event.target.value)}>
            <option>Trapped by floodwater</option><option>Medical emergency during flooding</option><option>Building damage during flooding</option><option>Other flood emergency</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="urgency">How urgent does the situation feel?</label>
          <select id="urgency" value={urgency} onChange={(event) => setUrgency(event.target.value)} aria-describedby="urgency-help">
            <option>Not sure</option><option>Low</option><option>Moderate</option><option>High</option>
          </select>
          <p className="field-help" id="urgency-help">Your assessment, not a calculated rescue priority.</p>
        </div>
        <div className="field">
          <label htmlFor="water">Water level around you</label>
          <select id="water" value={waterLevel} onChange={(event) => setWaterLevel(event.target.value)}>
            <option>Not sure</option><option>Ankle deep</option><option>Knee to waist</option><option>Above waist</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="people">Number of people affected</label>
          <input ref={peopleInput} id="people" type="number" inputMode="numeric" min="1" step="1" value={people} onChange={(event) => setPeople(event.target.value)} aria-invalid={Boolean(errors.people)} aria-describedby="people-error" />
          <p id="people-error" className="field-error" role="alert">{errors.people}</p>
        </div>
        <fieldset className="choice-group">
          <legend>Does anyone need additional support? <span className="optional">Optional</span></legend>
          {vulnerableGroups.map((group) => (
            <label className="check-row" key={group}>
              <input type="checkbox" checked={vulnerabilities.includes(group)} onChange={(event) => setVulnerabilities(event.target.checked ? [...vulnerabilities, group] : vulnerabilities.filter((value) => value !== group))} />{group}
            </label>
          ))}
        </fieldset>
        <div className="field">
          <label htmlFor="description">Situation description</label>
          <textarea ref={descriptionInput} id="description" value={description} onChange={(event) => setDescription(event.target.value)} aria-invalid={Boolean(errors.description)} aria-describedby="description-help description-error" />
          <p className="field-help" id="description-help">Describe what is happening and the help needed. English, Bahasa Malaysia or mixed language is welcome.</p>
          <p id="description-error" className="field-error" role="alert">{errors.description}</p>
        </div>
        <div className="field">
          <label htmlFor="photos">Supporting photos <span className="optional">Optional</span></label>
          <input ref={photoInput} id="photos" type="file" accept="image/*" multiple onChange={(event) => setPhotoNames(Array.from(event.target.files ?? []).map((file) => file.name))} aria-describedby="photo-help" />
          <p id="photo-help" className="field-help">Only filenames are shown. Images are not read or uploaded.</p>
          {photoNames.length > 0 && <><ul>{photoNames.map((name, index) => <li key={`${name}-${index}`}>{name}</li>)}</ul><button className="text-button" type="button" onClick={() => { setPhotoNames([]); if (photoInput.current) photoInput.current.value = '' }}>Remove photos</button></>}
        </div>
        <p className="field-help">In the full service, sending a request does not guarantee immediate rescue. Admin validation and volunteer acceptance are separate steps.</p>
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Creating local preview…' : 'Request rescue'}</button>
      </form>
    </Page>
  )
}
