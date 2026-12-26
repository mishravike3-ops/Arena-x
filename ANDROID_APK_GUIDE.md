# Dosti Esports — GitHub se Android APK Guide

## Step 1: Code GitHub par push karo
AI Studio ke **GitHub** button se ye project apne GitHub repo me push kar do.

## Step 2: APK Download karo
1. GitHub repo me **Actions** tab kholo.
2. **Build Dosti Esports Android APK** workflow automatically chalega (ya **Run workflow** dabao).
3. Complete hone ke baad neeche **Artifacts → Dosti-Esports-APK** se **`Dosti-Esports.apk`** download kar lo.

## Step 3: `google-services.json` aur SHA-1 key (Firebase `arena-x1`)
1. GitHub Actions build ke **Summary** page par jo **`SHA1:`** aur **`SHA256:`** dikhenge, unhe copy karo.
2. Firebase Console me **`arena-x1`** project kholo → **Project Settings** → **Your apps** → **Add app → Android**.
3. Ye details daalo:
   - **Android package name:** `com.dostiesports.app`
   - **App nickname:** `Dosti Esports`
   - **Debug signing certificate SHA-1:** GitHub Summary wala `SHA1` paste karo
4. **`google-services.json`** file download karo.
5. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:
   - **Name:** `GOOGLE_SERVICES_JSON`
   - **Value:** `google-services.json` file ka poora text paste kar do
6. Actions me dobara **Run workflow** chalao — naya APK Firebase config ke saath build ho jayega.

## Notifications Note
- **30 Hinglish reminders** (`src/data/offlineNotifications.ts`) aur **15-min match reminders** APK ke andar `@capacitor/local-notifications` ke zariye app band hone par bhi chalte hain.
- **Note:** Release / Play Store APK ke liye apna permanent keystore GitHub Secret me use karein (kyunki debug SHA-1 alag machines/builds par badal sakta hai).
- **Status:** `android-config/google-services.json` updated with Android SHA-1 (`com.dostiesports.app`).
