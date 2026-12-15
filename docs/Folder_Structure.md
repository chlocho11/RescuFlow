# Frontend folder guide

The active applications remain `user-web` (Citizen and Volunteer) and `admin-web` (Administrator). Run each application's existing npm commands from its own folder.

Inside each application's `src`:

- `app/`: application routes, providers and layouts.
- `pages/`: individual route screens, with their page styles nearby. User screens are grouped by Citizen, Volunteer, authentication and common destinations.
- `components/`: reusable interface components. The Admin app also imports the user app's existing shared components; no new shared package is introduced.
- `styles/`: shared styles and a stylesheet manifest preserving the previous cascade order.
- Tests remain beside their components, with shared test setup, domain tests and the Admin integration test in `user-web/src/test/`. The user app's test configuration runs both applications' tests using the existing shared test dependencies.

`dev-mocks/` contains the existing synthetic scenarios and local service adapter, formerly named `prototype/`. Renaming this folder does not add real authentication, persistent server storage or production mission locking.

`docs/` contains project documentation. Historical contribution documents retain the paths used at the time of those contributions.

The historical Flutter prototype was retired on 15 December 2026. Its `mobile/`
source is available in Git history at `3a183ca`. Citizen and Volunteer use
`user-web/` on phones.
