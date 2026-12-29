# NODEN – Terminal 1

## Deploy on Vercel

1. Import this entire project folder, including api/feedback.js, as the Vercel project root. Select Vite with npm run build and dist. Uploading only dist will omit the backend.
2. Create a sending key at https://resend.com/api-keys and add FEEDBACK_TO (your receiving address) and RESEND_API_KEY under Project Settings → Environment Variables in Vercel. Select the deployment environments that should send email. Never use a VITE_ prefix or commit the key.
3. For production verify your sending domain at https://resend.com/domains and set FEEDBACK_FROM to a sender on that domain, for example NODEN <feedback@your-domain.example>. For testing only, omit FEEDBACK_FROM if the Resend account email is the address configured in FEEDBACK_TO. The default onboarding@resend.dev sender can only send to the account owner's address.
4. Deploy or redeploy after setting variables. Submit a short test and check Resend logs and the receiving inbox. A success response confirms acceptance by Resend, not final inbox delivery.

## Feedback

The header button and 10-second invitation open the same form. POST /api/feedback accepts a suggestion of up to 700 characters and a request ID. The server fixes the recipient to the address configured in FEEDBACK_TO. No location data is submitted. The browser retains unsent drafts only in memory. Retries reuse an idempotency key. The function limits requests per running instance. For a public rollout add a Vercel Firewall rate limit on /api/feedback across instances.

## Local development

Use Node 22, run npm ci, copy .env.example to .env.local and configure your sending key. Run npm run dev. Both the Vite development and preview servers use the same backend handler. Without the key, submissions return 503 and do not send mail. Run npm test for offline tests including mocked provider requests. Run npm run build to build the frontend.

The airport is fictional. GPS simulation uses relative movement on one level and needs HTTPS or localhost. The splash artwork comes from the NodenV1.svg header.

