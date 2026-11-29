# Lists: AI Handoff

Current implementation and maintenance contract, reviewed 2026-11-26. This is not a changelog. Use git history and [VERIFICATION.md](VERIFICATION.md) for past iterations. Keep this file, [README.md](README.md), [AGENTS.md](AGENTS.md), and the one-minute in-app guide accurate when behavior changes.

## Project and Non-Negotiable Boundaries

- Repository: `/Users/talg/Desktop/Websites For Fun/lists`; remote `https://github.com/talrme/lists.git`; branch `main`; Pages `https://talrme.github.io/lists/`.
- All websites belong under Websites For Fun unless the user specifies otherwise.
- The root page is the real app. Staging pages and chooser are removed. Five Appearance styles share the same runtime and data: 1 Clear Day, 7 Daybook, 4 The Edit, 8 Metro, 9 Block Party. Do not regenerate staging sites.
- Firebase project is `lists-95c4f`; `config.js` contains public web config. **Preserve `config.environment='staging'` and all existing real data.** This is a historical production database path, not an invitation to migrate, clear, or seed it.
- No production data mutations for automated testing, no public Firestore fallback, no runtime sample-data mode, no hardcoded real UIDs, and no service-account/Admin SDK secrets.
- Google authentication plus trusted household membership enforce access. Private tasks remain private to their creator, except the explicitly authorized Tal admin read-only preview. Admin reads do not grant admin writes.
- The user approves ordinary pushes unless requesting a local-only preview. Respect any explicit local-only work. Never claim Pages deployment or database rules publication merely because git push succeeded.

## Runtime Map

| File | Responsibility |
| --- | --- |
| `shared/app.js` | Composer, keyed rendering, dialogs, view/audience state, daily pick orchestration, completion overlays, settings and auth gate. |
| `shared/groceries.js`, `shared/groceries.css`, `shared/meal-plan.js` | Household shopping UI, compact quantities, catalog CRUD, saved lists, store routes, daily history and ten-day meal plan. |
| `shared/grocery-catalog.js`, `shared/grocery-core.js`, `shared/grocery-store.js` | Curated static defaults, pure commands, scoped listeners and durable idempotent grocery outbox. |
| `shared/core.js` | Pure date keys, business days, schedule selection, list membership, daily pool, task validation and ordering. |
| `shared/organizer.js`, `shared/tag-field.js` | Account settings/tag directory, canonical merges, durable metadata queue and tag picker. |
| `shared/asana-review-core.js`, `shared/asana-review.js` | Local-only admin CSV review, recommendations, decisions/Undo/comments and private backup/restore. |
| `shared/task-fields.js` | Shared create/edit fields, assignment, exact/follow-up dates, description handling and escaped markup. |
| `shared/firebase.js` | Firebase SDK/auth, scoped listeners, revisioned transactions, households, daily receipts, offline replay and sync state. |
| `shared/device-store.js` | Account/household/environment IndexedDB records, atomic queue updates and task projections. |
| `shared/gestures.js` | Vendored Sortable integration, hold-to-drag, directional swipes and surrounding-day reflow. |
| `shared/completion-press.js` | Native-button pointer feedback, captured-touch cancellation and press-time render guard. |
| `shared/completed-today.js` | Completion transition timestamps, Pacific-day filtering and separate keyed accomplishments projection. |
| `shared/section-add.js` | Private per-section task drafts and stable inline quick-add fields, with retry IDs and workspace reset. |
| `shared/day-groups.js`, `shared/day-wheel.js` | Weekend grouping and accessible 1-10-day scroll-snap setting. |
| `shared/visibility.js`, `shared/search.js` | Owner display filters and local title/description search. |
| `shared/motion.js`, `shared/notices.js` | Effect preferences/cleanup and independent Undo notices. |
| `shared/mobile-ui.js` | Drawer swipe dismissal, visual viewport sizing and keyboard-dismiss protection. |
| `shared/updates.js`, `sw.js` | Safe automatic software refresh and allowlisted public-shell/SDK caching. |
| `shared/households.js`, `shared/admin.js` | Identity/invitation helpers and admin household/read-only-preview UI. |
| `shared/playground.js`, `shared/testing.js` | Admin-only isolated Playground validation, examples, reset and UI. |
| `shared/guide.js`, `shared/styles.css` | Brief in-app guide and shared responsive styles/palettes. |
| `tools/build.mjs`, `tools/serve.cjs` | Generate root HTML/manifest and serve a no-store local preview on port 5195. |

Icons, QR generation and sanitized read-only Markdown use vendored libraries. Use the existing Lucide icon set, not remote icon services. The details button is a rounded, thick-stroke double-chevron using theme `currentColor`; internal `leaf-options` naming is historical, not a visible leaf.

Completed today is default-on below today's active tasks in single-day view, and after the last day outside date groups in expanded/merged views, across all To-do scheduling lists (not other apps). Apply private authorization and audience filters, allowing the owner's daily-pick receipt as with active Today. Rows use `data-completed-task`, not active `data-task`/`.task-row`, so Sortable and active FLIP never include them. Names open details; reopen controls remain in the full Completed view. The compact projection contains only crossed-out name buttons, with no count/dividers/checkmarks. Add the heading “Today's completed tasks” only in expanded multi-day views; hide it in Today-only view. A small Hide/Show completed tasks text control follows the names. This control and Settings share `prefs.completedTodayVisibility[uid]`, local to this device. Clear projection on workspace changes and recompute at Pacific midnight. `completedAt` is optional numeric action time, written with the completed transition and replayed as a coherent pair; edits do not reset it. Reopen clears it; Undo restores the original value, including explicit legacy null. Never infer from updatedAt or retroactively date legacy completions. New fields require rules-first publication.

## Household Groceries

