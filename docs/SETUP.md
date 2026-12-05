# Frontend setup

## Local configuration

Copy `.env.example` to `.env.local`, then set `NEXT_PUBLIC_LIFF_ID` to the LIFF app ID in the intended LINE Login channel. This value is public and is embedded into the browser bundle; never place channel secrets or access tokens in `NEXT_PUBLIC_*` variables.

Install and start the frontend:

```sh
npm install
npm run dev
```

Next.js serves the app at `http://localhost:3000`. Its `/api/*` rewrite forwards requests to `http://localhost:${API_PORT}/api/*`; `API_PORT` defaults to `4000`; set `API_BASE_URL` to configure a non-local API origin. Start the separate [Backend repository](https://github.com/karexbycu/Backend) and make its `WEB_ORIGIN` match the browser origin when requests are cross-origin.

## LINE LIFF

In LINE Developers, create/select the Login channel and LIFF app for the environment, enable the scopes the app requires (including `openid` and `profile`), and set the LIFF endpoint to the deployed frontend URL. Use the same LIFF ID in `NEXT_PUBLIC_LIFF_ID`. For local use, expose the frontend over HTTPS and set that HTTPS URL as the LIFF endpoint.

## Deployment

Run `npm run build` and `npm start`, or use a Next.js compatible host. Set `NEXT_PUBLIC_LIFF_ID` before building. The current rewrite in `next.config.ts` targets localhost and is suitable for local development; configure the API destination for your deployment environment before production deployment.
