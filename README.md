# Next.js template

This is a Next.js template with shadcn/ui.

## Production deployment

- Run `npm ci --include=dev` before `npm run build`. Tailwind and shadcn CSS are build-time dependencies. Production starts with `npm start`.
- Set the server-only `BACKEND_ORIGIN` to the private Express origin before building and keep it set at runtime. The build records the destination of the same-origin `/api` rewrite, and server-rendered pages also read this setting at runtime.
- Serve the public Next.js site over HTTPS. Configure Express with `NODE_ENV=production` and set `BETTER_AUTH_URL` to that same public HTTPS origin. Configure MongoDB Atlas access from the backend host and keep database, Better Auth, reactions and ImgBB secrets in the backend environment.
- Allow the configured image upload limit plus multipart overhead at the hosting ingress. With the default 5 MiB file limit, allow at least 5 MiB plus 16 KiB.
- On the deployment host, verify `/api/health`, `/api/ready`, and `/api/auth/ok`. Check that anonymous visits to `/admin` redirect to `/login`, then verify owner sign-in and sign-out over HTTPS.
- Verify CMS index readiness before enabling Admin writes. Scientific article creation requires a full unique index on `scientific_articles.slug` with simple collation. The backend preparation script is scoped to local scratch databases. Prepare the production index as a separate database operation after checking for duplicate slugs.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