- Separate household-only workflow. No owner/private/shared, due-date, Today/Week/Later or daily-task-pick logic applies. Legacy category=grocery tasks are untouched and ignored, not migrated/deleted. Returning from background preserves an active grocery screen and draft.
- Grocery composer suggestions use a combobox/listbox with input-retained focus, aria-activedescendant and a visible selected option. Up/Down clamp at the ends (initial Up selects last); Enter adds the selected catalog item through the existing command path. Typing resets selection; Escape/Tab/blur/outside click or tap/draft reset clear it. IME/modified arrows stay native. No selection retains exact-name/alias/new-item submission. Outside pointer-down and click dismiss in capture phase without requiring a focus change or clearing text. Click/touch selection remains supported. `tests/grocery-keyboard.cjs` covers desktop/phone keyboard behavior with synthetic fixtures.
- Meal Today/Tomorrow labels include weekday names in their secondary dates. Show previous days reveals seven prior dates per click using already-loaded dated records, with no new queries or empty writes. Back to today hides history without deleting it; keep focused/dirty/saving rows safe until settled. Expanded rows are chronological and retain node identity/focus across snapshots. Enter advances through past days into Today. History depth is transient, reset on refresh/scope reset; the ten upcoming dates remain unchanged. Cross-year dates include the year. Meal tests cover history/edit/collapse and calendar/DST boundaries.
- Catalog: 412 options (399 curated from 884 source PDF bullet entries, plus 13 marked Added staple). No PDF/email metadata/personal-name labels/historical counts are committed. Defaults are 1 each, eggs 1 dozen. Baseline is public app data; household overrides and additions remain membership-protected. No shopping/purchase seeds. The numbered catalog review is a local document outside this public repo; no custom review feature was requested.
- New shopping add/edit/delta and purchase commands opt into `rememberDefaults:true`. `refsFor` includes/deduplicates matching catalog documents; the shared reducer atomically remembers final name/category/quantity/unit/notes from successful shopping changes, retaining catalog aliases/locations/archive/source (static baseline metadata on first override). Empty notes intentionally clear the default. Failed/stale/skipped operations, removal, Undo, meals and saved-template edits do not change defaults. Saved-list additions count as actual use, but existing template/purchase snapshots never change. Old queued commands without the flag retain their original behavior, with no migration or retroactive writes. Purchase remembers existing older shopping items too. Receipt retries cannot duplicate catalog revision/quantity changes. `grocery-defaults.cjs`, pure grocery tests and actual-SDK `admin.cjs` cover remembering, offline replay and concurrent final totals.
- `groceries/{id}` under existing household/environment stores `{type,key,value,rev,updatedAt}`, IDs `type--key`, types item/catalog/list/store/meal. One active item per canonical catalog ID; never silently convert units. Catalog overrides layer over static defaults. Archive rather than destroy history. Saved-list entries snapshot clean values; editing active quantities never edits templates. Duplicate active additions need explicit increase; template adds skip existing unless explicitly enabled.
- Meal plan defaults to a flat ten-calendar-day tab (Pacific today plus nine), with one multiline text area per date. `meal--YYYY-MM-DD` stores only `value:{text}` up to 1,000 characters; blank clears without deleting the record. No private fields, recipe links, catalog entries, ingredient creation or automatic empty writes. Generic grocery patch commands and receipts provide offline replay; same-date last uploaded text wins, other dates are independent. Stable DOM preserves focus, selection and unsaved input during snapshots. Autosave after 500ms or blur; plain Enter saves and synchronously focuses the next date (keeps the phone keyboard), Shift+Enter inserts a newline. IME composition and other modified Enter presses are not intercepted. Last-day Enter saves in place, without extending the range. Failed local saves retain draft/error, saving marks data-saving for update protection. Scope reset cancels timers/handlers and guards in-flight responses. Midnight rolls the window without re-keying meals; retain a focused/dirty/saving old row until safe. Shopping drafts survive tab switches. Shopping list is the initial tab only without a restored session location. Older dated meal records remain retained.
- Initial stores: Trader Joe's Emeryville (default) and Berkeley Bowl. Trader Joe's has generic category-named starting sections, not verified aisle numbers/walking order; existing household store overrides replace the baseline and are never reseeded. `grocery-location-field.js` mounts native Store/Location selects in shopping/catalog editors, initially Trader Joe's. Exact category/section matches are marked suggested until Save, never written on open/Cancel. Explicit empty mappings suppress future guesses; unavailable IDs remain readable rather than silently cleared. Shopping commands attach only visited store `catalogLocations` to the item row; the reducer merges those keys into the transaction's current catalog map, preserving other stores/aliases. Catalog-editor revision checks protect full-map edits. Store/section IDs survive renaming/reordering, and unmapped items remain visible.
- Under Add a Grocery, View Options and Add from Saved Lists are the only two quiet shortcuts; no footer controls. Drawer/modal view controls share the selected store and two mode sections. Category owns default-off `groceryShowAisles`; Store Aisles owns default-off `groceryShowCategories`. Inactive fieldsets are grayed/disabled, mode buttons remain usable. Stored known-location names become quiet category-mode row subtitles; no guessed/unmapped subtitle. Store mode can show current shopping categories. All view controls are device-local and live-synchronized between drawer/modal; initial store defaults to Trader Joe's only without a saved selection. Any store uses categories. Recent shops stays in the menu. Native row-button tooltips remain.
- Purchase notices pass an optional `undo.action:{label,run}` to `notices.js`; Set aisle retains the independent Undo action, expiry, hover/focus pause and touch dismissal. Both actions check workspace epoch/read-only state. The quick aisle form captures purchase store, falls back to the default, saves a catalog-only change on native select change, and never touches the shopping item revision/purchase. Thus Undo remains valid. Guard stale form scopes.
- Normal Item catalog retains its full CRUD list; its table icon opens `grocery-catalog-table.js` as a full-screen dialog. Store/search/All items/On shopping list filter already-loaded catalog data, with native inline aisle/category selects. Category edits affect catalog defaults only; active-item quantities/categories/notes and templates/purchases are unchanged. On shopping list includes archived catalog items still active; All items excludes archived. Item names and headers are sticky inside a bounded horizontal/vertical scroll region. Keyed nodes retain focus through snapshots. Per-row pending guards, local-failure draft/Retry/Discard state, scope disposal and a scoped `_beforeClose` hook prevent losing unfinished saves; read-only rows stay disabled. Saving means durable local queue acceptance, not server acknowledgement; later server conflicts remain in normal Pending changes.
- `grocery-catalog-edit.js` builds revision-checked catalog-only commands, preserving aliases/source/archive/defaults/other stores. `catalogItems` adds virtual fallbacks for older custom shopping records missing a catalog override, without writes/migration; the first explicit edit may create the override. Static defaults and existing overrides always win. Table/quick edits use the same offline receipt path, no new listeners or queries. `grocery-aisle-workflow.cjs`, pure helper tests and actual-SDK `admin.cjs` cover purchase Undo, live display, bulk editing, failure/close/reset guards and offline cold-reload/reconnect.
- UI-only `inputQuantity` treats blank/zero as one in shopping/catalog/template forms (native min=0, not required). Persisted `quantity`/`cleanItem`, reducers and rules remain strictly positive, so old queued data and negative quantities are not silently normalized. Remembered defaults receive the normalized value.
- Shopping/catalog item forms use `.grocery-item-form`, hide the redundant global heading/X visually, and retain a generic accessible heading/form label. Field order is Item, Quantity/Unit, Store aisle, Category, Notes (catalog metadata follows). Save/Close actions are at both top right and bottom; Close discards unsaved changes. Store name/pencil is compact beside Store aisle; the store select starts collapsed, expands with an accessible button, then collapses and focuses the aisle after selection. Store changes remain local to the form until Save. Saved-list/store forms retain their existing headers/actions. Add/edit still does not focus the name/raise the keyboard. Scoped CSS must not leak into the next modal.
- `groceryPurchases/{uuid}` stores full quantity/unit/name/category/notes/store, Pacific date/time, source item ID and post-purchase revision. All stores on one date form one shop: no session, threshold or End trip. Undo marks a purchase undone and restores only its unchanged inactive item; it cannot overwrite re-added/edited items. Recent shows three days; latest300 purchases have a live query, Older loads more. Frequently bought means >=3 of last10 currently loaded shopping days, not guaranteed full-history analytics.
- `groceryCommands/{uuid}` is an immutable receipt written atomically with results. Retries read it before applying quantity/purchase changes again. No receipt listener. Pure reducers power projection and transaction writes; explicit forms check revisions. Stale conflicts remain reviewable. Do not replace this with blind increments or a single full-household document. Future receipt TTL needs a deliberate maximum offline-retry policy first.
- Cache key `[uid,household,environment,'groceries']`; separate durable outbox contributes to global Syncing, Pending changes, sign-out and update protection. No disk cache in admin preview. Grocery reads start lazily on use or pending recovery; no polling. Network resume retries all queues after enableNetwork. All three outboxes wait for their Web Lock instead of dropping an ifAvailable=false wake-up; keep scope/epoch checks when a queued lock starts. A forced-contention emulator test covers this. Concurrent non-increasing adds/already-purchased checks reconcile as no-ops; stale quantity deltas never resurrect bought items. Explicit stale form edits still require review.
- Preserve native completion cancellation/thumb-side preferences. Live updates must not replace an open form or input. Passive Saved lists refreshes incoming changes. Quantity1 hides steppers until tapped. Purchased means the full quantity.
- Publish rules separately; git push is not deployment. Household members share groceries, admin can read but not write as a nonmember. Rules constrain types/quantities, revisions, receipts and purchase edits. Never make rules public to work around publication.
- Focused tests: grocery.test.js, meal-plan.test.js, groceries.cjs, meal-plan.cjs, refresh-navigation.cjs, rules.cjs and admin.cjs (actual SDK/demo emulator: two-account quantities/meals, offline cold reload, purchase/Undo and shared-list arrival). No real household test mutations.

