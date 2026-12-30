# Rebuild Show Bundle — verified code inventory
2026-12-30. Read-only inspection of protected Rebuild at commit 9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe. Baseline evidence for [NextGen Information Catalog](information-catalog.md), not a proposed schema or commitment to inherit legacy behavior. No live function invocation, live show data, database writes, or runtime testing.

## Producer and structure
[fetchShowBundle.js](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/netlify/functions/fetchShowBundle.js) reads Shows, ShowCategories, ShowQuestions and ShowTeams from existing Airtable. The returned shape is showId, showName, showDate, totalQuestions, rounds[{round,categories:[{category properties,questions:[question properties]}]}], teams, config, meta (generatedAt, sortedBy, fieldsMode). Round/category hierarchy is a legacy assembly convention, not a NextGen scoring boundary. Categories are included via question grouping; do not assume standalone/category-only content is fully represented. Attachment arrays accept URL-bearing assets and carry url, filename, type, size, id (optional metadata). URL, association, role, and independent durable storage need separate review.

## Questions — 23 properties
Source: [producer lines 252–326](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/netlify/functions/fetchShowBundle.js#L252-L326). Names below are actual returned keys, not proposed field names.

| Bundle key | Airtable source or derivation | Meaning / review |
|---|---|---|
| showQuestionId | ShowQuestions record ID | Event question occurrence |
| showId | Show ID (normalized) | Event identity |
| questionId | Question link (normalized) | Reusable source question |
| questionOrder | Question order | Authored label/order distinction TBD |
| sortOrder | Sort order | Numeric ordering |
| questionType | Question type | Legacy type; category type also exists |
| showImageByDefault | Show image by default | Presentation default |
| autoRevealAnswerImage | Auto-reveal answer image | Reveal behavior, not asset role |
| faction | Faction | Special scoring/format association |
| questionText | Edited question if defined, else Question text | Effective wording |
| questionNotes | Edited question notes if defined, else Question notes | Effective notes; audience/purpose review |
| questionPronunciationGuide | Edited pronunciation guide if defined, else Pronunciation guide | Effective pronunciation; no separate answer guide |
| answer | Edited answer if defined, else Answer | Effective answer |
| tiebreakerNumber | Tiebreaker number | Numeric target, legacy fallback |
| questionImages | Question image attachments | Ordered attachment array, no explicit clue/answer roles |
| questionAudio | Question audio attachments | Ordered attachment array |
| pointsPerQuestion | Points per question | Numeric override/default |
| _edited | Edited by host | Effective edit indicator, not edit history |
| bonusAvailable | Bonus available | Scoring eligibility |
| bonusValue | Bonus value | Scoring value |
| maxBonuses | Max bonuses | Maximum bonus count |
| partialCreditAvailable | Partial credit available | Scoring eligibility |
| numParts | # of parts | Parsed integer count |

The producer does not supply distinct answerNotes, answer pronunciation, alternate accepted answers, sources or factoid/entity links. This is a statement about returned payload keys only; not evidence that corresponding source fields do not exist. Prior read-only Content inventory found question and answer notes, sources and linked entities. Host edit provenance, old versions, and separate authoring content are not carried by this effective-value shape.

## Categories — 13 properties
[Producer lines 188–226](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/netlify/functions/fetchShowBundle.js#L188-L226).

| Bundle key | Airtable source |
|---|---|
| showCategoryId | ShowCategories record ID |
| showId | Show ID |
| superSecret | Super secret |
| categoryName | Category name |
| categoryDescription | Category description |
| categoryNotes | Category notes |
| categoryPronunciationGuide | Category pronunciation guide |
| questionType | Question type |
| categoryImages | Category image attachments |
| categoryAudio | Category audio attachments |
| imageCarousel | Image carousel |
| round | Round |
| categoryOrder | Category order |

Note: categories in the returned round also contain a questions array. A reusable Category source record ID is not separately returned by this producer. Distinguish category membership and event arrangement from production and scoring scopes.

## Show configuration — 17 properties
[Producer lines 143–173](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/netlify/functions/fetchShowBundle.js#L143-L173).

| Bundle key | Airtable source or derivation |
|---|---|
| showId | Request parameter |
| showName | Show name or Name |
| showDate | Date |
| location | Location name |
| scoringMode | Scoring mode |
| pubPoints | Pub points |
| poolPerQuestion | Pool per question |
| poolContribution | Pool contribution |
| announcements | Announcements |
| timerDefault | Timer default |
| hostName | Host name |
| cohostName | Cohost name |
| startTime | Start time |
| showTemplate | ShowTemplate |
| totalGamesThisNight | Total # of games (default 1) |
| allStartTimes | Start times (comma-separated parsed array) |
| prizes | Prizes (comma-separated converted to newline-separated) |

Config may be empty if Show fetch fails. Runtime Supabase settings may override/initialize from this config; not a complete inventory of show settings. No inference about exact live values.

## Teams — 6 properties
[Producer lines 377–427](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/netlify/functions/fetchShowBundle.js#L377-L427): showTeamId (event participation record ID), showId (event), team (Team link), teamId (Team ID), teamName (normalized Team name), showBonus (Show bonus), isLeague (League). Other operational team properties may be loaded separately. No team scores in the producer's bundle.

## Selected downstream observations (static review)
- [App.js lines 2020–2150](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/src/App.js#L2020-L2150): builds a flattened navigation list based on category questionType, puts visual questions in a carousel, uses category/question titles, descriptions, notes, question pronunciation, question and category audio, image attachments, super-secret flag and scoring settings. Category pronunciation guide is supplied in bundle but not passed in this category navigation item; categoryImages and imageCarousel are likewise not passed by this particular path (does not establish no use anywhere else).
- [App.js lines 2323–2405](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/src/App.js#L2323-L2405): public category payload carries title, description, superSecret; question payload carries number, text, category, optional image array/index; answer mode stage 1 adds answer and stage 2 adds computed stats. Auto-reveal switch plus showImageByDefault and attachment count govern initial/answer image handling. Existing second-image behavior is conditional, not universally implied by multiple attachments. Separate explicit role/phase policy is a NextGen proposal.
- [App.js lines 3888–3900 and 4031–4060](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/src/App.js#L3888-L3900): host context uses category/question notes and question pronunciation, computed correctness/points, answer and other context. answerNotes is read in nav mapping but absent from bundle and its HUD row is disabled by literal false ([lines 4059–4068](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/src/App.js#L4059-L4068)). Do not assume it is an existing working feature.
- [QuestionsMode.js](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/src/QuestionsMode.js): category notes, question notes/pronunciation, question and category audio and edit controls. [DisplayMode.js](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/src/DisplayMode.js) consumes public payload rather than the entire authoring model. [AnswerKeyPanel.js](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/src/AnswerKeyPanel.js) constructs labeled/ordered answer list for printing/copying.
- [ScoringMode.js](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/src/ScoringMode.js) and [ResultsMode.js](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/src/ResultsMode.js) consume question scoring metadata, partial credit/bonus counts, faction and tiebreaker settings; operational scoring grid and results are separate from initial bundle.
- [App.js lines 1490–1580](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/src/App.js#L1490-L1580) initializes shared host/prize information from bundle and notes Supabase settings logic; [supaLoadShowSettings.js](https://github.com/jodyrakow/triviavanguard/blob/9ad69ac1a3d35bdea5c1aec5b43f38eaf992bdfe/netlify/functions/supaLoadShowSettings.js) reads existing show_settings. No endpoint called or existing settings queried.
- Need separate future audit of operational state and storage, host edits/versions, rules/messages, score records/derived statistics, archive/results records and other endpoints to establish complete information catalog. Do not mistake initial bundle for entire application or claim inspected branch is verified deployed code.

## NextGen collaborative review
Start with these actual information items, preserve useful functionality, then reconcile master Questions/Answers/Categories/Entities and media source fields read-only. Mark each as keep, rename/clarify, split, merge, derive, retire, or add after user discussion. For each record scope distinguish reusable source content, event-specific overrides/selection, step configuration, live state, and historical snapshot. Use existing Rundown Builder and Production Step terminology. Review the proposed common host-facing Notes type (rather than presuming distinct question/category/answer fields), pronunciation guidance and media roles. Legacy field names in the tables are evidence only, not recommended NextGen terminology. Security/release gates and public visibility must apply to content and media, not solely UI. Document approved rules before implementing schema or migration. No new cost or production changes authorized.
