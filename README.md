# Lists

[Open Lists](https://talrme.github.io/lists/) | [GitHub](https://github.com/talrme/lists)

Phone-first private and shared lists for Tal and Sophie, with Google sign-in, Firestore syncing, and offline support. To-do and household Groceries have dedicated workflows; Movies and Other lists have basic tracking.

Refreshing the current tab restores its section, To-do view and Shopping list / Meal plan tab. This navigation memory stays in that browser tab, separated by account, household and environment; it does not reopen forms or store task/meal text. A fresh tab without navigation history starts in To-do Today.

## Groceries

**Temporary guest shopping:** Groceries menu -> Share groceries creates a live shopping link for two days or two weeks, optionally allowing additions (on by default). Guests get a separate phone-friendly view with quantities, notes, store aisles, check-off and guarded Undo. No Google account or sign-in prompt is needed. Owners can copy/share a link and revoke it early. Anyone who receives or is forwarded the link can use it until expiry/revocation; downloaded information cannot be recalled. Guests cannot manage catalog items, recipes, meals, stores, household settings or to-dos, or browse purchase history. Guest changes require a live connection, with no delayed offline outbox; owner offline behavior is unchanged. Guest actions do not change catalog defaults. The owner confirmed the one-time Anonymous sign-in and rules setup; no Firebase action is needed when sharing individual links. See FIREBASE_SETUP.md.

Groceries is one household shopping list, without private items or assignments. Add by typing or choosing a suggestion. Suggestions show just the item name and, when applicable, In cart, without category labels. Suggestions already on the active shopping list show an In cart tag; selecting one still offers Increase quantity or Cancel. Use Up/Down to highlight a suggestion and Enter to add it, without leaving the input. Escape dismisses suggestions. Without a highlighted suggestion, Enter keeps the existing exact-name/alias or new-item behavior. The starter catalog contains 399 curated options from the supplied grocery export and 13 labeled added staples. It does not prefill the shopping list or invent purchases. Previous generic grocery tasks are untouched, but not used by this new workflow.

**Meal plan** is the second tab beside Shopping list, also reachable from the grocery menu and settings. It shows today and the next nine calendar days. Tap a day's text area to enter one or several meals; changes save automatically after a brief typing pause or when you leave the field. Typing a recipe name offers saved-list suggestions for the current line. Choose one with a tap or arrows/Enter; other lines stay unchanged. Without a highlighted suggestion, Enter saves and moves to the next day; Shift+Enter inserts a line break. Enter on the final day saves without adding more days. Everyone in the household shares the same plan. Clear the text to clear that day. Dates stay fixed as the window rolls forward; older plans are retained, not moved or deleted. The plan uses the grocery offline queue and does not automatically add ingredients to your shopping list. If two people edit the same day, the last uploaded text wins.

Today and Tomorrow also show their weekday beside the date. A subtle **Show previous days** control above the meal rows reveals seven earlier days at a time, including saved meals that remain editable. **Back to today** collapses the history without deleting anything; the upcoming ten-day range stays the same. History expansion is temporary and resets on refresh or household/account change.

A whole meal line matching one unambiguous active recipe offers **Add ingredients to list...**. The usual preview preserves pantry defaults and lets you choose ingredients; existing shopping amounts stay unchanged unless you explicitly allow increases. Confirmed additions from either Meal plan or Saved Lists remember that recipe for the household through today and the previous five Pacific calendar dates. The shortcut stays hidden during that window, even after buying the ingredients, and also while all default ingredients are already active with sufficient matching-unit quantities. After the window expires, it becomes available for another shop if ingredients are missing. Canceling or a failed add does not mark it added. This memory syncs and works offline, not just in one browser. Recipe suggestions never replace other lines, match arbitrary substrings as meals, or guess between duplicate recipe names.

At quantity one with unit each, shopping rows have no quantity icon. Explicit units such as 1 lb, 1 bag or 1 dozen stay visible with their controls. Tap the item name to edit quantity, unit, category, notes and store location in the normal item popup. Other quantities show inline minus/quantity/plus; tapping the number opens that same editor. On returning to one each, inline controls remain for three seconds, then fade away; increasing again cancels the collapse. Shopping/catalog item editors have large minus/plus buttons around a directly editable decimal quantity: 1.5 steps down to 1 or up to 2; whole numbers change by one. Minus stops at one (or leaves a manually typed fraction below one unchanged), and plus stops at 9,999. Tap the number to type any supported decimal. Editor changes save only with Save. Blank or zero quantities in shopping, catalog and saved-list editors save as one; negative quantities remain invalid. Desktop item buttons have hover labels. Checking Purchased means the **whole listed quantity**. Undo restores it only if it has not changed or been re-added. Adding an already-listed item offers an explicit increase, not a silent duplicate.

**Saved lists** supports creating, editing, deleting (archiving), adding/removing items and editing quantities/units. A trash button beside each list confirms deletion for the household without changing the shopping list or catalog. Save the current shopping list as a template, or create one from scratch. Select all/none or individual items before adding. Already-listed items remain unchanged unless you allow quantity increases. Shopping-list edits never change saved-list defaults. Stars are personal: use Order to choose Starred first (default), A to Z, Recently added, or Custom order. Custom keeps the same compact rows as the other orders: drag the row immediately with a mouse or hold briefly on touch, like To-do lists. There are no drag handles or up/down buttons; keyboard users can focus a list name and use Alt+ArrowUp/ArrowDown. Changes save automatically for your account and this household/environment, including offline replay. New or unranked lists append alphabetically in Custom; deleted lists stay hidden and restored lists retain their star. Recently added uses recorded creation times, newest first; older undated lists follow alphabetically. Editing or restoring a list does not change its creation time, and missing old dates are not guessed.

**Build staples:** open **Add from Saved Lists -> Build staples** to start a **Weekly staples** or **Stock-up list**. These are ordinary editable saved lists, not a separate inventory system; names are customizable. Weekly starts with Frequently bought (at least three of the last ten loaded shopping days), Stock-up with Recent shops. Source also offers individual shop dates and the Item catalog; search includes catalog aliases and Show more browses additional matches. Each plus adds one item to the draft, retaining the latest purchased quantity/unit rather than summing history. Existing draft items are marked and never increased by these quick-adds. Review quantities and Add by default, then Save. Nothing changes shopping, catalog or history. **Add from purchases** is also available inside any saved-list editor, so the lists can grow over time. Deleted shops, undone purchases and archived catalog items are excluded. History suggestions use currently loaded purchases, not a full-history prediction; catalog/manual additions work without purchase history. Save uses normal household sync/offline storage; no Firebase change is needed.

**Import recipes:** open **Groceries -> hamburger menu -> Import recipes**, paste the recipe JSON prepared in chat, select **Preview recipes**, then **Import saved lists**. Send recipe photos in the chat first; the website does not upload images or run OCR. Review the preview's quantities, units, preparation notes and optional-by-default pantry staples. Importing creates or restores household saved lists, not shopping items. After saving, the dialog closes automatically and a brief notice confirms the number of recipes imported and saved on this device; household upload continues through normal sync. Failed saves keep the dialog and pasted data open. Use Add from Saved Lists later to choose ingredients for a shop.

The importer accepts 1-10 recipes, up to 150 ingredients each and 100,000 characters total. Reimporting a matching active list skips it without overwriting edits. A deleted list is marked Restore deleted saved list in the preview and restored under its original ID using the pasted ingredients when you import. Existing ingredient names/aliases reuse catalog IDs; ambiguous matches and duplicate ingredients block import for review, without silently summing or converting units. New ingredient names become available through the existing saved-list catalog projection. Existing catalog defaults, shopping quantities and purchase history stay untouched. Imports use the normal revision-checked offline queue and sync to household members. No Firebase setup is needed.

Prepared format (quantity and unit are explicit; category/notes/defaultToAdd are optional, with defaultToAdd true unless specified):
```json
{
  "format": "lists-recipes",
  "version": 1,
  "recipes": [{
    "name": "Example pasta",
    "ingredients": [
      {"name": "Pasta", "quantity": 1, "unit": "lb"},
      {"name": "Butter", "quantity": 0.5, "unit": "cup", "notes": "Melted", "defaultToAdd": false}
    ]
  }]
}
```
This imports ingredient lists, not a separate cooking-instructions document. Preserve ingredient preparation details in notes. Convert fractions to decimal numbers for quantity, retaining original wording in notes when useful; clarify illegible photo text before preparing an import instead of inventing amounts.

The saved-list add field opens catalog suggestions when focused and filters names/aliases as you type. Tap an option or use arrows/Enter; selected items retain catalog quantity, unit, category and notes. Typed new items are still supported. Picks change only this draft until Save. The saved-list editor uses compact ingredient rows with minus/plus quantity controls, direct decimal entry, an optional unit picker, a default-to-add checkbox and a remove icon. The Item, Quantity, Units and Add by default headings share the ingredient-row grid. Count-only quantities show a blank, bordered unit dropdown rather than each or a pencil; No unit restores a plain count. Explicit units stay visible inside the field. Add by default is centered above its checkboxes and has an adjacent info button explaining that checked ingredients start selected when adding the saved list to shopping. Changes remain drafts until Save; Cancel discards them. Saved-list ingredients have an **Add by default** checkbox in the editor (**Default to add** in the saved-list table). Leave pantry staples such as butter unchecked to start them unselected when adding the recipe to your shopping list. Other ingredients start selected even if already on the shopping list. The separate increase-quantities option controls whether existing amounts change. Existing items show an “Already in shopping list” note beside their name; the note updates if household shopping changes without resetting your selections. **Select all / Deselect all** and individual checkboxes override the selection for that shop only; they do not change the saved recipe. Defaults belong to each list, not the catalog, so butter can be optional in one recipe and default-on in another. Existing entries without a choice keep the old default-on behavior. Quantity/unit edits preserve the choice; it syncs with the household and works offline. No Firebase rule update or data migration is needed.

**Recent shops** has a confirmed trash button for each day. It removes that shop from visible history and purchase-based recommendations, not from the shopping list or catalog, and does not undo any purchases. A household-synced date/cutoff marker keeps older paged or offline purchases from making the deleted shop reappear. A newer purchase on the same day can form a new shop. Purchase snapshots remain intact internally for safe Undo; deletion does not rewrite them. Both deletion actions use the normal offline queue.

Unit menus put frequently used units first, using the purchase history already loaded on the device (excluding undone purchases). Without history they use active groceries or household catalog defaults, then a common-first order beginning each, lb, bag, pack and oz. The full unit list and existing custom selections remain available. Ordering is frozen while an editor is open; it never changes a saved selection or fetches extra history.

**Menu -> Item catalog** manages names, aliases, default quantities/units, categories, archive status and per-store locations. Shopping additions, edits, quantity buttons and purchases remember the latest item name, category, final quantity, unit and notes as catalog defaults for next time. Clearing notes clears that default too. These changes save together through the household offline queue. Aliases, store locations, archive status and source labels are preserved. Existing saved lists and purchase history keep their own snapshots; they are not rewritten. New typed shopping items join the household catalog automatically. Initial catalog options are public app assets; household edits, new items, saved lists and purchases are protected by household membership.

**Item catalog** opens directly as a full-screen table. **View** selects All items, Shopping list, or any saved list. **Table view** at the bottom of shopping or an existing saved-list editor opens that list directly; saved-list rows keep only star, name, Edit and Delete. The shopping shortcut starts sorted by Grocery category (A-Z), with item names breaking ties; unsaved template edits require confirmation before discarding. The toolbar keeps view/store filters aligned above search on phones. Click any column header to sort ascending/descending; aisle names sort naturally (Aisle 2 before Aisle 10), with unmapped entries last. All items has a pencil opening the normal catalog editor and a trash button that confirms removal from the catalog, shopping and every saved list for the household. Past purchases remain historical snapshots. Shopping and saved-list views show editable Quantity/Unit and a confirmed remove button that affects only that list. Quantity edits save on blur or Enter; blank/zero becomes one. Shopping edits remember defaults through the usual queue; saved-list quantities/units/removals change only that template, never the shopping list. Aisle and **Grocery category** edits remain catalog-wide defaults in every view.

The table's add field and **+** follow the selected View: All items adds only to the catalog, Shopping list adds to the active shopping list, and a saved list adds to that template. Existing items/aliases are reused, duplicate adds do not increase quantities, and new list items become catalog options too. New items are scrolled into view. A list deleted on another device cannot be recreated by a stale edit; revision conflicts stay visible for Retry/Discard. Scope changes are blocked while an add/edit is unfinished. Item names stay pinned during horizontal phone scrolling, and the layout adapts to the visible keyboard height. The list-view icon retains the full catalog editor for names, aliases, notes and default quantities. No automatic migration, new rules or additional database queries.

Purchase notices now offer **Set aisle** beside Undo. Choose a location to save it directly to that store's catalog mapping. This does not change the purchase or prevent Undo.

Below Add a Grocery, two quiet shortcuts open **View Options** and **Add from Saved Lists**. A Table view shortcut sits below shopping items. The modal, grocery menu and Grocery settings share **Group by: Category / Store Aisles**, a store picker and an optional checkbox for showing aisle labels under categories. That checkbox stays visible but grayed out when grouping by store aisles. The store picker is enabled when grouping by aisle or showing aisle subtitles under categories. The checkbox defaults on. Grouping, selected store and aisle-label visibility sync privately for your account in each household/environment; selecting aisle subtitles without a store defaults to **Trader Joe's · Emeryville**. Unknown aisles stay blank, not guessed into subtitles. Recent shops stays in the menu.

Shopping and catalog item editors show Item, Quantity/Unit, Store aisle, Category, then Notes, without repeating the item name as a heading. The small store name defaults to Trader Joe's Emeryville; its pencil reveals the store picker. Save and Close are at the top right and bottom. Close discards unsaved changes. Trader Joe's starts with generic department choices, such as Produce and Frozen, not verified aisle numbers or a verified walking route. When no location has been saved, a matching category is preselected and marked **suggested**. Save confirms it. Explicit Unmapped stays unmapped. **Stores & aisles** adds/renames/reorders locations for Trader Joe's, **Berkeley Bowl**, or another store; existing customized store layouts are not replaced. Location changes save into the catalog and sync with the household while preserving other stores' mappings. Unmapped or removed-location items remain visible. Any store uses category ordering.

Drag the dotted handle beside an aisle to change the store's walking order; up/down buttons remain available for keyboard use. Reordering stays in the editor until Save, and closing discards it. Both shopping-item and catalog-item editors offer **Add new…** in Store aisle and Category. Enter a name and tap the checkmark (or save the item directly); the small X cancels just that entry. **Other** remains a category. New aisles append to the selected store's route and save atomically with the item/catalog mapping, using the store revision captured when the editor opened. Closing discards new aisle/category drafts. Matching names reuse existing choices; saved household categories become available in other item editors and the catalog table, without a new category database. Existing quantities, notes, other stores and purchase history stay intact.

Renaming an aisle updates its displayed name for all assigned items because the aisle ID stays the same. Removing an assigned aisle first warns with its item names (including archived catalog items). Nothing is removed until you save the store; closing the editor discards the removal. Assigned items are never deleted and appear as Unmapped until reassigned. Save rechecks loaded assignments for new arrivals; canceling that warning restores the aisle to the draft, including an unsaved name change. Unused aisles can be removed without a warning.

**Menu -> Recently purchased** shows individual purchases with quantity, purchase time and store. Filter All dates, Today, Last 7 days or Last 30 days, and sort newest first (default), oldest first or Name A-Z. Tap an item to open the normal add-again selection preview; existing shopping quantities still change only if you explicitly allow increases. Items / Shops switches between the individual history and the existing daily shops view. Undone purchases and deleted shops stay hidden. Load older purchases fetches the next page only when requested; sorting applies to history loaded so far.

**Recent shops** groups purchases by Pacific calendar day across all stores, with no trip-end step or minimum count. Open a day to select items to buy again. Frequently bought means present on at least three of the last ten shopping days currently loaded. The newest 300 purchases load initially; older history is fetched on demand. The recent view shows three shopping days at a time.

Groceries has its own drawer actions, settings section and Quick guide. Appearance, animations, sign-in and Save / Share remain global. Open groceries once online to enable its account/household-scoped offline cache. Durable commands upload with Lists open; atomic purchases and command receipts prevent duplicate retries. Stale conflicts remain reviewable under Pending changes. **Website pushes do not publish the new database rules**; see FIREBASE_SETUP before first live use.

### Prepared Aisle Plans

**Groceries menu -> Stores & aisles -> Import aisle plan** accepts a prepared JSON plan. Select the store (Trader Joe's Emeryville by default), paste, **Preview changes**, then **Apply changes**. Nothing writes during preview. Names match exactly after punctuation/case normalization or through known aliases; missing or ambiguous items block Apply rather than guessing or creating groceries. The preview shows aisle order, item before/after locations and any removed aisles/affected items. Unmentioned aisles are kept by default. An explicit replacement plan can remove them, leaving unassigned affected items Unmapped, never deleted.

**Share current aisles & shopping items -> Copy current setup** copies store/aisle IDs and current shopping-item names/IDs/locations for a chat-assisted plan. A selectable text fallback is available if clipboard access fails. It does not export notes, quantities or purchase history. Paste the returned plan into Aisle plan. Plans can contain aisles only, item assignments only, or both. Example format:

```json
{
  "format": "lists-store-layout",
  "version": 1,
  "storeId": "trader-joes-emeryville",
  "aisleMode": "merge",
  "aisles": ["Produce", "Cold wall"],
  "items": [{"item": "Cucumbers", "aisle": "Produce"}]
}
```

Use existing `{ "id": "...", "name": "..." }` aisle entries from the export to rename while retaining assignments. Strings reuse a unique existing normalized name, or create an aisle; supplied aisles lead the route, followed by unmentioned aisles in merge mode. `aisleMode: "replace"` explicitly replaces the route. Item `catalogId` disambiguates names; `aisle: null` explicitly unmaps an item. At most 60 resulting aisles and 150 item assignments per plan, under 100,000 characters. Split larger item sets into separate plans. Unknown/deleted aisle references in an export require review rather than being silently cleared.

Apply saves one revision-checked store/catalog command through your signed-in household's usual offline queue; quantities, notes, shopping items, other-store mappings, saved lists and purchases remain unchanged. Repeating an already-applied plan is a no-op. Changed previews require renewed review, and unapplied pasted drafts are guarded on close. “Saved on this device” means queued locally, not confirmed by the server; normal sync/Pending changes shows upload conflicts. No extra Firebase configuration or rules are required.

## Add and Manage Tasks

Type a name, then tap **Today**, **Week**, or **Later** to add without changing the list you are viewing. Enter adds to the current list. With the field empty, the same three buttons switch lists.

Hover a desktop column or expanded date-section heading to reveal a subtle plus (also keyboard accessible, faintly visible on touch devices). Click it, type, and press Enter to add directly there. New tasks are private; Waiting sets the waiting flag with no date, Week uses its normal five-weekday choice, and dated/weekend groups use their first day. Escape collapses the field without clearing its draft. If a layout change or midnight removes its section, the draft stays reachable above the list with its original destination labeled. The main composer draft and current view stay unchanged.

The rounded **double-chevron** button opens details, preserving your text. Add/edit dialogs open without the keyboard; tap the task name to edit it. Both have top and bottom Save/Cancel actions. Closing the add dialog preserves its draft for the current session; explicit Cancel clears it.

Details include a plain-text description, Private/Shared assignment, a date, and a Waiting for a response flag with an optional follow-up date. An undated Waiting task stays in Later and remains visible in Waiting. Shared defaults assignment to you; choose another invited person or Unassigned when needed.

Completion responds immediately: press to preview a checkmark, then release to dismiss with confetti while the save finishes. Failed saves restore the latest saved state. Undo becomes available after the save. Notices stack up to four, expire independently, and can be swiped away on phones. Dismissing a notice is not Undo.

**Menu -> Completed tasks** now opens with most recently completed first. Use When and Sort by to filter All dates, Today, Last 7 days or Last 30 days, and sort newest, oldest or Name A-Z. Each row shows its recorded completion time. Existing task-owner filters still apply. Legacy tasks with unknown completion times appear only under All dates, last in date sorts. Sorting is a view option, not a change to active task order. View controls reset on workspace/account change.

**Completed today:** crossed-out tasks finished today from any To-do list appear beneath today's active tasks in Today-only view. When future days are expanded, they appear after the last day, at the bottom of the combined dated list. Your task-owner filters still apply. The small Hide/Show completed tasks control and **Settings -> To-do settings -> Show today's completed tasks** change the same default-on preference, synced to your account across devices. Names open details; reopen tasks from the full Completed view. Today-only has no heading; expanded views show **Today's completed tasks**. Neither view adds a count, dividers or checkboxes. Completion uses the original action time, including offline; editing a finished task does not change it. The section rolls over at Pacific midnight without deleting tasks. Older completed records without a known completion time are omitted rather than guessed from their last edit.

On phones, completion is a muted checkmark in a 56px-wide area at the far right, separate from editable task text. Press fills it with the theme accent; release completes. Sliding outside cancels, even if you slide back in. Scrolling/cancelled touches do not complete tasks. A completion arriving from another device during a press cannot accidentally turn that tap into Reopen. Shared-owner pictures stay before the completion area.

**Settings -> To-do settings -> Completion button** offers Auto / Left / Right. Auto chooses right below 768px and the existing left circle on larger screens. Left on phones retains the wider target for left-handed use. The position preference is saved on this device and applies across list categories; it does not change account-synced appearance.

## Scheduling

Calendar dates use America/Los_Angeles. Business days mean Monday-Friday; public holidays are not excluded.

| List or action | Behavior |
| --- | --- |
| Today | Due and overdue tasks, plus your daily From Later pick. |
| Week | Future dates through the fifth business day after today. |
| Later | Undated committed tasks and dates beyond the Week window. |
| Someday / Maybe (optional) | Uncommitted ideas; never scheduled or drawn as a daily suggestion. |
| Add with Week | Randomly selects one of five weekdays, including today when it is a weekday. If it selects today, the task appears only in Today. |
| Punt from Today | Randomly selects one of the next five business days, excluding today, so the task goes to Week. |
| Waiting for a response | Uses its follow-up date to place the task in Today, Week, or Later. It is a flag, not a separate date bucket. |

Today and Week do not overlap in the normal single-day view. Existing saved dates are never automatically rerolled. Later's optional approximate-date shortcuts choose a weekday around two weeks, one month, or two months away and show the chosen date before saving.

**Carry yesterday's order forward:** each new day starts with yesterday's unfinished Today tasks in the order you arranged them, followed by the tasks already arranged for tomorrow in their order. After that, Today is completely free to rearrange: any task, including a new task or daily Later suggestion, can go above a carryover. There are no locked groups. Your Today arrangement is saved to your account across devices and works offline; new tasks start at the top. Midnight does not rewrite task dates or ranks. Completing/punting/removing tasks simply removes them from the visible queue.

**One daily From Later pick:** eligible private tasks belonging to you, shared tasks assigned to you, and unassigned shared tasks form one pool. Undated and farther-out dated tasks qualify; completed, Waiting, and Someday tasks do not. The pick is saved per person, household, and Pacific date, so refreshes and devices agree. An initially empty pool can get its first pick when an eligible task is added.

The pick starts at the bottom of Today, with the same styling as other tasks and a quiet From Later label. Drag it to change its position for your own daily view; its original Later ordering is unchanged.

Completing, punting, deleting, or choosing **Not today** uses that day's pick; there is no replacement. Not today removes only today's suggestion, leaving the task unfinished in Later with its original date. Undo restores the same suggestion. Daily dismissal controls sync for the same account and require a connection; cached state remains available offline. Reordering the pick uses your normal Today arrangement and can be saved offline. Tomorrow gets a new draw, starting at the bottom, which may choose an unfinished item again. The daily pick is a projection into Today, not a permanent date change.

Task lists open and switch without replaying entrance bounces. Completion keeps confetti and one smooth upward movement; repeated sync/status renders do not restart that movement.

## Phone Navigation

- Swipe **right in Today** to punt to Week.
- Swipe **right in Later**, or **left in Week**, to move to Today.
- Quick Action icons offer the same actions. They default off on phones and on for larger screens; override this in Settings.
- On touchscreens, hold a row briefly to drag it. Mouse dragging starts as soon as you move, with no hold requirement; a normal click still opens details. Moving between days changes its due/follow-up date. Today order is personal and syncs across your devices; other shared-task list/date ordering still syncs across household members.
- **Show N days** expands Today; **Show today only** collapses it. The day-count wheel in Settings ranges from 1-10, default 5. Weekends share a group. Extended Today intentionally previews future tasks too.
- Reopening returns to Today while keeping your day-count preference, unless a draft, dialog, or active action needs protection.

The menu contains Search tasks, Today only, Next N days, Waiting, Completed, Settings, Save / Share, task-owner filters, and Quick guide. Swipe it left or tap outside to close. Filters default to your private and assigned shared tasks; the daily From Later pick can also appear. **Back to my Today tasks** restores the default audience and single-day view.

Search covers task names and descriptions, with small-typo tolerance and no extra database queries. It excludes completed tasks by default. **Include completed tasks** adds a checked, clearly separated Completed section below active results.

## Someday, Tags, and Desktop Board

Enable **Settings -> To-do settings -> Show Someday / Maybe** to add a fourth list just for your account. Hiding it never deletes or moves its items; search still finds them. Switching an active dated/waiting task to Someday asks before clearing scheduling. Moving an idea back into Today/Week/Later activates it. Existing tasks are not automatically migrated.

Task details support up to 20 tags with autocomplete and in-place creation. New tags on private tasks default to Personal; you may explicitly create a Household tag instead. Shared tasks use household tags only; sharing a private draft removes its personal tags with an explanation before Save. Task privacy is otherwise unchanged.

Tap a tag to find its tasks, or use **Search -> Filter by tags**. Multiple tags match all selected tags. Typed search also matches tag names. Completed items remain opt-in. **Settings -> To-do settings -> Manage tags** supports rename, archive/restore and merge within the same privacy scope. Stable IDs keep completed history current; merging is irreversible. Counts include only tasks you can read. Archived tags remain on historical tasks, but leave suggestions.

At widths of 1100px and above, To-do uses a board with a larger Today column, then Week, Waiting, Later and optional Someday. **Show next N days**, at the bottom of Today, merges Today and Week into a wider dated column, leaving Waiting, Later and Someday alongside it. The range always reaches through the fifth future business day, even if your extended calendar-day setting is shorter. Longer settings can also preview dated Later tasks. Each task appears once across the scheduled lists, plus its Waiting appearance when applicable; expanding changes no dates. Weekends share a group, overdue tasks stay under Today, and **Show today only** separates the columns again. The normal Back link also restores your own tasks and clears temporary search reveals.

Desktop also has a **Waiting for a response** column. Waiting tasks appear there and in their scheduled Today/Week/Later list: two views of one saved task. Hover/focus highlights both, and edits/completion apply to both. A small speech bubble with a clock marks waiting tasks in the other lists; the Waiting column itself omits the redundant badge. Details and the menu use the same symbol. Waiting sorts by earliest follow-up date, then undated items. Dragging **into Waiting** marks waiting and clears due/follow-up dates, so the task also goes to Later. Dragging **out of Waiting** clears the flag: Today sets today, Week picks one of five future weekdays, Later stays undated, and a dated day group uses that date. Reordering within Waiting preserves dates; moving its ordinary scheduled appearance still preserves Waiting. There is no separate No longer waiting button; drag out or edit the flag. Phone Waiting navigation is unchanged.

Subtle eye buttons in Waiting, Later and Someday headers collapse a column into a narrow labeled strip; click the sideways title or eye to restore it. Both work with the keyboard. Other columns smoothly gain the space. This layout choice is remembered per account on this device, does not change tasks or the account-synced Someday switch, and does not hide lists on phones. Selecting a search result or browsing an empty timing tab reopens its column automatically.

**Settings -> To-do settings -> Desktop column order** rearranges all five columns with up/down arrows. The default is Today, Week, Waiting, Later, Someday; Reset restores it. When Today and Week merge, the combined column occupies whichever of their positions comes first. Hiding Someday keeps its saved position for later. Column order is synced per account across devices, without changing tasks or phone navigation.

Switching timing tabs on desktop does not change board row details or add a second page heading. Dates stay with Later items and Waiting follow-ups; Today/Week and merged day groups do not gain date subtitles when Later is selected.

The top-right desktop search box searches names, descriptions and tags locally as you type, with small-typo tolerance, scrollable results and opt-in completed tasks. Select a result to reveal its list, scroll to it and highlight it for five seconds, without opening the editor. Hidden-owner and hidden-Someday results are revealed temporarily, without changing saved filters or enabling Someday. Arrow keys and Enter select results; Escape dismisses them.

A daily From Later task appears once, under Today. Drag across columns or day groups to change scheduling; drag within one to reorder. Waiting remains a status with its own desktop column, not a fourth scheduling bucket. Disable **Desktop board** for the single-list desktop layout. Phones retain single-list navigation and expandable days.

## Settings and Installation

Preference scope after the audit:

| Scope | Choices |
| --- | --- |
| Account, all devices | Style/palette, Someday, task-owner filters, Today task order, editor modes, extended-view day count, completed-today visibility, desktop column order |
| Account plus household/environment | Grocery stars, saved-list custom order/sort, shopping store/grouping/aisle labels |
| Device | Animations/reduced motion, desktop-board enablement/collapsed columns, completion-button position, swipe/Quick Action controls |
| Current tab/view | Open section/tab, expanded days/history, table search/sort, current drafts and one-off ingredient selections |
| Shared household data | Shopping items, catalog/store layouts, saved-list contents, meal plans and purchase history |

Account documents are authoritative; old browser-global choices are not blindly copied into another person's account or allowed to overwrite an existing account setting. Newly account-scoped choices without saved account values use defaults until changed. Existing task/list data and old local settings are not deleted. Preferences use the durable account outbox and follow normal Pending changes/retry/sign-out protection. Asana review files deliberately remain local private working copies, not synced documents.

Appearance is first; the current list's settings are second and expanded. Choose among Clear Day, Daybook, The Edit, Metro, and Block Party, plus Original, Garden, Cherry, and Night palettes. Color scheme, style, the Someday switch, task-owner filters, extended-view day count, completed-today visibility, editor mode and desktop column order sync to your account across devices, with a local cache for fast reopening. Grocery stars, custom order, saved-list sort, store, grouping and aisle-label preference sync privately per account and household/environment. Animations, desktop-board enablement, collapsed desktop columns, completion-button side, swipe controls and Quick Action visibility remain device-local. Device-local animation settings offer presets and individual effects, respecting reduced motion. Small help buttons explain settings.

**Menu -> Save / Share** includes a QR code, copyable household link, and installation instructions. On iPhone, use Safari -> Share -> Add to Home Screen. On Android, use Chrome -> Add to Home screen or Install app. Household links and installed start URLs preserve the selected household.

## Software Updates

New software downloads silently in the background; the app remains usable. There is no Reload question or button. As soon as the update is downloaded and there is no unfinished edit or save, **Updating to latest software version...** briefly appears and the page refreshes once. **Software updated** confirms success for 2.5 seconds.

The final refresh restarts the interface to run the new code; downloading new files alone cannot replace code that is already running. Update status does not lock the controls. Unfinished edits and saves make the updater wait quietly, then it applies as soon as they clear. There is no idle countdown, and Undo notices, empty focused fields, or read-only dialogs do not add a wait. A refresh ends any remaining Undo opportunity. Each tab checks its own safety. A stalled activation backs off rather than leaving a permanent banner. Older installed copies can show their previous update UI once while receiving this behavior.

Update checks are throttled to once per minute on startup, returning, reconnecting, or interaction. Deferred safety checks are local, not Firebase polling. Updates do not clear lists, local settings, or sign-in.

## Privacy, Sync, and Offline Use

Google sign-in and household invitations control access. Private tasks are not visible to other members, except for the disclosed Tal administrator's read-only preview. Sharing makes tasks visible to household members.

Firestore listeners sync tasks, account settings and tags across devices without polling. Settings and tags have a separate durable metadata queue; offline changes upload on reconnection, with last uploaded edits winning for the same field. Pending metadata also blocks sign-out and automatic update reloads. Rename/merge conflicts are constrained by rules; rejected edits remain available under Pending changes. After one online visit, account-scoped IndexedDB stores the last accessible workspace and durable queued edits. The service worker caches public app files, not private task/API responses.

Offline changes upload when Lists is open and connected. Different-field edits merge; the last uploaded edit wins for the same field. Remote deletion does not resurrect tasks. Online stale revisions are rejected. Settings -> Offline & sync lets you review pending operations and retry or discard them. Sign-out requires pending edits to finish, then clears that account's saved workspaces.

First login, an unvisited household, and a new daily pick require a connection. Closing the app does not guarantee background uploads; browser storage eviction or clearing can remove unsent work.

## Asana Task Review

Tal can open **Settings -> Admin -> Asana task review -> Review Asana export**, then choose an Asana CSV. This is a review-only stage: it never creates, changes or deletes Lists/Asana tasks. Completed source rows are excluded; open main tasks retain original notes, dates, IDs, assignments, tags and available subtask context. Duplicate detection is a suggestion based on normalized titles/token overlap, not permission to merge automatically. Old tasks and financial/paperwork keywords are review filters, not urgency judgments.

Review 20 main tasks per page. Keep chooses Today/Week/Later/Someday as a proposed destination; Skip excludes an item from the proposed import; the clock defers a decision. Select tasks for bulk Keep/Skip or confirmed Combine. Undo restores the previous decision set. Comments let you explain what should change. A merged source's original details remain preserved in the review file. Parent names without unique matches remain separate instead of being attached by guesswork.

Progress is private **to this browser/device, signed-in administrator, household and environment**, not synced through Firestore. **Save review file** downloads a JSON backup you can restore on another device or attach in the Codex chat for feedback/final import planning. It contains personal task data; treat it like the original CSV. Save a backup before signing out or clearing browser storage; sign-out clears the local review. Replacing/removing a review asks first. The real CSV, review files and notes must never be committed to GitHub. No additional Firebase setup is needed for this local review feature. Actual task importing remains a separate, explicitly approved step.

## Firebase and Development

### Approved Task Imports

**Settings -> Admin -> Asana task review -> Import prepared tasks** accepts a private prepared Lists JSON file. The direct link `?import=asana` opens the same dialog after the actual administrator signs in. Choosing a file only previews it; **Import N tasks** is the explicit write action. The original CSV review remains review-only.

Imports create private To-do tasks owned by the real signed-in user in the displayed household. Complete descriptions are preserved. Today gets today's Pacific date; Week spreads across the next five weekdays excluding today; Later, undated Waiting and Someday get no date. The current importer accepts 1–400 prepared tasks, not raw CSVs or saved-review JSON. Completed rows/subtasks must be excluded during preparation.

Stable `asana-SOURCE_ID` document IDs prevent duplicate retries. Existing IDs are left unchanged, including edited or completed imported tasks. The online import checks account/household/preview state, waits for pending changes to finish, creates missing records in one transaction, and verifies their saved fields against the prepared file. It never writes through an admin impersonation bypass. Latest Firestore rules are needed for undated Waiting and optional Someday fields. Personal prepared files and original CSVs stay outside Git/public assets.

Firebase project: `lists-95c4f`. Public web configuration is in `config.js`. **Keep `config.environment = 'staging'`: this legacy database namespace holds real production tasks, not a staging website.** Do not rename, migrate, seed, or clear it during UI work.

See [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for setup. Website pushes do not publish database rules; use the current [firestore.rules](firestore.rules) when publishing rules separately. Do not assume a repository rule change is deployed without confirmation.

Tal's collapsed Admin section supports household invitations, read-only View as user, and an explicitly isolated Playground for testing. There are no public sandbox controls or fake login modes.

```sh
npm run build
npm run serve
npm test
node tests/organizer.cjs
node tests/rules.cjs
node tests/production.cjs
node tests/instant-completion.cjs
node tests/updates.cjs
node tests/offline-shell.cjs
```

Local preview: [http://127.0.0.1:5195/lists/](http://127.0.0.1:5195/lists/). Use `PORT=5196` for another port. Browser tests require Playwright and Chrome; emulator tests also need Java 21 and the Firestore emulator JAR.

The build produces the root page and manifest; staging folders are removed. Tests use synthetic fixtures or local `demo-*` emulators, never real household mutations. Real phone keyboards, Google OAuth, and OS installation still need device checks.

[AI handoff](AI_README.md) | [Verification history](VERIFICATION.md)