## Dates, Lists, and Scheduling

Use Pacific date-only keys via `dayKey` and `addDays`, never UTC-midnight comparisons or milliseconds-per-day arithmetic. Weekdays exclude Saturday/Sunday, not public holidays.

- Visible labels are **Today**, **Week**, **Later**, plus account-opt-in **Someday / Maybe**. Internal `asap`, `today`, `upcoming` and existing element IDs remain for compatibility; do not rename stored modes just to change visible text.
- Today: due/overdue effective dates plus the current daily Later projection.
- Week: effective date strictly after today through `weekHorizon(today)`, the fifth future weekday. Today dates never belong to Week.
- Later: absent effective date or dates beyond that horizon. Explicit weekend dates inside the window still belong to Week.
- Optional task `someday:true` is a separate scheduling state: todo only, dueDate/followUp null, waiting false. Exclude it from Today/Week/Later, taskDay and daily pools, even if an old receipt points at it. Completed view/search can still find it. Hiding the personal tab keeps all data and sharing intact; search finds hidden Someday. Explicit moves to Someday confirm clearing dates/waiting. Moving out restores active scheduling, not an old hidden date.
- Effective date is `followUp` when Waiting, otherwise `dueDate`. Waiting is an overlapping filter, not a fourth scheduling bucket.
- Creating with Week chooses once from `businessDays(today)`: five weekdays including today when eligible. If today is selected, the task appears only in Today.
- Punting from Today uses `businessDays(addDays(today,1))`: five weekdays strictly after today. Every generated punt date fits Week. Do not revert to following-calendar-Monday-Friday logic.
- Later right-swipe and Week left-swipe move to Today. Today right-swipe punts. Opposite directions do nothing.
- Legacy explicit `nextWeek` remains in core for compatibility but is not called by actual punt controls.
- Dates do not reroll on unrelated edits. Manual exact dates retain internal `when=date`; clicking the already-matching timing segment preserves date and Waiting.
- Later approximate shortcuts choose a weekday around two weeks, one calendar month, or two calendar months ahead. Month-end clamps; weekend targets roll forward; choose among two preceding weekdays, target, two following weekdays. Store the resulting exact date.
- Waiting first enables with a one-week follow-up; 3/7/14/30/90-day presets use day offsets. Manual changes deselect presets and show Custom. A resumed saved date also shows Custom.

Do not migrate existing due dates: provenance cannot distinguish an old punt from a deliberate manual date.

### Daily From Later Pick

Exactly one saved pick per person, household/environment, and Pacific day. Eligible tasks are incomplete, nonwaiting To-do items in Later, privately owned by self, shared assigned to self/own email, or shared unassigned. Farther-out dated tasks qualify without modifying their dates. Other people's private/assigned tasks do not qualify.

The receipt stores chosen task ID and server creation time. New empty pools do not write null receipts. Candidate-ID changes retry an empty draw without polling; a legacy null receipt may be filled once under current rules. Nonempty receipt taskId/createdAt remain immutable; owner-only dismissed and sortOrder are editable. Completing, punting, choosing Not today, deleting or otherwise rescheduling the selected item consumes that day's pick; do not draw a replacement. Punting is not completion. The next day may select the same unfinished eligible task.

Only today's receipt projects a task into Today. `isToday` applies that projection only while the task still belongs to Later: punting it into Week must remove the projection. This deliberate Today/Later projection is not Today/Week overlap. Owner DISPLAY filters may be bypassed for the eligible daily pick, never privacy checks. Offline reuses a cached receipt; a new draw waits for a connection. Guard async pick results and cache writes against account/household/environment changes.

## Composer, Details, and Search

