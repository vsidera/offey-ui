# Offey Media dashboard

SDP looks up subscription and billing information for one MSISDN and offer. Games and Data use sample figures. DIY and Skiza are reserved for future releases.

Edit `src/Products.tsx` to change the sample data. Games identifies players by masked Kenyan phone numbers and shows prizes in KES. Previous winners lists one winner per month for the last three complete calendar months, newest first. Data charts reward counts for the same months, oldest first. Month labels update automatically. The sample numbers, prizes, scores and counts stay fixed until edited.

## Local development

Use Node.js 20.19+ or 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by the server. Development starts at [port 5173](http://127.0.0.1:5173) and tries up to ten more ports if needed. Setting `PORT` explicitly disables this fallback. Restart the server after editing files under `server/` or changing environment variables.

## Checks and production build

```sh
npm test
npm run build
npm start
```

Tests use simulated upstream responses. The Node server serves the build and the two API routes on [port 3000](http://127.0.0.1:3000) by default. Set `HOST` and `PORT` to override the listening address. Both modes bind to localhost by default.

The app has no login. Keep it private and put both the UI and API behind company access controls before giving others access. Search history is kept in page memory only, up to ten entries. Clear it from Recent lookups or refresh the page.

## Vercel deployment

Use the Vite preset at the repository root with `npm run build` and output directory `dist`. Deploy the whole repository so Vercel picks up both functions in `api/`. They use `server/lookup.js` to forward dashboard requests to the external subscription and billing services. No separate server or start command is needed on Vercel.

Protect both preview and production deployments before enabling lookups. To check routing without sending subscriber data, POST an empty JSON object (`{}`) with `Content-Type: application/json` to `/api/subscription-logs` and `/api/billing-total` from an authenticated session. Both should return HTTP 400 with a JSON body of `null` before contacting the external services.

## SDP settings

- Edit `src/offers.js` to change the list of allowed offer codes. Keep each code as a string to preserve leading zeros.
- Subscription logs uses a JSON POST to `https://sub.zohari.tech/internal/v2/subscription-logs`. Only the first log's IP and user agent are returned to the UI.
- Billing uses a GET to `http://37.27.99.190:8080/public/v2/subscriber/billing-total` with the same `msisdn` and `offerCode` in the query and form body. The card displays `amountXTransactions` as the total, `amount` as the charge per transaction and `transactionCount` as the count. HTTP 404 means no billing record was found.
- The supplied billing endpoint uses plain HTTP. The connection from Node to this service carries subscriber data without encryption. Set `BILLING_TOTAL_URL` to a trusted HTTPS endpoint when available and restart Node.
- Each service can be retried independently. A failed request leaves the other result visible.
