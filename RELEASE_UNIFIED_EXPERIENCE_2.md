# Unified Experience — theme and presentation system

- Single runtime resolver supports published light/dark/system modes, body and heading fonts, text scale, spacing, content width, radius and navigation treatments.
- Appearance Studio includes role preview, centrally published settings and admin-only version history, restore-as-new, and stale-edit protection.
- Supabase additive migration adds settings and append-only version history; prior branding values remain intact.
- Build-time token compiler converts recognized legacy palette declarations in deployed CSS and inline HTML before bundle hashing, preserving selectors, CSS URLs, var fallbacks, semantic status colors, artwork and editor-specific rules. Original source fallbacks and non-mapped decorative colors remain deliberately visible for review; this does not claim every literal in every source file has been removed.
- Local Chromium screenshot workflow covers public and private visual fixtures on phone/desktop across light/dark/system. Private fixture screenshots do not verify real authenticated sessions; screenshots must be reviewed and compared against baselines to certify full visual parity.
- No Vercel preview is required. Production release requires the complete CI quality gate and a production deployment.