- Compact composer first: hamburger left, name field, double-chevron details button right. No large title/date/banner or Plus button.
- Empty timing taps browse. Nonempty home timing taps Today/Week/Later submit immediately without changing view. Enter adds using current-list timing. Modal timing only changes the draft.
- Reuse stable `pendingCreation` ID, date and `creationOrder` rank on retries. New tasks are placed first within their category. Edits do not reset order.
- Default editor is modal; optional inline remains. One editor/composer expansion at a time. Preserve keyed form/input nodes through snapshots so phones do not lose focus, text, or keyboards.
- Add modal moves the SAME composer node into the dialog. Restore the input/actions to their original home before removing temporary header or dialog content.
- Task name is the editable top heading, with muted Task name label, sticky top Save/Cancel and bottom Save/Cancel. Edit has confirmed Delete. Generic duplicate heading/X is hidden only for task forms.
- Add/edit focus Save, not the input; tapping the name opens the keyboard. Search deliberately focuses its input and has no duplicate visible title.
- X/Escape/backdrop on add preserve current-session draft. Explicit Cancel clears it. Do not promise drafts survive browser reload. Dirty inline switches ask before discarding.
- Native dialogs support X/Escape/backdrop. Backdrop dismissal requires both pointerdown and click outside, preventing keyboard resize from closing a draft. Drawer has its own animated close path.
- Phone dialogs scroll within `visualViewport`, with sticky actions. Keyboard dismissal must not cancel the modal; recent-keyboard protection is 650ms. Keyboard-visible lower corners are square at the viewport edge. Physical Android IME/back behavior needs device checks.
- Description is bounded plain text, max 10,000 characters. No rich-edit toolbar. Preserve older text; read-only preview uses restricted Marked + DOMPurify output, no raw trusted HTML, scripts or images.
- Clicking any native date input invokes `showPicker` when available; unsupported browsers retain normal input behavior.

Search uses already authorized task data across categories, ignoring audience DISPLAY filters but not private ownership. Default excludes completed every opening. Opt-in checkbox includes completed after active results, with a Completed heading, checked circles and muted strikethrough. Markers are informational, not completion buttons. Search is case/accent insensitive with substring matching and single-character typo tolerance for terms of at least four characters. All terms must match; query is bounded to 200 characters/12 terms, with at most 100 results. No database query per keystroke. Results open normal edit or read-only admin preview.

## Tags and Desktop Board

Up to 20 validated opaque tag IDs per task. The authorized tag directory has shared and own-private listeners, never a broad partner-private read. Tag labels are NFC/whitespace normalized and case-insensitive for creation suggestions. Private tasks default new tags to Personal, with an explicit Household creation option. Shared drafts strip personal references with a visible explanation. Scope/creator of a tag is immutable. Household members may rename shared tags; no admin write bypass. Personal names never enter partner suggestions.

Canonical IDs follow mergedInto with cycle/missing guards; all labels, counts and filters resolve aliases. Merge archives source, requires a nonarchived/unmerged destination of identical scope, cannot unmerge, never rewrites task history. Rename affects active/completed tasks via ID lookup. Archived tags stay in history and tag search, not new suggestions. Manage Tags lists only readable-task counts; no deletions or automatic sweeping of unused labels. Multi-tag search is AND; typed search includes tag names, completed remains opt-in, no extra reads per keystroke. Bulk editing/formal projects are deferred.

Desktop board is default from 1100px, device-local opt-out. Columns Today (wider), Week, Waiting for a response, Later, optional Someday. Waiting is a paired projection, replacing the former Waiting-only checkbox. Extended Today merges Today/Week into one dated column while keeping Waiting/Later/Someday alongside it. Existing single-list views remain for phones, opt-out and Waiting/Completed views. Deduplicate daily Later projections into Today and use the task's original timing bucket for swipe/quick actions in merged future groups. Sortable passes lane + sourceLane for columns and actual dates for merged day groups; same-lane reorder must not reschedule a projected pick. Cross-column Week uses five future weekdays excluding today; Later clears due date (waiting uses a later follow-up when moving its ordinary scheduled appearance); Someday clears scheduling after confirmation. Today order is personal/account-synced, including the daily suggestion. Canonical future-day/other shared-list task ranks still remain shared.

## Local Asana Review

Admin-only Settings route; actual adapter checks verified administrator + not in preview for both load/save. No review/task data sent to Firestore. Device record key is `[uid,household,environment,'asana-review']`, property `asanaReview`, no task operations. Account/space epoch guards reject stale-context access; sign-out's existing clearUser purges it. Never embed a user's CSV, notes or backup JSON in source/fixtures/Git. The UI asks the user to select the local file and warns to download a backup before sign-out/storage clearing. No new rules are needed for this feature.

Pinned official PapaParse handles quoted/multiline/BOM CSV as strings (IDs must never become numbers). Reject malformed/duplicate headers, repeated/missing IDs, >10MB, >20k source rows or >3k open rows. Exclude completed rows with a count; preserve all open source detail. Main tasks have no Parent task. Uniquely named active parents receive child context; ambiguous/missing parent names remain visible separately, never guessed. Inputs/notes/comments are escaped as text, never interpreted as instructions, HTML or formulas.

Normalized-title and conservative token-overlap candidates are suggestions, not auto-merges. Money/paperwork, ideas, older-created and past-source-date filters do not assert urgency, relevance or completion. No automatic date mapping or assignment. Review decisions are keep + proposed destination, skip, defer, or merge into another kept main task. 20 items/page, explicit selections/bulk actions, confirmed Combine, 50 decision Undo snapshots, optional per-row comments. Originals stay intact. Re-deciding a merge primary releases its sources for re-review. Durable local saves serialize actions; failures retain the previous saved review and show errors. Restored JSON is validated and its untrusted Undo history discarded.

Save review file downloads full private JSON including source/decisions/comments but no Undo history. Restore and replacing/removing a review confirm first. Downloading/marking Keep is NOT importing. Review UI is a visible form so software updates protect ongoing review interactions. Test only synthetic fixture/emulator writes.

### Explicit Prepared Import

Separate Admin -> Asana -> Import prepared tasks accepts `{kind:'lists-asana-import',version:1,tasks:[{sourceId,title,description,destination,waiting}]}`, with 1–400 unique numeric-string source IDs. Raw CSV/review files are not accepted here. Only selecting the file previews counts and escaped full details; explicit Import is required to write. `?import=asana` only opens that dialog for the actual verified administrator after the household is ready. It never uploads anything automatically.

The actual adapter enforces administrator + nonpreview + online/server-ready + no pending changes, captures UID/household/environment/epoch, and creates only private tasks for the authenticated account. It reads every stable `asana-SOURCE_ID` before writes, skips existing own records without overwriting edits/completion, rejects other-owner collisions, and commits missing records atomically. Full descriptions and field types/lengths are validated; file-supplied identities, dates and arbitrary keys are not trusted. Today is Pacific today; Week cycles the next five weekdays excluding today; Later/Waiting/Someday remain undated. Source dates are discarded. The caller preparing a file must explicitly exclude completed tasks/subtasks according to user instructions.

