# Running the SEO HTTP regression

Use a disposable clean checkout containing the change under review. It should have no local application environment files or production credentials. Use a supported Node.js release, the repository lockfile, and Playwright Chromium. The test runs a loopback Supabase fixture and seeds its own Chromium profile with synthetic IndexedDB records.

From the checkout root, install the locked dependencies and the Chromium revision used by the installed Playwright package:

```powershell
npm ci
npx playwright install chromium
```

On Linux, use `npx playwright install --with-deps chromium` if the host also needs Chromium's system libraries.

Use PowerShell to build and start a local production server. Both ports must be free. The app listens on `43210` and the test owns `43219`.

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:43219'
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY = 'synthetic-anon-key'
$env:SUPABASE_SERVICE_ROLE_KEY = ''
$env:NEXT_TELEMETRY_DISABLED = '1'
$env:GOOGLE_SITE_VERIFICATION = '  synthetic-seo-verification-token  '
$env:VERCEL_ENV = 'production'
npm run build
npm start -- -H 127.0.0.1 -p 43210
```

After the server reports that it is ready, run this from a second terminal in the checkout:

```powershell
node tests/seo-http.mjs http://127.0.0.1:43210 production
```

Stop the server. In the first terminal, set `$env:VERCEL_ENV = 'preview'`, keep the same synthetic token, and run `npm run build` and `npm start -- -H 127.0.0.1 -p 43210` again. In the second terminal run `node tests/seo-http.mjs http://127.0.0.1:43210 preview`. Rebuild for each mode because the homepage metadata is prerendered. The production run expects exactly one trimmed token. The preview run expects no verification tag. To exercise a production build with the optional value omitted, set `VERCEL_ENV` to `production`, clear `GOOGLE_SITE_VERIFICATION`, rebuild, and pass `unset` to the test.

Stop the local server when finished. These runs exercise Next.js locally with synthetic configuration and make no Vercel settings changes.
