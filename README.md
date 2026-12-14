# Offey Media dashboard

SDP looks up subscription and billing information for one MSISDN and offer. DIY, Skiza and Data are reserved for future releases.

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

## SDP settings

- Edit `src/offers.js` to change the list of allowed offer codes. Keep each code as a string to preserve leading zeros.
- Subscription logs uses a JSON POST to `https://sub.zohari.tech/internal/v2/subscription-logs`. Only the first log's IP and user agent are returned to the UI.
- Billing uses a GET to `http://37.27.99.190:8080/public/v2/subscriber/billing-total` with the same `msisdn` and `offerCode` in the query and form body. The card displays `amountXTransactions` as the total, `amount` as the charge per transaction and `transactionCount` as the count. HTTP 404 means no billing record was found.
- The supplied billing endpoint uses plain HTTP. The connection from Node to this service carries subscriber data without encryption. Set `BILLING_TOTAL_URL` to a trusted HTTPS endpoint when available and restart Node.
- Each service can be retried independently. A failed request leaves the other result visible.
