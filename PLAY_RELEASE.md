# Getting Noor onto Google Play

Steps that only the owner of this repository can do, in order. Each takes a few minutes.

## 1. Make the Play upload key (once, on your PC)

Google Play needs every app bundle signed with your own upload key. It never goes in this repo.

1. Install Java if `keytool` isn't found (Temurin 21 from adoptium.net, or the one inside Android Studio).
2. In PowerShell, in a folder you back up:

   ```powershell
   keytool -genkeypair -v -keystore noor-upload.jks -alias noor-upload -keyalg RSA -keysize 2048 -validity 10000
   ```

   Choose a strong password and write it down. Keep `noor-upload.jks` and the password somewhere safe outside this repo.
3. Copy the key as text:

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("noor-upload.jks")) | Set-Clipboard
   ```

4. On GitHub: this repo, **Settings > Secrets and variables > Actions > New repository secret**. Add four secrets:

   | Name | Value |
   |---|---|
   | `NOOR_UPLOAD_KEYSTORE_BASE64` | the text you just copied |
   | `NOOR_UPLOAD_STORE_PASSWORD` | the keystore password |
   | `NOOR_UPLOAD_KEY_ALIAS` | `noor-upload` |
   | `NOOR_UPLOAD_KEY_PASSWORD` | the key password (the same one, unless you chose another) |

From the next build, the **Android app** workflow also makes `app-release.aab`. Download it from the workflow run's **Artifacts** and upload it in Play Console. Turn on Play App Signing when Play Console offers it, so Google can reset the upload key if it's ever lost.

The test APK on the `android-test` release is still signed with the test key, so testers who sideload it can keep updating.

## 2. Moderator alerts for Ummah

When something is reported, hidden after 3 reports, or a new account posts a photo, the Worker can tell you straight away. Set either option as a secret on the Worker: Cloudflare dashboard, **Workers & Pages > noor-muslim-companion > Settings > Variables and Secrets**, type **Secret**.

- **Phone notification (no account needed):** install the ntfy app, subscribe to a topic with a long random name, and add `ALERT_NTFY_URL` = `https://ntfy.sh/<that topic>`. Anyone who knows the topic name can read the alerts, so make it hard to guess.
- **Email:** make a free account at resend.com, create an API key, and add `RESEND_API_KEY` and `ALERT_EMAIL`. Without your own domain, Resend only sends to the address you signed up with, so use that address.

With neither set, moderation works as before, without alerts.

## 3. Extra moderators

A moderator sees the **Moderation** screen in Ummah. To make a trusted tester a moderator, in the Cloudflare dashboard open **D1 > noor-community > Console** and run:

```sql
UPDATE users SET is_admin = 1 WHERE username = 'their_username';
```

Moderators' own photos are never held.

## 4. Play Console answers that come from this app

- **Privacy policy:** `https://noor-muslim-companion.bradleriki.workers.dev/privacy`
- **Account deletion link:** `https://noor-muslim-companion.bradleriki.workers.dev/privacy#delete-account`
- **App access:** most of Noor needs no sign-in. Posting in Ummah does: create an ordinary Ummah account for Google's reviewers in the app and give its username and password in the App access form.
- **Ads:** no ads.
- **Target audience:** 13 and over, matching Ummah's sign-up.
- **Content rating:** users can interact and share content (Ummah).