Server readback verifies all newly created fields. The importer reports created/skipped totals; retries never modify existing records. Source files are not persisted by this screen or placed in public assets/Git. Importing blocks automatic updates even if its modal closes, and active saves block sign-out. The matching optional-Waiting rules still require separate publication. Synthetic browser tests cover menu/deep link/file confirmation/XSS/phone sizing; the actual-SDK demo-emulator suite tests a 261-task batch, retained descriptions, repeat IDs after edits, nonadmin and preview denial. Do not claim a real import occurred until the real server acknowledges it.

## Completion, Motion, and Undo

Completion is optimistic UI, not fake backend success:

Auto completion layout puts a muted check in a 56px-wide right-hand target below 768px, and preserves the left circle on larger screens. `prefs.completionSide` is device-local auto/left/right, configurable in list settings. Phone Left is also wide; desktop Right is wide. DOM button order matches the chosen side; text remains edit-only. Style 7 dividers, style 8 rails and tag indentation follow the actual control position.

The press controller retains native click/keyboard activation. Pointer-down fills the target immediately; leaving it permanently cancels that press, including re-entry. Pointercancel, scroll, blur, Escape, context menus, extra touches and workspace changes cancel too. Suppress any resulting captured-pointer click until a new press; do not suppress keyboard/assistive clicks. Pause keyed rerenders/software updates while held, release on click or a 250ms fallback if no click arrives. This is not a completion delay. The normal click handler compares the displayed checked state to the latest task before toggling, so remote completion while held cannot accidentally reopen it. Swipes/Sortable already exclude task-check controls.

1. While pressed, an enabled incomplete task button previews a checkmark.
2. Release adds a per-ID `pendingCompletions` overlay and busy guard, removes/reopens the row immediately, and starts completion confetti/travel before awaiting `store.write`.
3. Keep the source task array authoritative; overlay only completed state for rendering. Independent IDs can save concurrently.
4. On acknowledgement merge completed/rev only when not superseded, never insert an absent task, then offer revision-checked Undo.
5. On rejection remove the overlay, render latest saved state and show an error. Remote deletion must not resurrect a task.
6. Workspace reset clears overlays/notices; epoch checks suppress stale results. Keep busy until settled so auto-update cannot interrupt a save. Pending rows cannot be re-edited or quick-acted.

Confetti does not prove server persistence; offline local acknowledgement is distinct from server sync. Add travel also starts after validation but before server acknowledgement; failed creation retains its draft. Ordinary single online saves do not flash the sync bar; reconnecting, queued changes and errors remain visible.

Completion exit uses an inert, fixed-position departing node (~220ms), not a duplicate interactive row. FLIP closes gaps; retarget existing `lists-reorder` animations from current visual positions for rapid clicks. Skip layout animation around active editors. Respect Off/reduced-motion and cancel effects when hidden.

Eight device-local effects: confetti, travel, arrival, reorder, navigation, dialogs, taps, ambient. Off/Light/Medium/All out presets; individual choices select Custom. Medium is default. Migrate old off/gentle/playful preferences; do not override explicit Off. Particle limits are 28 Medium/64 All out; entrance stagger is capped at 16 rows. Animations never drive backend synchronization.

Notices: at most four, newest at bottom; six seconds with Undo, 3.5 seconds otherwise. No X. Horizontal touch swipe dismisses only that notice; vertical scrolling and Undo buttons remain independent. Short swipes restore it. Hover/focus pause only its timer. Same-task actions invalidate that task's older Undo, not unrelated notices. Undo captures ID, expected revision, patch and workspace epoch; never overwrite newer edits or cross account/household boundaries.

## Navigation, Settings, and Ordering

Drawer: Search; Today only/Next N days/Waiting/Completed; Settings/Save-Share; compact View tasks in filters; Quick guide; account/sign-out at bottom. Left swipe, backdrop, X and Escape close it smoothly; vertical scrolling stays native. Filter row sits above Quick guide, uses checklist for Private and bracketed member/Unassigned circles under Shared. Tapping filters leaves the drawer open.

Audience choices are account-synced per category in `listUsers/UID/preferences/main.audiences`, mirrored into `prefs.lists[category].audiences[uid]` for rendering. Defaults are own private + own assigned shared. Other owners and unassigned shared are opt-in, except eligible daily projection. Pending email keys normalize to registered UIDs without undoing explicit choices. Independent privacy checks always apply.

Back to my Today tasks appears for Waiting/Completed, active extended Today, or nondefault audience; not solely Week/Later. It restores single-day Today plus own private/shared. Refresh restores category, To-do view and grocery tab from sessionStorage keyed by UID/household/environment, once per workspace hydration; repeated ready callbacks must not restore stale navigation. Only validated view enums are stored, never forms, text or preview state. Reset restoration guards on workspace changes, never overwrite saved location during reset/loading. A fresh tab without navigation history starts in Today. Existing safe foreground resume returns non-grocery views to Today while retaining saved days/audience; never discard an open dialog, draft, drag or save. Foreground reset requests can be deferred until safe.

Appearance first/open; current-list settings second/open; then animation, audience, offline, account, scheduling and admin groups. Style, palette, showSomeday and audience settings apply immediately and queue to the account settings document; cache by UID, never copy another account's settings. Animation, gestures, editor, days and desktopBoard remain device-local; help buttons expand descriptions and must not intercept normal section-toggle clicks.

- Styles: 1 Clear Day, 7 Daybook, 4 The Edit, 8 Metro, 9 Block Party. Palettes: Original, Garden, Cherry, Night.
- `quickWeek=null` means responsive auto: hide Quick Action below 768px, show above. Explicit boolean overrides. One-time migration preserves old false and resets implicit old true to auto.
- `extendedDays` is the menu/expander count (1-10, default 5); `daysShown` is the active view. The snap wheel supports tap, scroll, arrows, Home/End; ignore disconnected callbacks and commit visible choice on close.
- Changing the count updates an already-expanded view; collapsed stays one day. Bottom toggles between Show N days and Show today only, not incremental growth. No footer Settings/View/Waiting/Completed utilities.
- Expanded Today intentionally previews future tasks. Group Saturday/Sunday as Weekend; extend Saturday endpoints through Sunday. Sunday-start views never include yesterday. Use identical group endpoint logic for filtering and rendering.

SortableJS is vendored. Whole-row touch hold is 150ms, movement tolerance 6px; mouse dragging has no delay (`delayOnTouchOnly:true`). Keep the 4px fallback movement threshold so ordinary mouse clicks still open editing. Suppress clicks after a real drag or chosen touch hold, not every mouse choose/unchoose. No visible drag dots. Keep native vertical scrolling, taps and directional touch swipes separate. Freeze keyed rerenders during actual drag/save, not day container height. Source/target rows use Sortable animation; RAF-batched FLIP moves surrounding headings/other days as destinations grow. Never restore clipped nested day scrolling or the old drop-then-snap-back animation. `tests/today-drag.cjs` must move the mouse immediately after pointer-down; an artificial hold masks startup cancellation.

