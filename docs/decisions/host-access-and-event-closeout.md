# Host access, Mission Control and event closeout
Date: 2026-12-18. Design record only; no implementation or testing yet.

## Agreed requirements and design direction
- Administrators build and prepare shows, curate host assignments per show, and control the administrative lifecycle. Ordinary hosts do not see the lifecycle bar or Build workspace.
- Administrative lifecycle labels: Build, Preflight, Ready, In Progress, Complete.
- Assigned hosts may not access a show until an administrator marks it Ready. Once Ready, assigned hosts may run the event. Show assignment and release are independent requirements; assignment alone does not unlock unreleased content.
- Support access by specific individual host(s) per show, including multiple hosts. Individual credentials are required; exact login/role-switch implementation remains to be agreed.
- Host Mission Control workspaces: Run, Teams, Scores.
- Scores includes a Scoring HUD alongside the grid (roughly two-thirds scoring grid, one-third HUD as initial design direction). Scores and results are coordinated; access to scoring is independent of the rundown. Score edits must not automatically present results to the audience.
- Preserve established TriviaVanguard visual identity and orange active states.

## Deferred discussion: ending a show
User requests a host-facing post-show workflow after the audience-facing show has ended. Explore:
- Review, validate and finalize final scores and placings.
- Publish final scores and placings to Airtable **only if** future architecture explicitly selects Airtable as a destination for historical results. No decision to write to existing Airtable is made here. Independent operational/historical infrastructure remains the foundation; publication, if approved, must have verification, safe retry and clear failure handling.
- Invite host feedback about confusing/problematic questions, audience or host feedback, app issues, and other event notes. Consider linking notes to exact delivered content versions while allowing general event notes.
- Separate end of audience presentation from operational closeout; neither should silently imply the other. Define lifecycle transitions, who can finalize/reopen, handling late corrections, multi-host coordination, post-completion access duration and whether notes can be completed later.
- Consider allowing explicit 'no feedback' or defer rather than requiring unnecessary typing, and preserve drafts; these are proposals for discussion.

## Open design questions
- One identity with administrator and host roles versus separate accounts; recommendation is a single identity with role-aware experience, not yet approved.
- Authentication method, invitations, access revocation, host scope after completion, precise start/end transitions and audit requirements.
- Scoring HUD details (resizing, scope selection, partial credit and bonus indicators, results presentation controls).
- Acceptance tests: assigned/unassigned hosts, Ready gating, role restrictions, display isolation while switching workspaces, scoring scope independence, closeout and publish failures (if publishing approved).
- No schema, credentials, deployments or production integrations authorized by this document.
