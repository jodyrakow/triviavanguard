# NextGen Rundown vocabulary — cheat sheet
Date: 2026-12-30. Established terms from prior design decisions; explicitly distinguish proposals below.

| Term | Meaning |
|---|---|
| Rundown | The ordered production plan for a show. |
| Rundown Builder | Administrator-side drag-and-drop authoring interface for the Rundown; authority for content, structure/order, labels, notes, media and show-specific configuration. |
| Segment | Major organizational section of a Rundown (examples: Welcome, Game 1, Break, Game 2, Final). Organizational, not a scoring period. |
| Block | Grouped production content within a Segment. |
| Category Block | A category's grouped presentation content, including its question references; exact configurable steps need review. |
| Answers Block | Answer presentation referencing one or more earlier Category/Question Blocks, without duplicating questions. |
| Results Block | Presentation of results for a specified scoring scope; not itself a scoring period. |
| Production Step | Individual authored navigation unit, activated manually or by automatic progression; may specify audience Display, host HUD, and other behavior independently. Labels are authored, not inferred. |
| Automatic progression | A configurable behavior that advances the authoritative show position through a defined sequence of Production Steps on a set interval, optionally looping. Not a Block type or separate display mode. The active step updates across all hosts and the Display. |
| Scoring scope | Independent aggregation of scored question occurrences for points/results; can span blocks and segments. |
| Mission Control | Host workspace: Run, Teams, Scores. |
| Now Showing / Display | Actual audience experience and its live view in Mission Control. |
| Host HUD | Private contextual information for the current Production Step (Notes, pronunciation, scores, etc., as appropriate). |
| Up Next | Private preview of the next GO target; not repeated in HUD. |
| REPEATS | Temporary on-air selection while preserving the normal production position. |

## New clarification: opening content
User explicitly wants host script/show introduction to be a chunk in the drag-and-drop Rundown Builder. Recommend a grouped **Opening Block** in a Welcome Segment (name is proposed, not approved); welcome, introductions, announcements, prize/scoring explanation, rules and start-of-contest steps can be arranged there. A Block is reusable/configurable; its Production Steps specify public presentation and private HUD notes/script, including when audience content remains unchanged. Avoid forcing script information into a Show settings field only. Rebuild derives host script from show configuration, category/question counts, host settings, prizes, announcements and hard-coded rules; source is `src/App.js` hostScript/scriptSections and `src/rulesItems.js`. The private rehearsal reconstructs the introduction from Airtable snapshot defaults and preserves a separately editable draft, with rule slides and corresponding HUD guidance. No live override data is read. Exact opening-block naming, template/reuse, script editor and step count remain to review.

Refer to [Mission Control design decisions](mission-control-design-decisions.md) for detailed agreed interactions. The cheat sheet is not a physical data model or finalized editor specification.

## Automatic progression clarification
Recovered the October 9 discussion and confirmed with user December 30: automatic progression is the general term. Visual question presentation is one use, not a special standalone object. Intro and individual questions remain actual Production Steps in the Rundown. The historical visual sequence repeats category name/description, then questions in authored order; see [Mission Control design decisions](mission-control-design-decisions.md) for current requirements and unresolved control details. Retire the old question-carousel terminology from NextGen product language; legacy inventory may retain literal source identifiers as evidence.
