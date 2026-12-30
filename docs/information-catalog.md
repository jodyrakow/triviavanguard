# NextGen Information Catalog
Date: 2026-12-30. Status: initial conceptual inventory for collaborative review. Not a physical schema, migration plan, storage decision, or implementation. Existing agreed design rules remain authoritative; assignments and examples below are proposals unless explicitly noted.

## Purpose
Establish a discrete, durable inventory of information needed across Creative Studio, Show/Rundown Builder, Mission Control, audience Display, scoring, and historical reporting. Inventory what is needed before deciding tables/fields, storage systems, or UI layout. One logical item can be presented in several places without maintaining duplicate editable copies.

For each item, capture: stable catalog reference; meaning; logical owner/scope (e.g. question vs answer vs event question); cardinality and optionality; existing source/field and migration gap; authoritative source (TBD); authored/imported/generated/computed/runtime classification; editor and access rights; visibility surface(s) and phase/reveal condition; version/history expectations; status and acceptance checks. These are catalog metadata, not necessarily application columns. Avoid treating presentation placement as storage ownership.

## Initial inventory by domain
| Domain | Information items (candidate inventory; split into individually reviewed entries) |
|---|---|
| Knowledge and research | Original captured text, links, attachments, capture timestamp/channel/contributor, unverified factoid assertion, contextual notes, source/citation, verification status/date, time-dependence, entity name/type/aliases, relationships and provenance, related facts/questions, AI suggestions and review status, category ideas, derived search index/embeddings. |
| Trivia content | Question prompt and variants; display text vs spoken wording override (if needed); answer and acceptable variants; scoring criteria, partial-credit/bonus rules, numerical tolerances where applicable; question notes, answer notes, pronunciation (question/answer-specific), flavor text, host script/cues, source and verification, question type, point value defaults, difficulty and tags/themes, linked entities; category title, public description, host-only instructions, category membership/order where appropriate, secret/reveal policy. |
| Media and creative assets | Original image/audio/video/document, version, source and rights/provenance, metadata/duration/dimensions, storage key and local cache integrity, alt text/caption where appropriate, attachment relationship and order, clue/answer/category/overlay role, crop/fit/focal point, playback/trim/volume settings, handout template/layout, brand assets, generated print-ready handout and answer key, artifact/version. Media file and its usage/presentation settings are distinct. |
| Show definition | Show/event name, date/time/time zone, venue, format/template, lineup, segments, category blocks, answers blocks, results blocks, custom messages/slides, authored rundown labels and production steps, ordered references to exact content versions, step-specific public content and private HUD context, question/category overrides, display/reveal policy, timer defaults, prizes, announcements, handout and answer-key references, readiness/preflight, release metadata. |
| People and access | Identity, roles, host assignment, venue details, release gate, access status and audit, team identifier/name/roster if needed, event team participation, permissions, contributor attribution. No credentials/password contents in general catalog. |
| Live production | Active step, queued next, audience-visible program state, private host inspection state, timer elapsed/remaining/running/paused, selected media, playback state, image expansion/overlay, repeat mode, display acknowledgments, controller/fallback path, local/shared synchronization health. Separate show definition, shared production state and host-local state. |
| Scoring and results | Scoring scope and membership, event question occurrence, team participation, evaluation state (unscored vs evaluated), raw response if supported, awarded points, possible points, partial/bonus/adjustments and reason, scoring revision and actor, durable operation/acknowledgment/conflict state, completeness, computed totals, tie-break inputs and rules, computed placings, finalized result version, publication state. Scoring scopes independent of rundown organization. |
| History and feedback | Exact presented question/category/media versions, event/show usage and occurrence, usage dates, attempts and performance metrics with defined denominator, final scores/placings, corrections/audit, question flags, host notes, audience feedback, issues, post-audience closeout state and optional downstream publication record. |

## Pilot: question/category information and surfaces
Proposed example assignments, to be reviewed line-by-line. "Host" includes private HUD/inspection as appropriate, not a second audience render. Admin sees authoring information; host access still requires readiness, assignment and release. Audience only receives explicitly authorized public content for active phase, not hidden answers/notes via payloads. Exact layouts and host visibility of notes remain open.

