# Lists: Firebase Setup

## Temporary Guest Shopping Links (Prepared)

The guest client is gated on two one-time owner confirmations: enable the Anonymous sign-in provider in the existing lists-95c4f project (leave Google enabled), then publish the complete current firestore.rules. Neither needs repeating when sharing a link. Anonymous enablement does not itself grant any data access. No Cloud Function, billing upgrade, service-account secret, public-read wildcard or new index is required.

The owner confirmed enabling Anonymous sign-in. Rules publication for 433d3ed is still awaiting confirmation; keep the guest client local and unreleased until that final step. This is owner confirmation of provider configuration, not an independent production check.

Rules add groceryShares (256-bit random document-ID capabilities, member-created with two-day/two-week expiry capped at fourteen days and irreversible early revocation) and private groceryGuestSessions/ANONYMOUS_UID claims containing only a known share ID. Each guest read/write checks that share's household/environment/expiry/revocation. Guest queries are limited to item/catalog/store records; saved lists, meals, task/account/member data and history collection reads stay denied. Guests may check off/undo, and optionally add/edit shopping items, never catalog/store/list administration or physical deletion. Guest purchase/command records are UID-prefixed and other visitors cannot read them. Owner Google auth is unchanged. All 280 local demo-emulator checks pass, including expiry, revocation, malformed shares, cross-scope denial and add/check-only permissions. The client must remain unreleased until both confirmations; this is not a claim of live publication.

## Meal Recipe Ingredient Memory

The owner confirmed publishing the complete rules from rules-only commit f5b505b, clearing the meal-recipe client release gate. This is owner confirmation, not independent production-rules verification. The update permits optional numeric ingredientsAddedAt on existing household saved lists, bounded to valid timestamps and monotonic on updates. It remembers explicit recipe-to-shopping additions across members/devices without changing recipe ingredients or meal text. Legacy lists remain valid without the field; no collection/index or migration. All 224 local demo-emulator checks pass. Website pushes do not publish rules.

## Recently Added Saved Lists

The owner confirmed publishing the complete rules from rules-only commit 7c8b31c, clearing the Recently added client release gate. This is owner confirmation, not independent production-rules verification. The backward-compatible update allows listSort recent in owner-private grocery preferences and optional numeric value.createdAt on household saved lists. Creation time is immutable after creation; legacy lists remain valid without a date and are never backfilled. No new collection or index is needed. All 212 local demo-emulator rule checks pass; no further publication step is required for this release.

## Personal Saved-List and View Preferences

The owner confirmed publishing the updated Firestore rules from rules-only commit 8f936a8, clearing the personal-preferences client release gate. This is owner confirmation, not independent production-rules verification; no additional publication step is currently required. The rules add owner-only grocery preference documents at listUsers/UID/preferences/grocery-SCOPE, separated by household/environment, and optional main-preference fields extendedDays, completedToday, desktopColumnOrder and editorModes. Grocery documents store personal stars, custom order, saved-list sort, selected store, grouping and aisle-label choice. They never write shared recipes or another user's preferences. Existing clients remain compatible. All 202 demo-emulator rule checks pass; no production writes. Git pushes do not publish rules.

## Recipe Imports

Prepared recipe imports create only ordinary household grocery list records with name, entries and archived:false. Ingredient notes, quantities, units and defaultToAdd use the existing entry format. No new collection, field rule, index, API key or OCR service is needed. Existing revision-checked commands/receipts provide atomic batch saves and offline replay. The actual SDK/demo-emulator test verifies ten imported lists across offline reload and partner sync; no production data is used.

## Recent Shop Deletion

Prepared a rules-only expansion for household grocery `shop--YYYY-MM-DD` records with `type:'shop'` and `value:{deletedThrough:number}`. It removes a day's purchases through a cutoff from app history/recommendations without changing purchase snapshots, Undo state, shopping items or catalog defaults. Later purchases on that same day remain visible. Cutoffs only advance, ordinary revisions apply, and outsiders/anonymous/nonmember administrators cannot write them. Saved-list deletion uses the already-supported archive flag. No new collection or index is needed.

