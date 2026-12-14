# FoodHaven iOS app (Expo Go)

1. Install **Expo Go** from the App Store on your iPhone.
2. On a computer: `cd app && npm install && npx expo start --tunnel`
3. Scan the QR code shown in the terminal with the iPhone Camera app.

Open the app, tap **Create new code**, and share the 6-character code. Anyone who enters the same code sees the same screen (selected restaurant, order, membership plan).

Note: an Expo Go QR code points to a running dev server, so it changes each time you start it. For a permanent QR, publish with `npx eas update` (free Expo account) and use the QR on the Expo project page.
