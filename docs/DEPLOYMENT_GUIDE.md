# Cloudflare (Workers Builds)
1. Workers & Pages > Create > import the GitHub repository. Project name: livenknews.
2. Build command: `npm run cf:build`. Deploy command: `npm run cf:deploy`.
3. Build variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (add NEXT_PUBLIC_SITE_URL once known).
Never add secret or service-role keys. Not yet deployed or verified.
