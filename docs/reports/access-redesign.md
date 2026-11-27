# Access, SOS and Track redesign verification

Local verification on 27 November 2026.

| Local commit | Implemented change |
|---|---|
| `02f8ef5` | Inline progress on the active email or Google sign-in button |
| `f0410c3` | Delayed Volunteer access illustration on slow checks, using the supplied role artwork |
| `1012c40` | Confirmed document counts, application saving state and upload instructions |
| `36d5441` | Direct Citizen return to Home, SOS, Track or the saved-town preference after confirmed onboarding |
| `879aea0` | Pending indicator on Submit SOS |
| `d7771c4` | Citizen case detail sheet with case title, submission time, status timeline and available Volunteer details |
| `23b1a8c` | Reuse of the UID-scoped application status query in Volunteer updates |
| `8791dd1` | Phone-width form grouping, touch sizing, reduced-motion transitions, loading-state tests |

## Controlled checks

- The six-suite access, onboarding, SOS and Track regression run passed 48 tests. The pending-state suite covered a failed sign-in and retry, delayed loader display, document completion counts, and keeping the application form available after an unconfirmed receipt.
- The access destination and saved-profile suites passed six tests, including the complete `/settings#town-preferences` destination and refusal of other Settings fragments. The onboarding service suite passed 11 tests, including ownership, access status and the restricted status-only query.
- The user-web production build completed. Vite reported a bundle-size advisory.

## Browser checks

- Chrome emulation used a 320 × 700 viewport, a touch pointer and reduced motion. The Citizen sign-in screen measured 320 px across and its submit button measured 56 px high. Opening Sign up navigated to the Citizen signup form without horizontal overflow. Volunteer sign-in also fit the viewport.
- The Volunteer application preview displayed both document instructions and a 56 px submit button. The actual file inputs fit within the form.
- In the Track preview, selecting an existing sample case opened its sheet at the bottom edge of the viewport. Reduced motion disabled the entrance animation. Pressing Enter on a focused case moved focus to Close. Escape closed the sheet and restored focus to that case.
- Remote provider delivery, real document submission, real rescue dispatch and physical-device behaviour require separate evidence. These checks used local routes, controlled services and existing labelled preview records.

The SOS palette follow-up was checked in the same 320 px Chrome preview. The primary action, selected SOS option text and border, and Track cancellation control resolved to RGB 32, 93, 168. The selected SOS option and Track filter used the shared pale blue RGB 237, 244, 253. Track had no horizontal overflow.
