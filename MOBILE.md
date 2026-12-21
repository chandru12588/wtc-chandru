# Trippolama mobile apps

The Android and iOS apps use the existing React/Vite frontend through Capacitor.
Keep the web UI and API changes in the frontend/backend folders; native projects
are synced from the frontend build.

## Build and open

1. Set `VITE_API_URL` in `frontend/.env.production` to the deployed HTTPS API URL.
2. From `frontend`, run `npm run mobile:sync`.
3. Run `npm run mobile:android` to open Android Studio, or `npm run mobile:ios` to
   open the iOS project in Xcode (macOS required).
4. In Android Studio/Xcode, set signing and package metadata, then build and
   distribute through Google Play or App Store Connect.

The native projects are generated with `npx cap add android` and
`npx cap add ios`. Run `npx cap sync` after changing Capacitor plugins or native
configuration. iOS builds and App Store submission require macOS with Xcode.

## Mobile behavior

- Android hardware back follows browser history, then exits at the app root.
- Native status bar appearance follows the app’s dark status bar style.
- The app uses the same login and booking APIs as the website.

Before store submission, configure app icons/splash screens, signing, privacy
disclosures, and production API credentials. Test login, checkout, file upload,
deep links, and navigation on real Android and iOS devices.
