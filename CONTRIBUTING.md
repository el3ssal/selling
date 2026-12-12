# Contributing

Thanks for helping improve this demo catalog template.

## Run locally
```bash
python3 -m http.server 8000 -d docs   # then open http://localhost:8000
node scripts/check_site.mjs           # link/meta/security checks
node tests/smoke.mjs                  # escape/normalize/image-url smoke tests
```

## Data rules
- Use your own demo sheet for testing. **Never commit real product, price, or
  customer data**, sheet IDs, or credentials (`.clasp.json`, `.clasprc.json`
  and `.env*` are git-ignored — keep it that way).
- Keep the template/demo framing: no live-store claims, policies, or branding.

## Pull requests
- Branch from `main`, keep changes focused, describe what you verified.
- `main` requires a PR with code-owner approval; CI must be green.
- Keep Arabic and English UI strings in sync in `docs/js/i18n.js`.
