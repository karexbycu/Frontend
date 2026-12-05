# LINE OA Registration Frontend

Standalone Next.js 15 / React 19 frontend for LINE OA registration and role-menu previews. The Express API is maintained separately at https://github.com/karexbycu/Backend.

## Local development

Requirements: Node.js 20+ and npm.

```sh
cp .env.example .env.local
npm install
npm run dev
```

Set `NEXT_PUBLIC_LIFF_ID` in `.env.local` to the LIFF app ID. Set `API_PORT` to the backend port (4100 in the Backend development example); Next.js proxies `/api/*` to `http://localhost:${API_PORT}`. Set server-only `API_BASE_URL` to override the API origin for a deployed environment. Run the backend separately and configure its `WEB_ORIGIN` for this frontend origin if calling the API cross-origin.

The app starts at http://localhost:3000. For LIFF setup, deployment, and local API proxy details, see [Frontend setup](docs/SETUP.md).

## Build

```sh
npm run build
npm start
```

Set `NEXT_PUBLIC_LIFF_ID` at build time. Configure the backend API URL/proxy for the hosting environment as appropriate; the current `next.config.ts` rewrite targets localhost and is intended for local development.



## Known asset gap

The existing UI references /provider-rich-menu.png, but that ignored local asset was not present in the supplied clone. The extracted source keeps the reference; provide the original image under public/provider-rich-menu.png if that preview should display.
