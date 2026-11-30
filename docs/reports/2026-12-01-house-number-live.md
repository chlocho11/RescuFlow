# New Citizen SOS → hosted AI → Admin — 1 December 2026

Owner authorised one new live call, maximum US$0.03 before tax, with no retries. Submitted one clearly labelled synthetic report through the actual signed-in Citizen SOS form on localhost, using a manually confirmed public Sunway University pin and a synthetic house-number label. No geolocation was requested and no photos were attached.

## Input and saved result

Original message:

> TEST ONLY - synthetic SOS. Kami dkt rumah no42, hujan lebat, but safe, water lvl not high. Ada 3 org, need evacuation.

Form: Evacuation help; 3 people; Ankle deep; Low reported urgency; no extra-help selection.

**Actual saved model cleanup:**

> The citizen says they are near house number 42. It is raining heavily, but they say they are safe and the water level is not high. There are 3 people, and they need evacuation.

Structured facts preserve house number 42, three people, heavy rain, the Citizen's statement that they are safe, qualitative water depth and the evacuation need. House number 42 was not treated as a victim count. Admin shows message water depth `not high` alongside form selection `Ankle deep`, with `Depth comparison unavailable`; the qualitative phrase does not prove an exact body-height depth or establish a contradictory depth range. No people-count conflict was invented. The original message expands correctly in the signed-in Admin card.

## Verification and accounting

- Actual Citizen form → review → one Submit SOS → confirmed durable receipt at 06:22 MYT.
- Hosted submission queue → secure Edge wake → Cloud Run → validated assessment → actual signed-in Admin card passed.
- Trusted read: one job, `succeeded`, one attempt, one saved assessment, one settled reservation. No paid retry, manual job reset, second SOS or offline result substitution.
- Model: `gpt-5.4-mini-2026-03-17`. Tokens: 490 input + 175 output = 665. Recorded model duration: 7,094 ms.
- Actual settled provider cost: **US$0.001155 before tax**, below the US$0.03 cap.
- Shared allowance after this test: 3 attempts / US$0.00311775 committed; US$1 / 100 calls / 28 January 2027 23:59 MYT cap unchanged.
- The active Admin browser viewport was 319 × 544; captured cleaned/original output without contact information. This was actual browser acceptance, not a controlled provider preview.

**Scope of pass:** the saved-SOS AI pipeline and this example's cleanup/extraction passed. Evidence coverage is **0 of 4**, because monitoring data is stale/missing and the synthetic location label cannot establish a confident district comparison. It does not prove weather alignment or report validity. Priority remains `Needs Admin review`; the model's reported `safe` wording is not a final operational priority. No approve/reject action was taken or claimed in this test.

One synthetic report retained under review: `0ee35184-ec86-4a44-8fa5-5b7375ed3627`. Existing reports were untouched. No implementation or hosted configuration change was needed during this test.

[Open actual Admin result](http://127.0.0.1:5174/admin/sos/0ee35184-ec86-4a44-8fa5-5b7375ed3627).

![Actual Admin cleaned and original message](evidence/2026-12-01-house-number-live/admin-cleaned-original.jpg)

Minimised trusted database evidence: [trusted-result.json](evidence/2026-12-01-house-number-live/trusted-result.json).