Move only sortOrder and effective due/follow-up fields as needed. Within-Weekend reorder preserves the exact existing date; entering Weekend uses its first visible day. Alt+M opens accessible Move options. Task sortOrder is shared across devices AND household members; per-user ordering is not implemented. Fractional insertion writes one task; exhausted ranks renumber destination rows atomically (max 400). Successful reorder/date drag is quiet, not an Undo notice; errors restore saved state.

## Backend, Identity, and Privacy

Firebase SDK is dynamically loaded from the official CDN (version lives in `shared/firebase.js`). Google popup sign-in uses browserLocalPersistence. Normal listeners query own private tasks separately from shared tasks and merge by ID; no broad task reads that fetch a partner's private data. Directory registration records identity only, never grants membership.

```text
listUsers/UID
  email, name, photoURL?, updatedAt

listSpaces/HOUSEHOLD
  schemaVersion: 2, title, memberEmails, createdBy, createdAt, updatedAt, rev
  legacy memberUids/names may remain

listSpaces/HOUSEHOLD/members/UID
  email, name, photoURL?, joinedAt

listSpaces/HOUSEHOLD/environments/staging/tasks/TASK
  title, description?, category, ownerUid, visibility,
  assigneeUid, assigneeEmail?, dueDate, waiting, followUp,
  completed, sortOrder?, someday?, tagIds?, rev, createdAt, updatedAt

listUsers/UID/preferences/main
  style?, palette?, showSomeday?, audiences?, updatedAt

listSpaces/HOUSEHOLD/environments/staging/tags/TAG_ID
  name, visibility, ownerUid, archived, mergedInto, updatedAt

listSpaces/HOUSEHOLD/environments/staging/daily/YYYY-MM-DD/picks/UID
  taskId, createdAt, dismissed?, sortOrder?
```

Creator `ownerUid` and `createdAt` are immutable. UI Task owner means assignee, not creator. Personal tasks are writable only by creator; approved household members can edit shared tasks. Only creator may make a shared task private. Rules enforce verified Google identity, invitation/membership, allowed fields/assignees and rev+1. Waiting permits a null followUp (undated Later); dueDate must still be null, and a nonwaiting task cannot carry followUp. Saving/editing an undated Waiting task must not invent a date. This needs the matching published Firestore rules.

Invited-but-unregistered assignment uses optional `assigneeEmail` with null UID, not an unassigned task. Shared invitation validation applies independently in rules. After registration, old email-assigned tasks remain visible; editing can convert to UID and explicitly clear email. Unrelated edits preserve historical assignments after invitation revocation, but new assignments to revoked users are denied. No bulk migration or polling.

Profile photos use validated HTTPS Google user-content URLs only, with initials fallback. Photo fields are never authorization. Older rules can fall back to name/email registration; description/order/assignment features still need matching current rules and must fail visibly without losing drafts.

Tal's verified Google identity is checked by `isAdministrator` and independently by rules. Admin can create/manage household invitations and explicitly READ all users' personal/shared tasks, profiles and daily receipts via read-only View as user, even outside Tal's memberships. Do not broaden this into recursive access or write impersonation. Real authenticated account and preview subject remain separate. Preview never registers members, creates daily picks, mutates data or persists preview tasks; a persistent banner allows Exit preview. Returning restores the real account. Directory lists registered visitors/profiles, not all Firebase Auth users.

Legacy UID-based households remain supported; explicit Manage may migrate authority to invitations without changing task paths. Discovery handles revocation/reinvitation; switching households clears workspace state and guards late async results.

The owner has published earlier rules, but latest deployed revision is not proven by git push or emulator success. Compare against repository `firestore.rules` for permission issues, including null-receipt fill. Give manual Firebase instructions ONE step at a time, waiting for done. Do not repeat completed project/domain/config/UID setup or claim production test coverage from mocks.

### Isolated Playground

Admin -> Testing is the only supported test workspace. Require reserved ID `playground`, kind marker and valid UUID `playgroundRun`; environment is `playground-UUID`, never production staging. Setup/seed/reset re-read and validate metadata transactionally. Admin invitations retain Tal. A legacy ordinary household with that ID must not be overwritten.

Explicit seed writes missing stable per-user [Test] examples for the real authenticated user only; never overwrites edited examples. Reset revision-checks metadata and rotates the run UUID, retaining old rounds, never deleting home tasks. Listeners switch namespaces; stale queued operations cannot upload to a different run. Profiles remain shared across rounds. Preview cannot mutate Playground. Never infer a real Playground was created/seeded from emulator success; production admin actions are deliberate user choices, not an automated test fallback.

## Offline and Sync Contract

Firebase cache stays memory-only; the app owns project-specific IndexedDB snapshots/outbox. Keys are JSON `[uid, household, environment]`, plus account/household pointers. Validate exact scope and cached membership before restore. Cache stores authoritative snapshots, metadata, receipts and FIFO operations. Preview data is never persisted. Known revocation blocks restoration and clears cached tasks while retaining pending operations for recovery; offline cannot learn revocation until reconnect.

Online writes retain expected-revision transactions. Offline/unsynced changes enqueue stable creates or changed-field patches, acknowledged only after the IndexedDB transaction commits. Schedule fields and assignment fields move as coherent groups. Replay waits for server readiness, transactionally merges latest state with rev+1, preserves unrelated fields and uses last-uploaded-field wins for conflicts. Missing edited/deleted tasks stay deleted; create collisions fail; multi-row ordering stays atomic.

Use navigator.locks where available to serialize cross-tab flushes and BroadcastChannel for same-scope cache changes. Only a nonempty transient-failure queue retries after 20 seconds. No periodic task polling. The visible-tab 60-second timer checks Pacific day rollover only.

Foreground/online resume SDK networking and queued uploads. Sign-out blocks until current-account pending operations finish, then purges that account's cache. Review/discard pending operations does not delete server tasks. Admin setup requires online access. Background/closed-app uploads, first-time offline login, unvisited households, and browser storage retention are not guaranteed.

Metadata uses the same IndexedDB database but separate keys `[uid,'preferences']` and `[uid,household,environment,'tags']`, each with values and its own FIFO operations. Never pass metadata operations to task projection/replay. Organizer's per-account navigator lock serializes uploads across tabs, captures scope/generation, and uses merged partial setDoc writes. Own account preference document and authorized tags have listeners. Metadata queues participate in pending inspection/discard, sign-out protection, software-update guards and sync display. Preview reads are not cached and never write. Transient pending failures alone retry after 20 seconds; there is no periodic metadata polling. Rule errors retain queued changes with publication instructions. Task schedule replay treats someday/dueDate/waiting/followUp coherently.

