# Project status — 2026-11-27

Phase: foundation and environment verification. No application implementation authorized by this status.

## Completed
- ChatGPT project setup confirmed by user.
- next-generation branch confirmed; minimal React/Vite scaffold.
- Separate local clone and Codex read-only verification reported by user.
- GitHub, Netlify and Supabase connector reads successful; Airtable previously inventoried.
- Production isolation principle agreed.
- Local documents synchronized at e20fba5 per Codex report; clean working tree.
- Independent Supabase project created and verified healthy: amiycegrjuthebidynrl, Ohio, quoted $0/month, explicitly authorized.

## Blockers and next steps
- Independent Netlify site remains pending; confirm naming, costs and permissions.
- Verify scoped credentials and deployment isolation before application writes.
- Existing Supabase project association with Rebuild not fully verified; treat as protected.
- Complete functional inventory and preserve historical data requirements.
- Establish conceptual domain model before physical schema; scoring and historical data are priorities.
- Verify branch protection, scoped credentials, deployment isolation and local documentation synchronization.
- Establish acceptance criteria and regression testing before implementation.

## Verification
Read-only environment discovery performed. No application tests run. Only the authorized new Supabase project was provisioned; existing infrastructure was not modified. No application schema changes. Cost policy: prefer existing free tiers; obtain explicit approval for additional costs.

## Design progress — 2026-12-18
- Agreed: hosts access content only when Ready, assigned, and separately released; administrator lifecycle separate from host Mission Control navigation (Run, Teams, Scores); Scores has a Scoring HUD; lifecycle Run renamed In Progress.
- Agreed: live question flagging for review during show closeout.
- Proposed: manual or scheduled host release; exact release timing, naming and overrides TBD.
- Deferred: post-audience event closeout, final scores/placings publication destination (Airtable only if separately approved), host feedback, audit and correction workflow.
- See [host access and event closeout design record](docs/decisions/host-access-and-event-closeout.md). Next: discuss identity/role model, precise permissions, state transitions and acceptance tests before authentication/schema implementation.
- Documentation-only change; no code, infrastructure or production modifications; no application tests run.

## Design progress — 2026-12-28
- Creative Studio is an approved design direction for administrators: knowledge discovery and creative media preparation, with no migration decision.
- Explore Canva Autofill versus native handout generation using a representative copy of an existing template; investigate authorized audio clip preparation. See [Creative Studio design record](docs/decisions/creative-studio.md).
- Canva connector proof of concept passed: two text fields and ten image fields populated in a new design; original brand template untouched. Visual crop/text fit and print/PDF export still pending. No NextGen runtime implementation or independent API access validated. Next: review populated proof of concept and test a representative handout. Existing infrastructure and source records remain untouched.

## Scoring integrity follow-up — 2026-12-30
- Rebuild incident reported 2026-12-29: 8 teams, cohost scoring Round 2 in Team Scoring Mode, two teams' scores largely/entirely absent after refresh; manual reentry required. Exact cause remains unconfirmed.
- Read-only code review identified silent save failures, all-team implicit incorrect writes, unprotected cell upserts and nonpaginated/incomplete-load risks. Netlify logs not accessed (reauthentication required). No production changes authorized or made.
- NextGen proposal: explicit unscored vs evaluated-zero, focused-cell-only forward scoring semantics, completeness indicators per scoring scope/team in Scoring HUD, and independent acknowledged save/synchronization status. Preserve durable queue/conflict protection requirements, efficient keyboard workflow and independent scoring scopes.
- See [scoring integrity, completeness and save confirmation](docs/decisions/scoring-integrity-and-completeness.md) for evidence, candidate acceptance/regression tests and separately pending Rebuild remediation. Design only; no code/schema changes or tests run. Discuss and approve detailed interaction/closeout rules before implementation.

## Knowledge discovery exploration — 2026-12-30
- Read-only Content inventory: 20,271 Questions, 13,248 Answers, 5,522 Entities, 1,103 Categories; existing entity relationships and question metadata form a useful baseline. No standalone Factoids/Knowledge table found in accessible TriviaVanguard bases; clarify actual factoid capture workflow.
- Existing search sampled; proposed isolated hybrid search/entity relationship/RAG pilot, evaluated against current workflow before deciding migration, indexing model or spending. See [Creative Studio design record](docs/decisions/creative-studio.md). No implementation, transfer of corpus, schema or production writes. No search benchmark run.

