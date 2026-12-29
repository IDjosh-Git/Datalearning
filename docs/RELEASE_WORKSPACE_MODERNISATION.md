# Workspace modernisation

This release extends existing learning and practice infrastructure: protected lesson-metadata search, current-page commands, explicit public sample export, cloud-scoped lesson notes and bookmarks, focus reading, recorded weekly evidence and dated revision schedule, per-tab editor font/width controls and graded run history, admin tab performance diagnostics, low-bandwidth decorative-motion preferences, early default token resolution, and shared accessible controls. No change to assessment pass rules or access policies. The notes use existing per-account workspace revisions; no new database table or private lesson cache. Static source retirement, field telemetry aggregation, richer datasets, selected protected offline lessons, full component conversion, and complete WCAG certification remain separate work. Performance budgets are unchanged. Browser fixture coverage is not real-world field verification.

## Follow-up
Move admin preview, editor and notebook-specific styling into their own route styles. Authenticated learners can explicitly download a text-only study sheet for each week; this is not a protected-content browser cache or offline executable application. AI request metadata (provider, bounded reported token counts and latency, never content or user identity) is emitted in server runtime logs, without billing-rate assumptions. Site-wide analytics aggregation remains separate.

## Consistency and accessibility follow-up
Next-step guidance and competency tables now use the same latest valid result per course/week, so successful retakes replace obsolete weak-topic suggestions. Search preserves keyboard focus when its deferred index arrives and suppresses invisible launcher commands. Notebook hydration is coalesced and saving rechecks the current authenticated owner. Public skip links move keyboard focus to the main landmark; the existing private-page skip-link policy is preserved. No new network or persistent-storage mechanism is introduced.

## Performance budget and offline practice

The My Learning route measured 283,014 gzip-estimated CSS/JS bytes against a 282,999-byte limit in run 52275237195. Removing the legacy Learning Coach assessment stylesheet from five unrelated routes restores headroom with the existing limits. Learning Coach still loads its assessment styles. The Learning Lab reserves room for its results while the application initializes and reveals pagination once results are available.

The Practice Hub includes a three-table retail reconciliation exercise with order, order-line and refund-event grains. The weekly lesson reader lets signed-in learners download a self-contained HTML summary and knowledge check. The downloaded file runs locally, has no network dependencies and carries no learner data or grade submission.

The browser audit publishes `lab-performance-summary.json` with LCP and session-window CLS percentiles by route and viewport, and `wcag-automated-audit.json` with automated violations and items requiring manual review. The scheduled workflow retains these with its browser artifacts. They are synthetic measurements. Production field metrics, remaining active legacy stylesheet migration, and manual accessibility verification across complete learner and administrator workflows remain open. [W3C accessibility evaluation methodology](https://www.w3.org/WAI/test-evaluate/conformance/wcag-em/)

## Offline editors, stylesheet cleanup and field metrics

Practice Hub offers two self-contained downloads for signed-in learners. The SQL and formula editor runs the 45 SQLite queries and 50 formula challenges against the original example and varied datasets. The Python editor packages Pyodide and supports all 54 existing Python challenges, including both pandas exercises. The build checks the versions and integrity of the packaged dependencies. Exercises use the same published assessment rules as the online Arena. The files run in isolated workers, enforce a time limit and keep no account data or progress. Both downloads can be used disconnected after the initial download.

The retired DLU navigation selectors and their unreachable runtime hooks were removed from the authored stylesheets and scripts. The current Academy navigation retains its component stylesheet. The loader uses synchronous system typography, early header reservation follows the public header size, and the Practice and Tutor controls mount in their existing destinations during initialisation. The lab report still tracks route-level layout shifts.

The production homepage, catalogue, public course outlines, Start Here, Career Paths and free lesson sample send sampled Core Web Vitals to the existing Vercel Speed Insights collector. Collection uses the canonical public route, excludes visits with query strings or fragments, and respects Global Privacy Control and Do Not Track. Private learner routes, administration, offline files and non-production hosts are outside the collection scope. Field percentiles depend on recorded visits and are separate from CI's lab percentiles. [Vercel sampling and filtering](https://vercel.com/docs/speed-insights/managing-usage)

The automated browser suite exercises disconnected SQL, formula and Python grading, keyboard execution and 320-pixel reflow. The site audit also covers keyboard scrolling on the public syllabi. Screen-reader verification, browser zoom and touch workflows, published lesson media and third-party integrations require manual checks before a site-wide WCAG 2.2 AA determination. [W3C accessibility evaluation methodology](https://www.w3.org/WAI/test-evaluate/conformance/wcag-em/)


## Practice startup and interaction verification

Practice renders its course context and support-control slots in the initial HTML. The contextual link updates inside its existing slot when the challenge loads. The tablet toolbar sets its row geometry before the AI Tutor and Study Pulse controls mount. The Chromium fixture pauses the Arena enhancement script at 768 CSS pixels and compares the course and support slots before and after it resumes.

The standalone Release 21 navigation stylesheet was removed. Its active rules are owned by the shared navigation, My Learning and authentication styles. Study Pulse uses a panel-specific stylesheet, and launcher sizing and position have one owner in the floating controls.

The accessibility checks exercise named regions and controls, keyboard operation for the Practice library, and focus placement, visibility and return for the Study Pulse dialog. They cover representative parts of WCAG 2.2 success criteria 2.1.1, 2.1.2, 2.4.11 and 4.1.2. Production authenticated journeys, assistive-technology announcements, complete zoom and touch flows, and published media still require manual verification for a site-wide assessment. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
