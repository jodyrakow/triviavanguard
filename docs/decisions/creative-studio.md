# Creative Studio — knowledge discovery and media preparation
Date: 2026-12-28. Design direction approved by user; implementation proposals untested.

## User needs and decisions
- Creative Studio is a desired administrator-side NextGen capability, not a replacement for the host Mission Control.
- User is open to evaluating alternatives to Airtable but has not approved a migration or chosen Obsidian. Preserve the current authoring workflow while evaluating alternatives.
- Explore intelligent factoid discovery (semantic and hybrid search, optionally retrieval-augmented generation), related questions and duplicate candidates without automatic deletion/merging or reliance on exhaustive manual tagging. Preserve exact question variants, sources, verification and usage history. No decision to move authoritative content storage yet.
- Visual handout preparation is a recurring workflow: existing images are placed manually into approximately a dozen reusable Canva templates, then title and description are typed into placeholders and the handout is downloaded/printed.
- Four supplied sample PDFs show letter-size portrait and landscape layouts; each includes ten images lettered A–J, category title and description. Layouts range from overlapping/varied aspect-ratio collages to rotated Polaroid-style frames and a structured square-cover layout. Typography, image order, individualized framing and print composition matter.
- Audio clip preparation is also a recurring external creative workflow; specific requirements are not yet elicited.

## Proposed proof of concept: handouts
- First test a copy of one existing Canva template using labeled fields for category title, description and image slots A–J (user retains template design). Canva Autofill documentation as of 2026-12-28 lists availability on Pro/Teams/Enterprise; verify user's plan and integration access, crop behavior and supported elements with a test. Use new design, never overwrite source template. No credential or subscription changes authorized.
- Alternative: native NextGen template renderer with fixed, versioned layouts, crop/fit/focal-point control, reorder/swap, preview and high-quality PDF. Do not rebuild a full graphics editor without evidence of need.
- Use exact category/question order and selected approved clue images, not answer/reveal images; allow explicit selection/override. Avoid duplicate uploads where possible. Retain final artifact and version for historical use. Prevent unreleased material exposure. Verify orientation, margins, label association, image cropping/readability, long text, and missing/extra media.
- Explore one-click generation of all handouts for a show, with editable review and PDF export. No commitment to Canva or native rendering until evaluated.
- Source references: https://www.canva.dev/docs/apps/rest-apis/reference/autofills/ ; https://www.canva.com/help/bulk-create/ ; https://supabase.com/docs/guides/ai/hybrid-search

## Audio preparation exploration
- Possible clip trimming, waveform preview, fades, volume consistency, metadata and attachment association for user-provided or authorized local/connected audio. Preserve originals and source IDs, and use only supplied/access-authorized material. No external acquisition of protected music.
- Clarify current workflow, desired controls and output formats before implementation.

## Next steps
- Identify Canva subscription tier and select a representative template for non-destructive proof of concept; confirm template field mapping and crop fidelity.
- Explore read-only copy of factoid/question sample in isolated environment for search evaluation, subject to approval.
- Keep creative tools separate from live production reliability and host release controls.
- No code, schema, existing infrastructure, Canva designs, or source Airtable records changed by this decision.

## Canva proof of concept — 2026-12-28
- User confirmed Canva Pro and manually labeled a separate test design (DAHfByi1WcY). Dataset verified: category_title, category_description, image_A through image_J. Original brand template EAHEaEbPLVg was not edited.
- Uploaded ten synthetic lettered test PNGs with varied aspect ratios. Canva connector Autofill succeeded with update_in_place=false, creating design DAHfB2hKx3o: https://www.canva.com/d/xyx8sH2awhRWZFU .
- Read-back verified exact A–J asset-to-field mapping, both populated text fields, preserved fixed letter groups and frame geometry/rotation. Crop metadata indicates cropping of mixed-aspect-ratio assets; actual visual crop, title/description fit, PDF export and print quality require review. Ten test assets remain in Canva uploads.
- This verifies connector-level autofill on a separate regular design, not the complete NextGen runtime integration, API access/licensing for an independent app, or all existing templates. No implementation commitment or new subscription authorized. Next: user visual review, actual representative handout and PDF test, then evaluate runtime integration and template onboarding.
- No Rebuild, Netlify, Supabase or Airtable changes.

## Representative handout test — 2026-12-28
- User supplied 20 real portrait JPEGs; split into two groups of ten using subjective familiarity, age, gender and profession balance. Uploaded only the selected ten into Canva and created a new design using the same verified test-template dataset (update_in_place=false). Autofill reported success; saved text and A–J labels read back, one portrait page 816 × 1056. Original template unchanged. Unreleased category title, answer key and design link deliberately omitted from project documentation.
- Visual cropping and print/PDF review remain pending; NextGen runtime integration is still unimplemented. No Rebuild, Netlify, Supabase or Airtable writes.
