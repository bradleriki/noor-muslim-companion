# Getting Noor onto Google Play

Steps that only the owner of this repository can do, in order. Each takes a few minutes.

## 1. Save the Play upload key as GitHub secrets

Google Play needs every app bundle signed with your own upload key, which never goes in this repo. Once the key file exists on your PC:

1. Copy it as text in PowerShell, in the folder that holds it (use your file's name):

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("noor-upload.jks")) | Set-Clipboard
   ```

2. On GitHub: this repo, **Settings > Secrets and variables > Actions > New repository secret**. Add four secrets:

   | Name | Value |
   |---|---|
   | `NOOR_UPLOAD_KEYSTORE_B64` | the text you just copied |
   | `NOOR_UPLOAD_STORE_PASSWORD` | the keystore password |
   | `NOOR_UPLOAD_KEY_ALIAS` | the key's alias |
   | `NOOR_UPLOAD_KEY_PASSWORD` | the key's password |

3. Run **Actions > Android Play release > Run workflow**, then download the `.aab` from the run's **Artifacts** and upload it in Play Console. Turn on Play App Signing when Play Console offers it, so Google can reset the upload key if it's ever lost.

Keep the key file and its passwords backed up outside this repo. The test APK on the `android-test` release is still signed with the test key, so testers who sideload it can keep updating.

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
