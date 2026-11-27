# Publishing SYNCDD Labs — SiteGuard to Google Play Store

This app is configured as a **Trusted Web Activity (TWA)** Progressive Web App under the **SYNCDD Labs** banner (`app.syncddlabs.siteguard`).

Because Google Play Store requires uploading a signed Android App Bundle (`.aab`) through your own **Google Play Console** developer account, follow these steps on your local machine after deploying the web app to `https://syncddlabs.netlify.app` (or your Cloud Run / custom HTTPS domain):

## 1. Build the Web App
```bash
npm install
npm run build
```

## 2. Generate the Signed Android `.aab` Bundle (Bubblewrap)
Install Bubblewrap CLI (requires Node.js 18+ and Java JDK 17 / Android SDK — Bubblewrap prompts to install them automatically if missing):
```bash
npx @bubblewrap/cli update
npx @bubblewrap/cli build
```
*(Or use [PWABuilder.com](https://www.pwabuilder.com/) with your deployed HTTPS URL to download a ready-to-upload Play Store `.aab` package.)*

## 3. Link Your Play App Signing SHA-256 Fingerprint
1. Upload the generated `.aab` to **Google Play Console** (Internal Testing or Production track).
2. In Play Console, open **Test and release > Setup > App integrity > App signing** and copy your **SHA-256 certificate fingerprint**.
3. Replace `"REPLACE_WITH_GOOGLE_PLAY_SIGNING_SHA256_FINGERPRINT"` in `public/.well-known/assetlinks.json` (or set `ANDROID_SHA256_FINGERPRINT` in your server environment) and redeploy so Android opens the app full-screen without a browser URL bar.

## 4. Authorized Domain for Google Sign-In
In the Firebase Console (**Authentication > Settings > Authorized domains**), add `syncddlabs.netlify.app` (and your custom domain if used) so Google Sign-In works seamlessly inside the Play Store app.
