# Building the Free Family Nest Android APK on GitHub

This repository is pre-configured with **Capacitor** and a **GitHub Actions** workflow (`.github/workflows/build-android-apk.yml`) that builds your Android `.apk` completely free in the cloud — no computer, no Android Studio, and no paid hosting required.

## 1. Build & Download Your APK (Right From Your Phone)
1. Push/export this project to your GitHub repository.
2. Open your repo on GitHub and tap **Actions**.
3. Tap **Build Family Nest Android APK** → **Run workflow**.
4. When the green checkmark appears (about 3–5 minutes), scroll down to **Artifacts** and download **Family-Nest-APK**.
5. Unzip and tap the `.apk` to install **Family Nest** on your Android phone.

## 2. Keep Updating Without Uninstalling (Permanent Signing Key)
Every build automatically increases the Android version number (`versionCode`). To guarantee that future APK updates always install right over the old app without uninstalling:

1. Generate one permanent signing keystore (on any computer with Java, or Termux on Android):
   ```bash
   keytool -genkeypair -v -keystore family-nest.keystore -alias familynest -keyalg RSA -keysize 2048 -validity 10000
   ```
   **Back up `family-nest.keystore` and your password somewhere safe.**
2. Convert it to a single line of text (base64):
   ```bash
   base64 -w 0 family-nest.keystore
   ```
3. In your GitHub repo go to **Settings → Secrets and variables → Actions → New repository secret** and add:
   - `ANDROID_KEYSTORE_BASE64` — the base64 text from step 2
   - `ANDROID_KEYSTORE_PASSWORD` — your keystore password
   - `ANDROID_KEY_ALIAS` — `familynest`
   - `ANDROID_KEY_PASSWORD` — your key password
4. Run **Build Family Nest Android APK** again — it will automatically produce a permanently signed release APK (`Family-Nest-signed-v1.0.x.apk`).

## 3. Google Sign-In Note
In the **Firebase Console** (`credible-atrium-j4flp`) → **Authentication → Settings → Authorized domains**, ensure `localhost` is authorized (it is enabled by default). Because the Capacitor app serves from `https://localhost`, if Google popup sign-in is blocked inside Android WebView, you can also open the app via the hosted PWA on Chrome/Samsung Browser or switch to native Capacitor Firebase Auth.
