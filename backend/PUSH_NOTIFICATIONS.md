Background push notifications
=============================

Events
------
- Visit plan assignment alerts the assigned user on their subscribed devices.
- Applying leave alerts all subscribed admin/HR accounts. Reasons are not included.
- A signed-in user can send a test notification to their own devices from the bell panel.
- Notification taps open /login with the correct section (HR > Leaves or Visit Plans).

Installation and permission
---------------------------
The site includes an install manifest and app icons. Serve the frontend over HTTPS.
On iPhone/iPad, add the app to the Home Screen and open that installed app before
requesting notification permission. Permission must be granted with a user action;
installation and login alone cannot grant it. A Location/Notifications setup screen
appears on installation or the first installed-app launch, before or after login.
After granting notification permission before login, signing in binds the device
subscription automatically. Setup remembers that the permissions were reviewed;
blocked permissions can be changed later in device settings.
Once permission is granted, opening the app restores/rebinds the subscription
silently; the notification panel does not need to be opened. Reconnection retries
subscription registration. Logout unsubscribes this device.

Backend configuration
---------------------
Install backend dependencies (`npm install`). Set VAPID_PUBLIC_KEY,
VAPID_PRIVATE_KEY and VAPID_SUBJECT (your real HTTPS contact URL or mailto address).
Keep the same key pair on every deployment. The private key stays on the server.
Local keys are saved in git-ignored backend/.env with the existing project support
email as the contact subject. Never print or commit the keys.

Restart the Express backend to start the persistent dispatcher. It must run as an
always-on process (or invoke the dispatcher from a reliable external scheduler in
serverless deployments). The browser may be closed: sending uses the backend and
receiving uses push-sw.js. Do not cache push-sw.js indefinitely or rewrite it to HTML.

Reliability and transfer
------------------------
MongoDB pushevents/pushjobs retain pending delivery across backend restarts.
Source pushPending flags recover a crash between saving a leave/plan and enqueueing
its alert. Event/device IDs prevent duplicate enqueueing. Jobs claim a short lease,
retry transient network/429/5xx errors with backoff, and expire after 72 hours.
Provider TTL allows offline-device delivery after reconnecting within that window.
Expired 404/410 endpoints are removed. Other permanent failures are marked failed.
Inspect job status/lastStatus for diagnosis; never log subscription URLs or secrets.
A sent status means the provider accepted the message, not proof the user saw it.
Notification tags remain stable across retries. This is at-least-once delivery;
an interrupted send can be retried. Logout/account rebinding cancels mismatched jobs.
No browser polling is needed for push. The backend checks its indexed queue once
per minute and wakes immediately for new events. It retains only 3 days of jobs.

Verification
------------
1. Run `node --test backend/tests/push.test.mjs` for isolated queue/worker tests.
2. Deploy frontend and restart backend with matching persistent VAPID keys.
3. Log in as admin, enable notifications, and send a test from the bell panel.
4. Close the installed admin app; from an employee device apply leave.
5. Verify a system alert arrives; tap it and confirm HR > Leaves opens.
6. Close the employee app; assign that user a visit and verify the visit-plan alert.
7. Log out on a device and verify it stops receiving subsequent account alerts.
8. Test offline/reconnect and background behavior on the actual target phones.

Browser permission, internet access, a running backend and OS notification settings
remain required. Force-stopping the browser/app, OS restrictions, Focus/Do Not Disturb
or revoked permission can block or delay display. Web Push cannot override these.

The push session used to bind a device expires after 30 days; re-login if registration
returns 401. A previously saved valid subscription continues receiving events even
while the browser is closed; provider expiry is separate from this login token.