## Information catalog and capture workflow — 2026-12-30
- User requested discrete inventory of information types across content, show creation and presentation; separate logical ownership from storage, UI surfaces and reveal timing. Created [initial NextGen Information Catalog](docs/information-catalog.md), eight conceptual domains and a candidate question/category surface matrix. Draft for review, not physical schema or exhaustive legacy audit.
- User clarified Obsidian is not desired; exclude it. Factoids currently scattered; preferred unified capture and reduced manual entity linking. Factoid Inbox with direct, iPhone sharing/dictation and SMS/MMS capture is proposed; no provider/cost approval or implementation. Preserve original submissions and existing entity work.
- Next: review question/answer information and visibility item by item, map existing Airtable fields read-only, extend inventory and approve conceptual relationships before schema/storage decisions. No application changes/tests, deployment, migration, external AI transfer or production infrastructure writes.

## Rebuild bundle baseline — 2026-12-30
- User selected Rebuild's show bundle as the starting point for the Information Catalog. Read-only static review at Rebuild commit 9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe: 23 question, 13 category, 17 show config and 6 team properties plus bundle hierarchy/metadata. [Verified code inventory](docs/rebuild-show-bundle-inventory.md) lists actual property names, Airtable mappings and selected consumers. Identified gaps including answer notes absent from bundle and disabled HUD row, category pronunciation not passed on reviewed nav path, and conditional rather than explicit asset-role reveal behavior.
- Next: review actual question and category items against authoring fields read-only and classify preserve/clarify/add/derive/retire; follow with operational/score/history inventory. No Rebuild writes, no live endpoint calls, no source data changes or runtime tests. Documentation only; no schema or storage decisions.

## Rundown-first catalog correction — 2026-12-30
- User explicitly retired older supplementary-text terminology; removed from active Information Catalog and bundle review. No replacement field assumed.
- User questions separate question/category notes because they share HUD placement. Common host-facing Notes type resolved by active Production Step proposed; association, reuse, overrides, editor/private/public roles and physical storage remain open.
- Re-anchor catalog work in existing drag-and-drop Rundown Builder and established Segments, Category Blocks, Answers Blocks, Results Blocks, Production Steps, authored labels, step-specific audience and private HUD context, independent scoring scopes. Rebuild bundle is evidence only, not the target model. Next: concrete builder walkthrough; confirm prior vocabulary/layout before further field or schema proposals. Documentation only; no app or production changes/tests.

## Real-content Mission Control rehearsal proposal — 2026-12-30
- User wants near-term relief from assembling shows in Airtable and asked about using tonight's existing bundle to prove out NextGen host interface before settling permanent storage design.
- Read-only Airtable access verified two event records, each with 8 linked category records and 31 linked question records; retrieved all 16 categories and 62 questions and verified every question's category belongs to its event. Each event has 10 question-image and 5 question-audio attachments; attachment URLs/bytes/playback not verified. No live Rebuild endpoint called, no team/scoring data accessed, no write to source, no live quiz content or attachment URLs committed to GitHub.
- Proposal for discussion: independent/private one-time rehearsal snapshot from Shows, ShowCategories, ShowQuestions; a disposable import adapter maps source content into minimal NextGen production steps, using established Rundown terminology. Rehearsal program state stays independent, with synthetic scoring/team state or deferred scoring; no shared live control, public deployment or permanent Supabase schema required for this first test. Preserve source IDs and ordering; do not treat legacy bundle shape as target model. Test actual Display render, HUD/Notes, GO/BACK, category/questions/answers, timer and authorized attachments; basic mapping completeness confirmed, runtime not implemented/tested. Private real content must not enter repo, public preview or unrelated service. Media access/expiry, mapping of special formats, and source freshness remain to be validated. 
- Next: agree scope of first private rehearsal prototype and then implement/verify in isolated NextGen only; use findings to guide minimal vertical slice from Rundown Builder to host interface and later production-ready persistence, scoring and permissions. No environment or subscription changes.

