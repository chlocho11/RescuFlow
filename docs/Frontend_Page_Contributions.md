# Frontend page-by-page contribution record

Owner-directed frontend redesign, 15 October 2026. This records actual local Git commits in their implementation order. Each page or shared route variant was inspected and committed before work moved to the next page. Follow-up corrections have their own commits. No commits were pushed or deployed.

Baseline: `ff5646d` records the existing frontend implementation before this redesign; unrelated working-tree changes and `/mobile` were excluded.

| Step | Commit | Commit time | Change |
| --- | --- | --- | --- |
| 1 | `65789ce` | 2026-10-15T16:46:46+08:00 | design(citizen): rebuild Home with native iOS composition |
| 2 | `44db895` | 2026-10-15T16:48:59+08:00 | design(settings): rebuild native inset rows and navigation |
| 3 | `0f16594` | 2026-10-15T16:52:54+08:00 | design(citizen): rebuild Preparedness as segmented guidance list |
| 4 | `2a9dab2` | 2026-10-15T16:54:07+08:00 | design(citizen): rebuild Emergency Contacts detail page |
| 5 | `67dee5c` | 2026-10-15T17:01:16+08:00 | design(citizen): rebuild About as native information detail |
| 6 | `8a71c74` | 2026-10-15T17:03:24+08:00 | design(profile): rebuild native account identity and edit rows |
| 7 | `aaa6b79` | 2026-10-15T17:05:10+08:00 | design(citizen): rebuild rescue detail navigation and report hierarchy |
| 8 | `49e2d6f` | 2026-10-15T17:08:08+08:00 | design(citizen): rebuild Track as native grouped request list |
| 9 | `fce97fe` | 2026-10-15T17:13:51+08:00 | design(citizen): rebuild SOS intake with native form groups |
| 10 | `490fbe5` | 2026-10-15T17:14:49+08:00 | design(citizen): rebuild request acknowledgement page |
| 11 | `a9372f8` | 2026-10-15T17:16:38+08:00 | design(citizen): rebuild Alerts with native title and view selector |
| 12 | `6922152` | 2026-10-15T17:17:52+08:00 | design(citizen): rebuild alert and rescue update detail views |
| 13 | `1bbd9e2` | 2026-10-15T17:19:51+08:00 | design(chat): rebuild Messages-style conversation and composer |
| 14 | `3691c55` | 2026-10-15T17:21:43+08:00 | design(auth): rebuild Citizen and Volunteer phone access screens |
| 15 | `ad9be3e` | 2026-10-15T17:34:55+08:00 | design(map): rebuild full mobile map and bottom information panels |
| 16 | `3c1d98c` | 2026-10-15T17:37:04+08:00 | design(volunteer): rebuild Home and grouped mission previews |
| 17 | `ddc7c62` | 2026-10-15T17:38:16+08:00 | design(volunteer): rebuild Missions and Activity list views |
| 18 | `72deca8` | 2026-10-15T17:39:58+08:00 | design(volunteer): rebuild Mission Details around progress and actions |
| 19 | `b53cc18` | 2026-10-15T17:41:05+08:00 | design(volunteer): rebuild More as native grouped destinations |
| 20 | `0dde4ca` | 2026-10-15T17:42:16+08:00 | design(volunteer): rebuild application status detail page |
| 21 | `6986602` | 2026-10-15T17:43:43+08:00 | design(volunteer): rebuild application as grouped native form |
| 22 | `821ddb0` | 2026-10-15T17:45:43+08:00 | design(admin): create desktop Settings workspace |
| 23 | `772aecc` | 2026-10-15T17:47:28+08:00 | design(admin): refine Overview queue hierarchy and panels |
| 24 | `fef5cd1` | 2026-10-15T17:48:48+08:00 | design(admin): pair Live Operations map with assignment queue |
| 25 | `904a68e` | 2026-10-15T17:50:56+08:00 | design(admin): refine SOS and Mission queue table composition |
| 26 | `3af12d5` | 2026-10-15T17:55:29+08:00 | design(admin): clarify evidence and assessment review panels |
| 27 | `e1b138a` | 2026-10-15T17:57:33+08:00 | fix(volunteer): preserve assignment status in mission list rows |
| 28 | `532bab0` | 2026-10-15T17:58:45+08:00 | design(admin): integrate Volunteer queue filters and application table |
| 29 | `d9f1f8b` | 2026-10-15T18:00:05+08:00 | design(admin): align credential evidence and application decisions |
| 30 | `2b7e566` | 2026-10-15T18:01:19+08:00 | design(admin): refine Data Sources health and freshness table |
| 31 | `c79065c` | 2026-10-15T18:02:33+08:00 | design(admin): clarify source diagnostics and sync history |
| 32 | `47b5777` | 2026-10-15T18:08:42+08:00 | design(admin): rebuild Activity as dated event table |
| 33 | `00de334` | 2026-10-15T18:09:54+08:00 | design(admin): rebuild Operations access entry page |
| 34 | `aa17e81` | 2026-10-15T18:11:17+08:00 | design(admin): refine desktop Alerts workspace |
| 35 | `f511054` | 2026-10-15T18:12:16+08:00 | design(admin): refine warning detail information hierarchy |
| 36 | `a3e5939` | 2026-10-15T18:13:22+08:00 | design(admin): refine read-only mission communication record |
| 37 | `5353f87` | 2026-10-15T18:17:26+08:00 | fix(map): align labels with system typography and selected view |
| 38 | `e1c6fce` | 2026-10-15T19:13:11+08:00 | design(volunteer): align restricted access state with native navigation |

Use `git show <commit>` to inspect a step. Shared page variants (phone access for both roles, Missions/Activity, queue/detail variants) are identified in the commit messages. Shared support components are included with the first page that uses them.

The implementation remains connected to replaceable synthetic service interfaces. Firebase authentication, persistent backend security, atomic assignment and external feeds are not established by these design commits. Browser visual checks are desktop phone-size previews, not real-device certification.

### Volunteer Home revision — 26 October 2026

| Commit | Contribution |
| --- | --- |
| `ad1876d` | Extract actual Citizen Home content for reuse without changing its visual layout. |
| `d8830bd` | Volunteer Home, shared Home header and timeline, acknowledged availability control, compact side panel and isolated development preview. |
| `36c56f3` | Shared awareness page destinations preserve Volunteer context; operational guards remain intact. |

Review entry: `/dev/preview/volunteer-home`; idle example: `?mission=none`. Mission data is
illustrative and availability changes remain in memory. The operational source reports
unavailable until trusted backend integration. The application form, remaining mission
screens and persisted approval flow are separate increments. Full verification notes are
in the whole-app design migration plan.