The owner confirmed publication of the complete rules from rules-only commit `28e6860` on November 29, 2026, clearing the shop-deletion client release gate. The expanded rules passed all 179 checks against a local demo-only emulator. This is owner confirmation, not independent verification of production publication. Git push alone does not publish Firestore rules.

## Meal Plan Update

Groceries meal plans add a household-only `meal` record to the existing groceries collection, keyed by calendar date (`meal--YYYY-MM-DD`) with `{text}` up to 1,000 characters. Blank text clears that day. No task schema, new collection, index or public access is needed. Revision checks, command receipts and the grocery offline outbox remain unchanged. The owner confirmed publication of the rules-only commit f595723 on November 28, 2026, clearing the meal-plan client release gate. No further owner step is needed based on that confirmation; this is not independent verification of production rules. All 166 local demo-emulator rule checks passed. GitHub publication does not deploy Firestore rules, and existing grocery/task clients remain compatible.

## Free Today Ordering

Optional account preference `todayOrder` records a household/environment scope, Pacific date and up to 2,000 unique task IDs. It saves personal free ordering and the daily starting queue without changing task dates/ranks or another user's order. This is the exact permission already published and confirmed by the owner for commit 9de584f on November 26, 2026; it is now reinstated and used by the client. No additional owner step is needed based on that confirmation. This is not independent verification of live rules. Existing clients remain compatible. Preference hydration must finish before the app saves a new-day starting queue, so an old cache cannot overwrite a newer device's arrangement.

## Completed Today Preparation

The Completed today feature needs optional numeric `completedAt` on tasks. The current rules accept that field without requiring it, so existing clients/tasks stay compatible. Private/shared permissions are unchanged. Completion time is the original action time, including offline actions, not the latest edit/upload time. Legacy tasks without a recorded completion time are not guessed into today's history.

