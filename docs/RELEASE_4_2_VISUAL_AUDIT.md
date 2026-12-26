# DataLearning 4.2 visual and performance audit

## Baseline evidence
GitHub Actions run 51933023661 at commit 5be2e8f: 51 named routes, 520 viewport/theme checks, four contrast assertion failures, no horizontal overflow/broken-image/unlabeled-button candidates from the implemented probes. The screenshot archive also revealed low contrast on the sample lesson and career path heading, and poorly aligned career path hero. The tests use local synthetic records, not real learner accounts or production network conditions.

## Changes
- Critical surface pairs use an intentional CSS cascade layer, with colour transitions excluded.
- Sample lesson and career roadmap headings use the published hero ink; roadmap container and spacing align to the shared layout.
- Library button sources use the same action tokens.
- Legacy menu icon adapter prefers the shared registry while retaining fallback shapes.
- Asset budgets, authenticated production authorization and existing learning controllers are unchanged.
- Three additive database foreign-key indexes were applied and verified. The advisor no longer lists these DataLearning foreign keys as unindexed.

## Measurement limitations and open work
Baseline observer data recorded LCP in 511 samples; 24 CLS samples exceeded 0.1. These are diagnostics from local fixtures and are not real-user metrics. Missing LCP observations are not zero-duration loads. Continue measuring actual users before claiming Core Web Vitals compliance. Full legacy source retirement requires functional and visual equivalence; avoid indiscriminate source removal. Remaining shared-database advisories include separate permissive read policies, a deliberately aggregate public course activity RPC, and project-wide leaked-password protection. No unrelated app schema or authentication settings were changed. No Vercel preview is required for the local browser audit.

## Follow-up budget fix
Run 51933901757 stopped before Chromium because the added shared CSS exceeded the unchanged route ceiling. Consolidated redundant unlayered action rules into the existing critical contrast layer; all primary and secondary hero action selectors remain represented. No budget increases or removed contrast assertions.

## Layout stability and source retirement
Run 51934205447: 51 routes, 520 viewport/theme combinations, 0 assertion failures, no detected overflow/broken-image/unlabelled-button candidates. 24 cumulative layout-shift samples remained above 0.1. Reserve the navigation mount and initial lesson geometry, batch initial account recommendation rendering with accessible placeholders, and collect session-window CLS plus shifted element geometry. Remove both unpublished specialist extension HTML sources; redirect and canonical reader tests replace tests of obsolete UI. Retired catalogue, progress and overview source files still have historic test dependencies; active legacy CSS and controllers require further equivalence testing before removal. No assertion thresholds or performance ceilings increased.

## Extension dependency cleanup
The static source audit identified two orphan stylesheets and the former standalone course table adapter after retiring the unpublished extension pages. These were removed; the adapter had no remaining reference on canonical pages, and the current readers keep their existing table rendering. Full application and browser regression are required for this release.

## Redirect-only resource cleanup
Run 51938729161 passed application and route checks but flagged the retired Studio redirect's CSS budget. Its redirect-only source now requests no stylesheets or external scripts; the canonical link, query/hash-preserving JavaScript redirect, meta refresh and accessible fallback link remain. No performance threshold increased.
