import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import Page from '../../shared/Page'
import BottomNav from '../../shared/BottomNav'
import ChoiceField from '../../shared/ChoiceField'
import { MapPin } from 'lucide-react'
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
    <Page role="citizen" backTo="/citizen/home" layout="form" navigation={<BottomNav role="citizen" />}>
      <h1>SOS request form</h1>
      <DemoNotice>Local preview only. Nothing is sent to a rescue team. Use fictional details.</DemoNotice>
      <div className="location-notice">
        <div className="section-heading"><strong>Current location</strong><span className="field-help">GPS not connected</span></div>
        <div className="location-value"><MapPin aria-hidden="true" /><span>No location captured in this demo</span></div>
      </div>
      <form className="form-stack" noValidate onSubmit={submit} aria-busy={busy}>
        <ChoiceField legend="Emergency type" name="emergency" labels={{ "Medical emergency during flooding": "Medical emergency", "Building damage during flooding": "Building damage", "Other flood emergency": "Other" }} value={emergency} onChange={setEmergency} choices={['Trapped by floodwater', 'Medical emergency during flooding', 'Building damage during flooding', 'Other flood emergency']} />
        <ChoiceField legend="Reported urgency" name="urgency" value={urgency} onChange={setUrgency} choices={['Not sure', 'Low', 'Moderate', 'High']} help="Your assessment, not a calculated rescue priority." />
        <ChoiceField legend="Water level around you" name="water" value={waterLevel} onChange={setWaterLevel} choices={['Not sure', 'Ankle deep', 'Knee to waist', 'Above waist']} />
        <div className="field">
          <label htmlFor="people">Number of people affected</label>
          <input ref={peopleInput} id="people" type="number" inputMode="numeric" min="1" step="1" value={people} onChange={(event) => setPeople(event.target.value)} aria-invalid={Boolean(errors.people)} aria-describedby="people-error" />
          <p id="people-error" className="field-error" role="alert">{errors.people}</p>
        </div>
        <fieldset className="choice-group">
          <legend>Additional support <span className="optional">Optional</span></legend>
          <div className="support-grid">
            {vulnerableGroups.map((group) => (
              <label className="check-row" key={group}>
                <input type="checkbox" checked={vulnerabilities.includes(group)} onChange={(event) => setVulnerabilities(event.target.checked ? [...vulnerabilities, group] : vulnerabilities.filter((value) => value !== group))} />{group}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="field upload-field">
          <label htmlFor="photos">Supporting photos <span className="optional">Optional</span></label>
          <input ref={photoInput} id="photos" type="file" accept="image/*" multiple onChange={(event) => setPhotoNames(Array.from(event.target.files ?? []).map((file) => file.name))} aria-describedby="photo-help" />
          <p id="photo-help" className="field-help">Select sample images. Only filenames are displayed; nothing is uploaded.</p>
          {photoNames.length > 0 && (
            <>
              <ul>{photoNames.map((name, index) => <li key={`${name}-${index}`}>{name}</li>)}</ul>
              <button className="text-button" type="button" onClick={() => {
                setPhotoNames([])
                if (photoInput.current) photoInput.current.value = ''
              }}>Remove photos</button>
            </>
          )}
        </div>
        <div className="field">
          <label htmlFor="description">Situation description</label>
          <textarea ref={descriptionInput} id="description" placeholder="Describe your situation and the help needed" value={description} onChange={(event) => setDescription(event.target.value)} aria-invalid={Boolean(errors.description)} aria-describedby="description-help description-error" />
          <p className="field-help" id="description-help">English, Bahasa Malaysia or mixed language is welcome.</p>
          <p id="description-error" className="field-error" role="alert">{errors.description}</p>
        </div>
        <div className="form-actions">
          <button className="button primary" type="submit" disabled={busy}>{busy ? 'Creating local preview…' : 'Request rescue'}</button>
          <p className="field-help">This demonstration does not send a request. In the full service, admin review and volunteer acceptance follow receipt.</p>
        </div>
      </form>
    </Page>
  )
}