The worker caches only allowlisted public shell files and exact app/auth/Firestore SDK modules; query strings are normalized only for those URLs. Never cache auth/Firestore API responses or private task data. Legacy staging bookmarks redirect to root, preserving household. Share links/manifests preserve household and existing install identity; do not accidentally change manifest IDs and create duplicate installed apps.

## Automatic Software Updates

Downloads run silently in the service worker; UI stays usable, not frozen or inert. Only the final page reload restarts the interface to execute new JavaScript. Do not claim that background caching silently replaces already-running code, or introduce production hot swapping for a copy change.

One automatic path, no Reload prompt/button. Immediately when downloaded and there is no unfinished edit, active gesture or pending save, show passive **Updating to latest software version...**, activate, recheck pending work/edit version on controllerchange, then reload once. Status is noninteractive (`pointer-events:none`), not a modal. Each tab protects its own drafts even if another tab activates the worker.

A namespaced sessionStorage timestamp confirms **Software updated** for 2.5 seconds after reload; consumed once, 30-second TTL, no auth/task data. Storage failure only omits confirmation. First install must not loop/reload unnecessarily. Returning checks immediately; there is no idle grace period.

Actual edit events trigger a fresh check, and a local-only 250ms fallback notices when background saves clear. Checks run only while a downloaded update waits and the page is visible/online. Mouse movement/scrolling, Undo, empty focused fields, read-only dialogs, preview and a sync error with no pending work are not blockers. Visible unfinished forms, composer text/date/assignment drafts, active gestures/transitions and genuine pending saves remain protected; durable pending operations are checked asynchronously and revalidated. A refresh can end an otherwise available Undo opportunity. Network checks on startup/foreground/reconnect/interaction are throttled to 60 seconds. Activation timeout after eight seconds hides status and backs off 30 seconds. Exceptions keep the working app available. A late controllerchange still cannot discard a draft. Older installed JS can show its old update UI once until the new updater itself is installed.

For shell edits, bump CACHE in `sw.js`, HTML/app/module query versions where relevant, generator sources and matching offline test expectations; run the build. Read actual files for current version numbers rather than appending version histories to documentation.

## Verification and Development

```sh
npm run build
npm run serve
npm test
node --test tests/device-store.test.js tests/motion.test.js
```

Preview: `http://127.0.0.1:5195/lists/`; `PORT` overrides the port. Browser suites need Playwright and Chrome. Security/SDK suites need Java 21 and Firestore emulator JAR via `LISTS_TEST_JAVA` / `LISTS_TEST_FIRESTORE_JAR`. Use only local `demo-*` projects and synthetic identities/data.

| Change | Relevant browser suites |
| --- | --- |
| Someday/tags/preferences/board | `organizer.test.js`, `organizer.cjs`, `rules.cjs`; `admin.cjs` includes two independent same-user browsers and offline preference replay. |
| Asana review/import | `asana-review.test.js`, `asana-review.cjs`, `asana-import.test.js`, `asana-import.cjs`; `admin.cjs` verifies actual adapter storage, 261-task import/readback/idempotence and nonadmin/preview denial. No production CSV in fixtures. |
| General UI/styles | `production.cjs`, `phone-ux.cjs`, `task-header.cjs`, `guide.cjs` |
| Scheduling/daily/search | `week-punt.cjs`, `menu-later.cjs`, `creation-search.cjs`, `instant-completion.cjs` |
| Completion/animation/notices | `instant-completion.cjs`, `motion.cjs`, `feedback.cjs` |
| Completion side/press safety | `completion-target.cjs`: actual CDP touch, drag-away/re-entry/Escape, remote-state race, keyboard, side persistence, theme/layout checks. `touch.cjs` uses a fixed weekday for its empty-Tomorrow drag scenario. |
| Gestures/grouping | `touch.cjs`, `day-layout.cjs`, `drop.cjs` |
| Caching/updates | `updates.cjs`, `offline-shell.cjs` |
| Privacy/households/offline replay | `rules.cjs`, `admin.cjs` against local emulator |

Run files as `node tests/NAME.cjs`. Test helpers use real menu routes; do not restore removed controls to satisfy obsolete selectors. `tests/fixtures/store.js` is loaded only by intercepted test responses, not public application code or URL flags. Historical ten-iteration test logs are not evidence of ten staging pages.

Inspect phone/desktop screenshots, all palettes, narrow 320px overflow, motion-off behavior, modal dismissal and draft stability. Actual Google OAuth, physical Android/iPhone keyboard/install/storage behavior and the currently deployed production rules remain separate manual checks. Do not imply mock or emulator results prove those.

Listeners currently load all authorized tasks, including completed; larger histories may later need archiving/pagination. No cron, push reminders, translations, public sandbox, admin write-as-user, or separate authenticated fake-account system is implemented. Use the approved Playground with real invited Google accounts.

## Desktop Extended View and Inline Search

Desktop row metadata follows its actual displayed lane, never the globally selected composer tab. Only Later shows scheduled dates (Waiting projections retain follow-up labels); daily picks and future Later tasks projected into merged Today must not repeat dates. Keep the global view heading screen-reader-only on every desktop board tab, including Someday. Single-list/phone Someday, Waiting and Completed retain their headings. `tests/board-tab-stability.cjs` asserts unchanged row/heading geometry and metadata across all four timing tabs, five styles, two desktop widths and regular/merged boards, plus phone fallback.

`column-order.js` validates device-local `prefs.desktopColumnOrder[uid]`, appends missing lanes and removes unknown/duplicate values. Default Today/Week/Waiting/Later/Someday; merged Today+Week occupies the earlier of their saved positions. Hidden Someday is filtered from display, not the saved order. Settings uses accessible up/down icon controls, boundary disabling, focus preservation, an announcement and Reset. Renderer orders outer lane nodes separately from nested date groups, so merged Today need not be first. Grid tracks follow the same visible order. Never let column reordering change task scheduling/order or phone navigation. `tests/column-order.test.js` and `tests/column-order.cjs` cover normalization, all-column moves, custom merged placement, persistence, collapse, hidden Someday, Reset, account isolation and narrow settings.

Waiting/Later/Someday eye buttons collapse their columns to labeled 48px strips. Sideways labels are native buttons that expand by click, Enter or Space; expanded labels are plain text so quick-add and eye controls remain independent. `prefs.desktopColumns[uid]` is device-local and independent of account showSomeday/audiences. Explicit user toggles transition compatible grid minmax tracks; sync renders do not initiate transitions. Collapsed task containers are hidden, not deleted/reordered; remove hidden state for phone/single-list rendering. Search results and empty timing-tab navigation reopen their destination column. Keyed rows and daily suggestions retain original placement. Controls retain keyboard focus after render; respect motion-off/reduced motion and guard active gestures/inline drafts. Reset transition timers on workspace changes. `tests/desktop-columns.cjs` covers animated intermediate widths, independent collapse, persistence, search/tab reveal, mobile fallback, unchanged tasks and account isolation.

