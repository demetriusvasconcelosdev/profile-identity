# Profile Identity

Facebook sign-in and profile images in TypeScript with scoped sessions, image decoding and transactional SQLite storage.

## Run locally

Requires Node.js 26 and npm.

```sh
npm ci
npm test
# After configuring the environment
npm start
```

The tests run offline using fake responses, an ephemeral database and generated image bytes. To start the real adapter set `META_APP_ID`, `META_APP_TOKEN` and `META_VERSION` in your shell. Select a supported Graph API version for your app. Keep tokens out of logs and source control. The server refuses to start with missing settings.

## HTTP contract

1. POST `/login/facebook` on `http://127.0.0.1:4102` with a JSON `accessToken` from a Facebook login with email permission.
2. Send the returned local token as `Authorization: Bearer <token>` to GET `/me`. A new login replaces it. Sessions last 30 minutes.
3. PUT raw PNG or JPEG bytes to `/me/picture` with the matching content type, up to 2 MiB. GET retrieves the picture and DELETE restores initials.

## Boundaries

The provider adapter checks the application, expiry and subject. Email collisions across different subjects require separate account recovery. The application owns session and profile policy. The image adapter strips metadata and limits pixel count. A single database write couples the picture and revision, so a failed change leaves no orphan files.

This service targets local development. Live provider verification requires a configured Meta app. Use TLS and review operational limits before deployment.