| Logical information | Belongs to (conceptual) | Candidate surface / timing |
|---|---|---|
| Question text | Question/version | Creative Studio; audience question phase; host Now Showing (same Display); private inspection; optionally answer key. |
| Spoken wording override | Question or event occurrence | Private host script when different from displayed prompt; optional, avoid duplication. |
| Answer text | Answer / question-answer link | Host private answer context subject to concealment controls; audience only at authorized reveal; answer key. |
| Acceptable alternate answers | Question-answer/scoring context | Private host/scoring guidance, not automatically public. |
| Scoring criteria / point defaults | Question/scoring definition | Builder, host private context and Scores; event-specific override if appropriate. |
| Question notes | Question/version | Creative/author notes or host question context; distinguish audiences by intent, not vague field names. |
| Answer notes | Question-answer context | Private answer/scoring guidance; reveal only if explicitly public. |
| Pronunciation guide | Specific word/name or question/answer usage | Private HUD/inspection at relevant phase; reusable entity pronunciation with possible context override proposed. |
| Flavor text / extra fact | Content linked to question/answer | Host script; optionally public after reveal if authored as such. Default and desired reveal rules TBD. |
| Source/citation | Factoid/question/asset | Creative/editorial verification; host access TBD; not automatically shown. |
| Clue image(s) | Asset + attachment usage | Audience question phase, Now Showing, handout when selected. Ordered; fit and phase policy. |
| Answer image(s) | Asset + attachment usage | Audience at intended reveal stage; private inspection as permitted. Do not guess role solely from number of images. |
| Audio clue / answer audio | Asset + usage | Host playback controls; audience audio only when triggered/authorized. Distinct from production navigation. |
| Question type | Question/occurrence | Builder and appropriate host controls; not automatically public. |
| Category title | Category/version or occurrence title override | Audience intro and applicable question/answer layouts; host rundown as authored; handout. |
| Category description | Category/version | Audience intro/template/handout; host preview. |
| Category host instructions | Category/occurrence | Private HUD at relevant step. |
| Category image(s)/audio | Asset + category usage | Category intro/other explicitly assigned phase; handout where selected. |
| Category membership/order | Category definition or show occurrence | Builder, production sequence and handout; score scope is separate. |
| Secret/reveal rules | Category or occurrence/step policy | Builder/host; audience only at authorized moment. |
| Show question label/number | Event occurrence / authored rundown step | Run grid (verbatim labels per agreed design), audience where configured, answer key, scoring grid. |
| Event-specific content override | Occurrence/version | Surface follows underlying information; record exact delivered version; do not silently alter reusable source. |
| Question usage and performance | Historical event occurrence/derived aggregates | Creative discovery/analytics; not live audience content by default. |

## Illustrative logical relationships
A factoid can inspire multiple question variants; a question can reference multiple factoids, entities, sources and media usages. A reusable category may collect questions; a show selects occurrences with a particular order and version. A production step references content and separately specifies public presentation, private HUD and available host actions. Answers Blocks may reference multiple earlier Category Blocks without duplicating questions. Scores refer to event team and scored question occurrence in independent scoring scopes. Historical records must preserve exactly what was presented, even if reusable content changes. Cardinalities and override/versioning rules need explicit approval.

Example: a question has a clue image and answer image; the image files are assets, the attachment roles/orders are associations, the reveal policy is presentation configuration, and the currently visible image is live state. They are not interchangeable. Now Showing is the agreed actual Display view; HUD is distinct private context. Up Next is a separate host preview, not duplicated in HUD.

## Creative capture follow-up
User clarified that Obsidian was never a desired tool; exclude it from the proposed workflow. Original factoids currently captured across scattered locations. User wants one consistent way/place to collect them. Preserve prior manual Entities work and reduce manual linking via candidate automated entity extraction, matching, deduplication review and relationship suggestions. Proposed Factoid Inbox accepts text, screenshots, photos, source links, voice notes, category ideas and incomplete questions, preserving original input and provenance. Proposed entry points: in-app capture, iPhone Share/Shortcuts, Siri/dictation and dedicated SMS/MMS (e.g. Twilio, provider/cost/registration not approved). All converge on one inbox. Restrict submitters, acknowledge only successful durable receipt, duplicate-safe processing, review unverified claims, retain reliable source links; no automatic assumption of facts or bulk source writes. User expressed enthusiasm; detailed scope and implementation not finalized.

## Storage and delivery boundary (working direction)
Current Airtable Content is read-only for NextGen and authoritative for current creative authoring while evaluating alternatives; preserve existing source IDs and original records. Independent NextGen Supabase is the intended operational/historical foundation; exact authoritative content store, index and asset storage approach remain undecided. Media bytes and metadata may reside in different storage systems; require independently accessible, versioned media and eventual offline resilience. No existing Rebuild resources may be modified. No external AI transfer or subscription purchase authorized by this document.

## Review sequence
1. User reviews question and answer inventory first (including differences among editorial notes, host cues, public flavor text, answer acceptance and pronunciation).
2. Map each entry to source fields read-only, identify missing fields and distinguish known current behavior from desired behavior.
3. Specify question/category/step media and public/host visibility by phase, including overrides, secret categories and reveal controls.
4. Extend the detailed inventory to remaining domains; define cardinality, required/optional/default, edit permissions, versions, historical retention and derived items.
5. Only after agreement, propose conceptual relationships, then physical data dictionary and storage ownership, migration copy/verify, independent environment requirements and acceptance/regression tests.

Open questions: which notes are existing editorial vs read-aloud cues; how public flavor text is selected; question versus answer pronunciation; whether same text serves multiple surfaces; answer-concealment behavior; reusable vs show-specific category order and settings; use of alternate answer and scoring rules; media phase/attachment role policy. No implementation or tests run; not a complete audit of all existing Airtable fields or legacy functionality.