Section headings expose a quiet Lucide plus on hover/focus (faint on touch). `section-add.js` keeps keyed inline forms outside Sortable targets and retains drafts/focus across sync and collapse, independent of the main composer. Enter creates a private task with normal creationOrder; Today/Week/Later/Someday use existing taskDraft semantics, Waiting is undated/flagged, and dated/weekend groups use their start date. Failed writes retain ID and randomized draft date for retries. Escape collapses without discarding. If a heading disappears (view/layout/midnight), a labeled recovery form above the list retains its original destination and stays actionable; never hide an unfinished draft while it blocks updates. Workspace reset clears these private session drafts; unfinished quick-add text blocks update reloads and return-to-Today. No quick add in completed or read-only preview views.

Waiting rows reuse logical `data-task` IDs but have distinct `data-instance='waiting:'+id` and `data-waiting-copy` identities; normal rows use the task ID as their instance. FLIP snapshots key visual instances, never logical task IDs alone. Mutations/busy/optimistic completion stay logical-ID based. Both appearances update/complete together; hover/focus links them. Waiting is earliest-follow-up first, undated last. Copies open the shared modal and never duplicate an inline form. Sortable filters the other appearance of the dragged task from target ordering before calling moveTask. Entering Waiting clears due/follow-up and sets waiting; exiting its projection clears waiting and uses the target date/list. Same-Waiting reorder preserves dates, and dragging an ordinary scheduled appearance preserves the status. `waiting-board.js` holds the status-drop patch/order helpers. No separate No longer waiting button: drag out or edit the flag. Copy swipes are disabled. Shared `waitingIcon()` in task-fields composes Lucide message-circle and clock-3 using currentColor; use it in task details/menu and waiting badges outside Waiting. Omit redundant badges from Waiting copies and standalone Waiting. Phone/standalone Waiting has one row per task. Run `tests/waiting-board.test.js` and `tests/waiting-board.cjs` for paired identity, duplicate-target drops, scheduling, shared edit/completion/Undo, clock icons, hover, collapsed/merged/responsive layouts and phone fallback.

Board stays active during expanded Today. A `.board-merged` wrapper contains keyed dated `.day-group` children, followed by Later and optional Someday lanes. `desktopDayGroups` extends the calendar range to at least `weekHorizon`, preserving weekend groups. Current Today IDs take priority over other lanes so extended projections never duplicate rows. Day controls live below the Today lane/merged column; phone/single-list controls remain below the list. Expanding/collapsing alone runs column reveal/translation and short future-day transitions. Routine sync and view changes retain quiet rendering. Day targets retain actual dates for Sortable; ordinary lane targets retain lane IDs. Never make a view expansion write task dates.

`desktop-search.js` mounts a desktop-only local search field beside the composer, with bounded scrollable results, active-first completed opt-in, existing typo matching, Arrow/Enter/Escape and outside-focus dismissal. Selecting a currently readable To-do temporarily reveals its ID through audience/hidden-Someday filters, navigates and scrolls without opening the editor. A five-second accent outline survives snapshot rendering then fades from all matching appearances. Back to my Today tasks clears the reveal and filters. Reset search/reveal/highlight on workspace changes; never cache results or expand backend permissions. `tests/desktop-expanded-search.cjs` covers the merged range, weekends, deduplication, collapse, responsive widths, hidden results, keyboard, completed opt-in and highlight expiry.

## Stable Rendering and Daily Suggestion Controls

`today-order.js` validates the account's scoped/date-stamped Today snapshot and merges visible ordering without disturbing hidden task slots. At rollover, preserve the entire prior Today queue in its saved order, then append incoming dated queues in their existing taskOrder. Persist that combined starting queue once task and preference hydration is safe; then Today is completely free to reorder, with no carryover/current-day boundary. Current-day snapshots define exact order, new tasks start first, and a newly drawn Later pick starts last. Same-Today reorders write only owner-private `todayOrder` metadata, not task dates/ranks/revisions or another user's order. Date/list moves still write their schedule; entering Today also saves the requested destination position. Future-day reorders retain canonical task ranks so tomorrow's own order merges correctly. Late preference cache/server hydration must not overwrite another device's current arrangement; offline saved settings can initialize locally. Automatic starting-queue commands carry a local dailyBaseline marker: projection and a Firestore transaction skip them if that scope/day or a newer day is already saved. Explicit user reorder commands still use normal last-uploaded-field wins. Queue replay refreshes empty in-memory operation projections to prevent stale pending status. Preview never writes/caches. `tests/today-order.test.js`, `tests/today-rollover.cjs`, `tests/today-order-sync.cjs` and `tests/today-drag.cjs` cover free interleaving, exact two-day concatenation, skipped days, reload, real pointer drag, hydration and failed-save rollback.

Rendering never temporarily reveals the board toolbar/day controls while measuring rows. Skip FLIP on hidden/initial data, workspace/layout/view changes and initial daily projection. List selection does not call staggered entrances. Motion snapshots distinguish painted from untransformed geometry; if a layout target is unchanged, keep the active move rather than canceling/restarting it. Unchanged appearance settings do not clear live motion. Completion/confetti and task flights remain supported; preserve reduced motion and immediate optimistic completion.

Daily suggestions start at the bottom of Today using their legacy effective rank until included in the current Today snapshot. Free Today reordering, including a pick above carryovers, uses account `todayOrder` and the durable offline metadata queue; never change the source Later task's rank/date. Read legacy receipt sortOrder for compatibility. Not today writes dismissed:true on the receipt; Undo writes false. Neither replaces the chosen task ID nor edits the source task. A renewed pick starts at the bottom the following day, not in the carried-over task queue. The scoped receipt listener/cache continues propagating dismissal and legacy ranks, clearing subscriptions on account/household changes and never caching preview reads. Dismissal receipt writes remain online-only, owner-validated and revision/epoch guarded; do not confuse them with offline-capable Today reordering.

Run tests/steady-lists.cjs for 15 style/phone/desktop-list/desktop-board cases: quiet hydration/switches, monotonic completion under repeated sync, one FLIP per target, bottom-first daily pick, personal reorder/reload, Not today/Undo/no replacement and unchanged Later data. Actual-SDK tests/admin.cjs covers two-browser receipt dismissal/reload/Undo/offline cache; tests/rules.cjs verifies owner-only receipt updates and immutable pick IDs.
