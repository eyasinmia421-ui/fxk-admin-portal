# FAHIM X KING — Standalone Admin Website (`fxk-admin-portal`)

A mobile-first **Black + Neon Cyan** Admin Website built with React, TypeScript, Vite, Firebase Authentication, Firestore, and Firebase Cloud Functions for project `gen-lang-client-0080332875`.

---

## Security Rules (Important)
- **Never** upload `LICENSE_HMAC_PEPPER` or any Firebase service-account JSON private key to GitHub.
- `LICENSE_HMAC_PEPPER` stays strictly inside Firebase Cloud Functions Secret Manager (`firebase functions:secrets:set LICENSE_HMAC_PEPPER`).
- Only **public** Firebase Web App identifiers (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`) are used in the frontend.
- Only verified `SUPER_ADMIN` accounts (`fmia55501@gmail.com` or active `admin_users/{uid}` with `owner`/`super_admin` role) can access Firestore or call admin Cloud Functions.

---

## Beginner Guide (Using Only an Android Phone)

### Step 1: Create a GitHub Repository
1. Open Chrome on your Android phone and go to **https://github.com** (log in or sign up).
2. Tap the **`+`** icon at the top right → **New repository**.
3. Enter a name like **`fxk-admin-portal`**, choose **Private** (recommended) or **Public**, and tap **Create repository**.

### Step 2: Upload This Folder (`fxk-admin-portal`)
1. Download/export your project ZIP from Google AI Studio and extract it using **ZArchiver** (or Files app) on your Android phone.
2. Open your new GitHub repository in Chrome and tap **Add file → Upload files** (or **uploading an existing file**).
3. Select **everything inside the `fxk-admin-portal/` folder** (`index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`, `README.md`, `.env.example`, `.gitignore`, `src/`, and `.github/`).
   > Make sure `package.json` is in the **root** of your GitHub repository (not inside an extra nested folder), and make sure `.github/workflows/deploy-pages.yml` is included.
4. Tap **Commit changes**.

### Step 3: Add Public Firebase Web App Settings Safely
1. Open **Firebase Console** (`https://console.firebase.google.com`) → open project **`gen-lang-client-0080332875`**.
2. Tap the **Settings gear** → **Project settings** → scroll to **Your apps** → add or open your **Web app (`</>`)**.
3. Copy your public **`apiKey`** and **`appId`**.
4. In your GitHub repository, open **Settings → Secrets and variables → Actions → Variables** tab (not Secrets, because these are public web keys) and add:
   - `VITE_FIREBASE_API_KEY` = your Web `apiKey`
   - `VITE_FIREBASE_APP_ID` = your Web `appId`
   *(Optional: if you skip this step, you can also paste `apiKey` and `appId` directly on the website's login page the first time you open it!)*
5. In **Firebase Console → Authentication → Settings → Authorized domains**, add **`<your-github-username>.github.io`** so Firebase allows login from GitHub Pages.

### Step 4: Enable GitHub Pages
1. In your GitHub repository, go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Open the **Actions** tab and tap **Run workflow** (or push any commit to `main`).
4. Once green, your live Admin Website URL appears under **Settings → Pages** (e.g., `https://<username>.github.io/fxk-admin-portal/`).

---

## Future Expansion Modules (Optional)
TypeScript types for `FutureResellerDoc`, `FutureCommissionDoc`, and `FutureWithdrawalRequestDoc` are prepared in `src/types/admin.ts`. They are not required for your current direct-to-customer setup and can be enabled later whenever you decide to add resellers.
