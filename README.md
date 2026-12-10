# JEKK TOPUP — Android starter project

Dark-gaming Android app starter (Jetpack Compose) plus a minimal Node.js backend scaffold.

## What is included
- Android app UI: home, category chips, searchable product catalog, product detail dialog, checkout form, order history.
- Sample catalog data is clearly marked as demo data.
- Backend scaffold for Digiflazz price-list retrieval and top-up requests.
- API credentials are read from server environment variables, never embedded in the APK.

## Important
This is a **starter source project**, not a compiled APK and not yet a live top-up service.
Real transactions require:
1. A Digiflazz buyer account and API credentials.
2. A deployed HTTPS backend.
3. A payment gateway account and verified payment webhook.
4. Real SKU mapping and customer-number rules for each game.
5. Security review, database persistence, idempotency, rate limits, and production testing.

Never put Digiflazz API keys or payment secrets in the Android app.

## Build Android APK
1. Install Android Studio (current stable) on a computer.
2. Open the `android` folder.
3. Let Gradle sync.
4. Build > Build Bundle(s) / APK(s) > Build APK(s).

The app uses a placeholder API base URL. Set `BuildConfig.API_BASE_URL` in `android/app/build.gradle.kts` to your deployed backend URL before testing API connectivity.

## Run backend locally
Requires Node.js 20+.
```bash
cd backend
npm install
cp .env.example .env
# Fill DIGIFLAZZ_USERNAME and DIGIFLAZZ_API_KEY on the server only
npm run dev
```

Do not expose `.env`, API keys, or webhook secrets publicly.