## Private real-content rehearsal — 2026-12-30
- User approved a private Game 1 rehearsal (not deployment/production use) and reaffirmed script/introduction must be a chunk in the Rundown Builder. Retrieved read-only Airtable settings including scoring mode (adaptive pooled), contribution, timer default, host/cohost, start times, description, prizes and template. Live Supabase settings/overrides were neither queried nor changed.
- Read-only Rebuild inspection: hostScript/scriptSections in App.js dynamically generate script from settings, question mix, announcements, prizes and rule content; rulesItems.js defines ordered audience rule slides. Rehearsal reconstructs script from source defaults and includes editable draft, seven rules steps and corresponding private cues under proposed Opening Block name. [Rundown vocabulary cheat sheet](docs/rundown-vocabulary.md) records established terms versus opening naming proposal.
- Private standalone HTML artifact assembled from branded Mission Control shell and snapshot of 8 categories/31 question records, 10 image and 5 audio attachment references. Adapter constructs Welcome, Game 1, Final example segments; 7 ordinary category intros, 30 ordinary prompts/answers, one tiebreaker prompt/answer, opening intro and 7 rule steps = 77 steps. Sequence (visual prompts individually, one Answers Block, tiebreaker at end) is a rehearsal assumption, not approved show format. Uses source IDs/order and host-edited values where returned. No live teams/scoring, results engine, settings persistence, remote Display link, or production state. Local popup Display shares renderer; not browser-verified; snapshot media URLs may expire and bytes/playback unverified. Editable opening draft in memory only.
- Reusable source template without snapshot saved outside deployable public directory at [prototypes/rehearsal/mission-control.template.html](prototypes/rehearsal/mission-control.template.html); substitute __PRIVATE_SNAPSHOT_JSON__ with JSON serialized safely for a script tag (escape less-than, greater-than and ampersand), only in a private local file. Do not commit real snapshot or media URLs. This is not integrated with React scaffold or a permanent schema. Actual private HTML delivered separately in user's saved files.
- Verification: mock-DOM Node checks passed for 77-step assembly, 31 paired question/answer occurrences, prompt vs reveal gating, default timer and state transitions, draft retention, private selection, repeat preservation, settings and glossary initialization. Browser tests attempted but Chromium binary unavailable; actual layout, popup synchronization, timer timing, Safari and media playback not verified. No automated production testing or deployment. No Rebuild/Airtable/Supabase/Netlify writes. Next: open private rehearsal for user review; verify UI and media, refine Opening Block + Rundown Builder, then design storage and operational reliability.

## First Safari rehearsal feedback — 2026-12-30
- User reports no obvious way to start show progression (only timer Start), Display/HUD styling not on-brand, and visual category not cycling. Reproduced causes by static template review: program initializes at step 0 and GO/Right Arrow advances without an explicit pre-show/start state; template's Google Fonts import is malformed and stage CSS explicitly overrides typography with Arial; visual questions were mapped to individual GO steps. Rebuild read-only App.js pushNavItem/handleGridCategoryClick confirms a questionCarousel launched at index 0 with autoCycle true. No browser verification performed this turn.
- Proposed corrections for user review: distinct pre-show state with conspicuous Start Show (activates first authored Production Step, then existing GO/BACK controls; timer remains independent); restore actual TriviaVanguard Display and HUD design reference, Questrial/Antonio and approved palette, verify font loading and layout in Safari; automatic progression as a general Rundown behavior (earlier one-step visual presentation proposal withdrawn; see restored decision below). Exact pre-show content/start label, progression controls and answer reveal behavior remain to confirm.
- Next: confirm the behavior with user and revise the isolated rehearsal (no live connections or permanent schema); add regressions for first-step activation, independent countdown, ordered wraparound, stop on exit, and actual browser/font/media checks. No prototype code changes this turn. No Rebuild, Airtable, Supabase or Netlify writes.

## Automatic progression correction — 2026-12-30
- Recovered October 9 NextGen discussion and May 19 historical workflow via prior-context search. User reaffirmed: remove standalone question-carousel concept/terminology; implement general automatic progression over an authored section of the Rundown at a set interval, with shared active question/step correctly updating for all hosts. October discussion allowed any compatible Block, optional looping, on-entry or live activation, and pause/stop/manual navigation. May workflow included category intro each loop, visual questions in order, historical eight-second default, other types manual, and forward leaving visual loop for next category.
- Withdraw the preceding proposal to collapse the visual category into one rotating Production Step. Retain distinct authored category intro and question steps and advance one authoritative show-wide position, deriving active Rundown highlight, HUD, Now Showing and Display. Current NextGen GO/BACK/exit/pause behavior needs precise confirmation; preserve the intent of the earlier forward-to-exit workflow without introducing a second cursor or special display mode. Keep timer/scoring separate.
- Updated Mission Control design decisions, vocabulary and Information Catalog. Requirements documented only; no updated prototype, multi-host sync, application tests, production changes, deployment or schema implementation this turn. Next: incorporate into isolated rehearsal and verify state transitions; multi-host acceptance requires independent NextGen shared runtime and tests.
