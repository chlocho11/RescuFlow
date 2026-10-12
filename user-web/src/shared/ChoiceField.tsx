export default function ChoiceField({ legend, name, choices, value, onChange, help, labels }: {
  legend: string
  name: string
  choices: string[]
  value: string
  onChange: (value: string) => void
  help?: string
  labels?: Record<string, string>
}) {
  return (
    <fieldset className="choice-group">
      <legend>{legend}</legend>
      <div className="choice-options">
        {choices.map((choice) => (
          <label className="choice-option" key={choice}>
            <input type="radio" name={name} value={choice} checked={value === choice} onChange={() => onChange(choice)} />
            <span>{labels?.[choice] ?? choice}</span>
          </label>
        ))}
      </div>
      {help && <p className="field-help">{help}</p>}
    </fieldset>
  )
}