The owner confirmed publishing the complete updated rules in [Firestore Rules](https://console.firebase.google.com/project/lists-95c4f/firestore/databases/-default-/security/rules) on November 26, 2026, clearing the client release gate. This is owner confirmation, not an independent production-rules test. The optional-field rules passed 151 isolated demo-emulator checks. A GitHub push alone does not publish database rules; future schema expansions need the same rules-first deployment sequence.

## Groceries Update

The dedicated grocery workflow adds membership-protected `groceries`, `groceryPurchases` and `groceryCommands` collections beneath the existing household/environment. No new Firebase project, database, account or composite index is needed. To-do data is not migrated or cleared.

**Owner action required:** open [Firestore Rules](https://console.firebase.google.com/project/lists-95c4f/firestore/databases/-default-/security/rules), replace the editor with this repository's complete `firestore.rules`, then Publish. GitHub pushes do not publish these rules. Until published, grocery reads/sync show an explanatory error; queued edits remain on-device. After publication, reopen Lists or use Settings -> Offline & sync -> Retry sync. Keep the rules private/member-only.

Website: https://talrme.github.io/lists/

Firebase project: `lists-95c4f`

Google sign-in, Pages authorization, Firestore, and the Tal/Sophie household are already configured. Do not recreate them or copy user IDs into code. The production data still lives under the historical `environments/staging` path; do not rename, migrate, seed or clear it.

## Required for Someday, Tags, and Account Settings

The November 24 update also permits Waiting tasks without a follow-up date. They remain private/shared under the same access rules and appear in Later plus Waiting. Publishing website files alone does not apply this database validation change.

Publish the current repository rules. They add optional task `someday`/`tagIds`, private account preferences, and a household/personal tag directory. Existing private/shared task permissions, invitations and read-only administrator access remain protected.

**One manual step now: publish the rules.**

1. Open [Firestore Rules](https://console.firebase.google.com/project/lists-95c4f/firestore/rules).
2. Open the repository's [firestore.rules](https://github.com/talrme/lists/blob/main/firestore.rules) in another tab.
3. Click **Raw** and copy the entire file. Do not copy a diff with plus/minus markers.
4. Replace the Firebase rules editor contents with that file, then click **Publish**.
5. Wait for confirmation and tell Codex **done**.

A Git push does not publish Firestore rules. The updated rules were tested locally; that is not proof of live publication. Until publication, new tags/preferences/Someday saves can be denied. Drafts and queued metadata stay on the device with a visible error; ordinary existing task data is not deleted. After publishing, reopen Lists or use Settings -> Offline & sync -> Retry sync.

No new project, public permissions, billing upgrade, service account, Cloud Function or Google Sheet is needed. If Firestore asks for an index, use its console-generated link for the `tags` collection, `visibility` + `ownerUid`, Collection scope. Both tasks/tags declarations are in `firestore.indexes.json`.

## What Syncs

The November 25 update adds owner-only `dismissed` and `sortOrder` fields to each existing daily-pick receipt. Publish the current complete rules to enable Not today / Undo and saved daily placement. The chosen task ID and creation time remain immutable, and no task content, dates, ownership or completion changes are needed. Website publication alone does not enable these receipt writes.

- Tasks, assignments, dates, completion and canonical non-Today ordering: existing household task documents.
- Style, color palette, enabled Someday list, task-audience filters and personal Today order: `listUsers/UID/preferences/main`, editable only by that user. Today order uses the existing durable metadata queue, including offline changes.
- Tag directory: `listSpaces/HOUSEHOLD/environments/ENV/tags/TAG_ID`. Shared tags are readable/editable by household members; personal tags are private to their creator except the disclosed administrator read-only preview.
- Daily Later pick: existing per-person/day receipt; Someday is explicitly ineligible.
- Animations, gestures, editor mode, extended-day count and desktop-board preference remain device-local.

Optional fields preserve compatibility with old tasks. No automatic history rewrite is required. Account settings and tags have their own durable offline queue, included in Pending changes/sign-out protection. The metadata queue is not mixed into task replay.

## After Rules Publication: Check on Real Phones

Use your real signed-in browsers for these deliberate checks, not production fixture seeds:

1. Change color/style on one device; verify the same account's other device updates. Sophie keeps her own appearance.
2. Enable Someday for Tal. Verify Tal sees it on both devices, Sophie does not unless she enables it.
3. Add an idea there, hide the list, and find it in search. Re-enable to restore the tab.
4. Add Personal and Household tags to a private task; verify only Household names are offered to Sophie.
5. Share the draft: its Personal tags are removed with an explanation before Save.
6. Disconnect after an online visit, change a task or setting, reconnect with Lists open, and confirm upload.

Automated tests use synthetic identities and local demo-project emulators only. They do not prove actual Google OAuth, physical phone keyboards or OS installation behavior.

## Household Management

Only verified `talrme@gmail.com` has Admin. In Settings -> Admin -> Households, Manage edits names/invitations; New household creates another household for invited Google accounts. Household creation never overwrites an existing link. Member registration records an already-authorized identity; it does not grant access.

Sophie signs in with `sophiegreen2@gmail.com`. Invited people can be assigned shared tasks by email before first visit; Google photos appear after registration, with initials as fallback. Uninvited accounts may authenticate but cannot read household data.

Removing an invitation revokes access without deleting tasks; reinviting the same account restores access. Changing households is in Settings -> Account & privacy. Share/install links preserve the household.

Tal's View as user is explicitly read-only, including private tasks as requested. It cannot edit, create picks, impersonate authentication, or cache the previewed user's task data. Preferences and personal tag reads have the same disclosed admin-read exception, not a write bypass.

## Safe Testing

Settings -> Admin -> Testing manages the isolated Playground. Create/invite, add examples explicitly, and test across real invited Google accounts. Reset rotates only the validated Playground namespace, retaining old test rounds and all real household data. No public sandbox or fake-account sign-in exists.

## Reproducing Initial Project Setup

Only for a genuinely new project: create Firebase project -> register a Web app without Hosting -> enable Google Authentication/support email -> authorize `talrme.github.io` -> create Firestore in production mode -> configure the public Web object -> publish rules -> create households from the admin UI.

For local sign-in, authorize localhost and 127.0.0.1 too. Never put service-account JSON, OAuth secrets or Admin SDK keys in this repository. Website config is public; rules enforce actual access.

Google sign-in persists locally. Private browsing, cleared storage, revocation, or an independent installed-app browser context can require another login. First login and an unvisited household require internet. Cached offline edits upload with Lists open; closed-app background uploading and indefinite storage retention are not guaranteed.
