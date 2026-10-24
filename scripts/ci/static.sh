#!/usr/bin/env bash
# Types + lint. No DB, no network needed after install.
. "$(dirname "$0")/lib.sh"
enable_pnpm
# Placeholder public value so `next lint` env check passes; not a credential.
export NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY="pk_ci_placeholder_not_a_secret"
rc=0
( cd apps/backend && run backend-tsc node_modules/.bin/tsc --noEmit ) || rc=1
( cd apps/backend && run backend-lint pnpm run lint ) || rc=1
# Gate: project-owned storefront paths. The full `next lint` is red on pre-existing upstream
# starter code (cart.ts, language-select, ...), so it runs informationally and never fails the job.
( cd apps/storefront && run storefront-lint-ai pnpm exec next lint \
    --dir src/lib/ai-ui --dir src/modules/chat --dir "src/app/[countryCode]/(main)/assistant" \
    --file src/lib/data/ai-chat.ts --file src/modules/layout/templates/nav/index.tsx ) || rc=1
( cd apps/storefront && run storefront-lint-full-INFORMATIONAL pnpm run lint ) || echo "INFO: upstream storefront lint findings are known and not gated"
exit "$rc"
