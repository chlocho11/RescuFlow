# RescuFlow visual direction

Approved for the role-selection screen on 6 October 2026.

The interface serves citizens seeking flood information or rescue and volunteers
responding to validated missions. Role selection precedes authentication.
Citizen phone/password and Volunteer ID/password flows remain as specified in CP1;
new volunteer accounts require administrator approval.

## Initial tokens

- Background: #F6F8FA
- Primary text: #182B3A
- Secondary text: #526271
- Citizen identity: #B44343
- Volunteer identity: #244F80
- Border: #D9E1E5
- On filled role actions: #FFFFFF
- Error colours use Material's separate semantic error roles, not Citizen identity.

Source Sans 3 is bundled locally: 400 for body text and 600 for headings/actions.
The initial type scale is headline 32, brand/title 24, action 18, and body 16 logical
pixels, respecting system text scaling. Use Material type roles through the theme.

## Composition

A left-aligned wordmark, one clear heading, a short instruction, and two full-width
role actions. Citizen appears first; Volunteer remains equally legible and distinct.
Use Material icons and explicit text, never colour alone. Role panels use 16-pixel
corners, 24-pixel internal padding, and a 16-pixel gap. No gradients, hero images,
shadows, entrance animations, or decorative emergency-service emblems.

Safe areas, scrolling, and a maximum content width of 480 logical pixels keep the
screen usable on narrow phones and larger displays. Touch targets exceed 48 logical
pixels. The present direction is light; a future dark scheme requires a separate
review and is not implemented as a quick colour inversion.

## Scope

Only role selection is visually designed. The two login pages remain neutral
routing placeholders. No final login design, emergency scoring palette, Firebase,
or role authorization is implied by these tokens.

Font source: https://github.com/adobe-fonts/source-sans/tree/release/TTF
Licence: mobile/assets/fonts/LICENSE.md
