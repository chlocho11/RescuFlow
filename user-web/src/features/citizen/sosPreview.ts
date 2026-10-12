// Form values for the local UI demonstration, not a Firestore schema.
export type SosPreview = {
  emergency: string
  urgency: string
  waterLevel: string
  people: number
  vulnerabilities: string[]
  description: string
  photoNames: string[]
}
