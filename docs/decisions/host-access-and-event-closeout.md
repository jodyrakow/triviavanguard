# Host access, Mission Control and event closeout
Date: 2026-12-18. Design record only; no implementation or testing yet.

## Agreed requirements and design direction
- Administrators build and prepare shows, curate host assignments per show, and control the administrative lifecycle. Ordinary hosts do not see the lifecycle bar or Build workspace.
- Administrative lifecycle labels: Build, Preflight, Ready, In Progress, Complete.
- Superseding refinement: host content access requires all three independent conditions: administrator marks the show Ready, the host is assigned, and the show content has been released to that host or its assigned hosts. Ready alone never unlocks content. Hosts may run the show once all gates are met. Rationale: fairness, data integrity, advance production without early access. Scheduling metadata (date/venue) before release is a separate decision.
- Proposed release options: withheld/manual release, release immediately once Ready, or scheduled release relative to event date/time (e.g., night before or day of), with a per-show override. Exact defaults, naming (Issued/Released/Shared), time zones and notifications remain open. Schedule should not bypass readiness or assignment; pre-release host access restrictions must include content, answers, media and cached/API data. Consider revocation, rescheduling, content version changes and post-event access before finalizing the model.
- Support access by specific individual host(s) per show, including multiple hosts. Individual credentials are required; exact login/role-switch implementation remains to be agreed.
- Host Mission Control workspaces: Run, Teams, Scores.
- Scores includes a Scoring HUD alongside the grid (roughly two-thirds scoring grid, one-third HUD as initial design direction). Scores and results are coordinated; access to scoring is independent of the rundown. Score edits must not automatically present results to the audience.
- Preserve established TriviaVanguard visual identity and orange active states.

## Deferred discussion: ending a show
User requests a host-facing post-show workflow after the audience-facing show has ended. Explore:
- Review, validate and finalize final scores and placings.
- Publish final scores and placings to Airtable **only if** future architecture explicitly selects Airtable as a destination for historical results. No decision to write to existing Airtable is made here. Independent operational/historical infrastructure remains the foundation; publication, if approved, must have verification, safe retry and clear failure handling.
- Invite host feedback about confusing/problematic questions, audience or host feedback, app issues, and other event notes. Consider linking notes to exact delivered content versions while allowing general event notes.
- Agreed feature: hosts can flag individual questions during live operation, then revisit those flags during closeout without interrupting show flow. Link flags to the presented question/version and event; design a quick toggle, optional notes and review workflow later. Flags must remain host-only and not affect audience display or scoring.
- Separate end of audience presentation from operational closeout; neither should silently imply the other. Define lifecycle transitions, who can finalize/reopen, handling late corrections, multi-host coordination, post-completion access duration and whether notes can be completed later.
- Consider allowing explicit 'no feedback' or defer rather than requiring unnecessary typing, and preserve drafts; these are proposals for discussion.

## Open design questions
- One identity with administrator and host roles versus separate accounts; recommendation is a single identity with role-aware experience, not yet approved.
- Authentication method, invitations, access revocation, host scope after completion, precise start/end transitions and audit requirements.
- Scoring HUD details (resizing, scope selection, partial credit and bonus indicators, results presentation controls).
- Acceptance tests: assigned/unassigned hosts, Ready/assignment/release gating (including scheduled release), role restrictions, display isolation while switching workspaces, scoring scope independence, in-show question flagging with closeout review, closeout and publish failures (if publishing approved).
- No schema, credentials, deployments or production integrations authorized by this document.
