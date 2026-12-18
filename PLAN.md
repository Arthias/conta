---
tags: [conta, android, planning, v1]
status: planned
last_updated: 2026-12-18
---

# Conta — v1 plan

> **Status: `planned`.** The original design document. What is actually built is in [README.md](README.md); §2's "Decided 2026-10-02" list records where the build departed from this plan.

A small Android app to log a number of hours per day against one activity, and
report a monthly total. Built for one user, who reports a single monthly figure of hours to her boss,
but deliberately generic: no string, screen or field in the app knows anything
about her job.

---

## The name

**Conta.** It means "count" in both Italian and Spanish, and in Italian it also
carries the sense of *it counts* / *it matters*. She speaks both languages, so
the name is legible to her in either, and it still reads cleanly to an English
speaker. It replaces the placeholder `DayTally`, which meant nothing to her.

Two practical caveats, neither of which blocks anything now:

- **If it is ever published, check availability before getting attached.** The
  Play Store display name and the Android package id both need checking at that
  point — a short, common word is exactly the kind of name that is already
  taken. v1 is a sideload to one phone (§3.1), so nothing depends on this yet.
- **"Conta" is a common word, so a bare search will be noisy** and will not tell
  you much. The display name does not have to be globally unique; the **package
  id does**, and that is the thing to actually verify.

**Package id chosen: `com.manfredi.conta`** (same string for the Expo
`android.package`, and for `ios.bundleIdentifier` if iOS ever happens). Reasoning:
`com.conta.app` would follow the developer's usual `com.<name>.app` pattern, but on a word this
common it is a poor bet and implies a domain nobody owns here. Namespacing under
the developer's surname is unlikely to collide and needs no domain purchase. This is a
suggestion, not a locked-in decision — it is a one-line change until the
first Play Console upload, after which the package id is permanent.

---

## 1. What this app is actually for

She already has a working solution: a Google Keep note where she writes the day
of the month and the hours. It syncs free to her Google account, it is on every
device she owns, and it has never lost anything. **Any plan that pretends the app
wins on logging speed is lying.** Opening an app, waiting for it to start, and
tapping a number into a field will never beat opening a note that is already
open.

The app wins in exactly one place: **Keep makes her add up a month of numbers by
hand, and the app never will.** That is the entire value proposition. Everything
else is scaffolding around it.

This has direct consequences for where effort goes:

| Must be excellent | Only needs to be adequate |
|---|---|
| The monthly total — correct, prominent, copyable in one tap | The logging screen |
| Daily average, active days | Visual polish |
| The archive of past months — trustworthy and readable | Animation, transitions |
| Not losing data (see §4) | Anything configurable |

If the totals screen is beautiful and the input screen is a plain number field
and a button, the app has succeeded. If the input screen is a delight and the
archive is fiddly, it has failed and she will go back to Keep.

**Corollary for the rollout:** she should keep the Keep note running in parallel
for the first full month. It costs her nothing, and it is the only way to find
out whether the app's total matches reality before the total is the thing she
reports to her boss.

---

## 2. Already decided — not reopened here

- **No hard lock on past months.** A confirmation dialog when editing a day
  outside the current month. The requirement was only to prevent accidents.
- **No notifications.** The lock is gone, so there is no deadline to warn about.
- **No widget.**
- **No PDF or CSV export.** The boss needs one number said out loud.
- **One entry per day**, editable during the day. The main input adds hours to
  today's entry.
- **Deferred past v1:** goal tracking, dark mode beyond following the system
  theme, multiple concurrent activities.

### Decided 2026-10-02, after Step 1 — these override §5 and §6 where they disagree

- **No input bounds.** Any amount is accepted; logging 40 on a Friday instead
  of 8 a day is the user's call. Replaces the "warn above 16" item in §6.
- **The main screen is the month list** (user feedback 2026-10-02: a big
  number mid-screen read as *today's* hours). Top: month name and month total,
  fixed. Middle: this month's earlier days, scrolling, yesterday nearest the
  bottom; empty days included so a missed day can be filled in. Bottom, fixed:
  "Today: Friday 2" and a card with today's total, the input and Add.
  Pulling down at the top of the day list opens a separate **past months**
  screen (overriding §5's cut of the gesture; a visible hint names it): every
  month back to January of last year, further if older entries exist, grouped
  by year with totals; tap a month for its days, tap a day to edit. The
  past-month edit confirmation (§3.5) is asked once per visit to a month.
- **Multilingual: English, Italian, Spanish**, structured so more can be added.
  The app follows the device language, and Android 13+'s per-app language
  setting can override it. The default activity name/unit is stored blank and
  translated at display time, so data contains no language.

---

## 3. Decisions to make

### 3.1 Implementation approach

| Option | Pros | Cons |
|---|---|---|
| **Expo + React Native (managed)** | The developer already has RN/Expo/TS experience from another app — by far the largest factor for a one-person project. `expo-router`, AsyncStorage, share sheet all first-party. EAS Build produces a signed APK from the cloud with no local Android toolchain. `expo-updates` lets a JS bug be fixed over the air without touching her phone again. | ~25–30 MB APK for an app that stores 10 KB/year. EAS build queue latency on the free tier. One more SDK upgrade treadmill (Expo bumps major versions ~2×/year); skipping upgrades for 18 months then jumping is painful. |
| **Bare React Native** | Full native control. | All of Expo's costs plus a local Gradle/Android SDK setup to maintain, and no OTA updates without wiring them yourself. No upside here — nothing in this app needs a custom native module. |
| **Native Kotlin + Compose** | Smallest, fastest, longest-lived. Android auto-backup and the system theme are free and idiomatic. No JS runtime, no Expo upgrade cycle. Arguably the *lowest* long-run maintenance for a tiny app. | The developer is not primarily an Android developer. Compose + Room + Gradle is a real learning investment, and the lesson from an earlier project's rescope is that the Kotlin path cost more than expected. Paying that again for an app this small is hard to justify. |
| **Installable PWA** | Lowest install friction of all — send a URL, "Add to Home Screen", done. No store, no APK, no signing. Fast to build and deploy. | **Storage is the killer.** IndexedDB/localStorage in a home-screen PWA can be evicted by the system under storage pressure, and is wiped if she ever clears browsing data. Given that §3.3 identifies data durability as this app's single weakest point versus Keep, choosing the option with the least durable storage and no access to Android auto-backup is the wrong trade. Also no share-sheet reliability guarantees. |

**Recommendation: Expo + React Native, managed workflow.** The deciding factor
is not technical merit — Kotlin is arguably the better long-term fit for an app
this small — it is that the developer can build this in evenings with skills they already
has, and `expo-updates` means a bug found in month three does not require
physical access to her phone.

**Getting it onto her device.** This is a real step, not a footnote:

1. **Sideload a signed APK** — `eas build -p android --profile preview` produces
   a downloadable APK. Send it to her, she enables "install unknown apps" once
   for whatever app she received it through, installs it. **Cost: zero. Use this
   for v1.** Downside: every update is another manual sideload, and the
   "unknown apps" prompt is mildly alarming to a non-technical user.
2. **Play Console internal testing track** — requires the $25 one-off developer
   account, an AAB instead of an APK, and her Google account added as a tester.
   Updates then arrive through the Play Store like any other app. No review
   queue, no store listing, no policy review of content. **Worth doing once the
   app is stable** — around step 5 of §5 — purely so she never sideloads again.
3. **Full Play Store listing** — needs a privacy policy, store assets, content
   rating, data-safety declaration, and review. **Unnecessary.** This app has
   one user and should never be published.

Combined with `expo-updates`, option 1 covers more than it looks: JS-only fixes
ship over the air, so a sideload is only needed for native/SDK changes.

### 3.2 Storage

The data is tiny: one decimal number per day, roughly 365 numbers and under
10 KB per year. That rules a great deal out by itself.

| Option | Pros | Cons |
|---|---|---|
| **AsyncStorage, one JSON document** | Simplest thing that works. Zero schema, zero migrations, zero native dependency beyond what Expo ships. The whole dataset fits comfortably in memory, so every view — month total, average, archive — is a plain JS reduce over an object. Trivially serialisable, which makes export/import in §3.3 nearly free. | No queries, no transactions. A corrupt write loses the whole document rather than one row. Does not scale — but "does not scale" is irrelevant at 10 KB/year. |
| **SQLite (`expo-sqlite`)** | A real table, real transactions, indexed date queries, and a natural home for edit history if that is ever wanted. | A schema and a migration path to maintain for data that fits in a text field. Export becomes a serialisation step rather than a file copy. Genuinely the right answer for a multi-activity app with history — and that is explicitly deferred. |
| **Flat JSON file (`expo-file-system`)** | Same simplicity as AsyncStorage, plus the file is directly shareable for backup. | Write atomicity is now the developer's problem (write-temp-then-rename). AsyncStorage already handles per-key durability. No real gain. |

**Does monthly archiving push toward a table?** No. An "archive" here is a
read-only *view* over the same flat map of dates, filtered by month prefix.
Nothing is moved, closed or migrated when a month ends (see §3.5). The archive
is a `groupBy` and a `reduce`, not a storage concern.

**Does edit history?** It would — but edit history is not in the spec and should
not be added (see §6).

**Recommendation: AsyncStorage holding a single versioned JSON document.** Keep
a `schemaVersion` field from day one so a later move to SQLite has somewhere to
branch from. That migration, if it ever happens, is half a day of work on 10 KB
of data — a genuinely cheap option to defer.

One refinement worth taking: write the whole document on every change rather
than doing partial updates. It is a few kilobytes; a single-key write is the
closest thing to atomic that AsyncStorage offers, and it eliminates any class of
bug where two keys disagree.

### 3.3 Backup and recovery

**This is the one place the app is strictly worse than Keep, and it deserves to
be treated as a first-class decision rather than a v1 nice-to-have.** Keep's
sync is invisible, automatic and verified by the fact that the note appears on
her other devices. Local app storage has none of that. If she loses the phone in
April with three months of unreported hours in it, the app has actively harmed
her.

| Option | Build cost | What she loses on phone loss/replacement |
|---|---|---|
| **Nothing** | 0 | Everything. Unacceptable — it makes the app worse than the thing it replaces. |
| **Android auto-backup** | ~0 | Usually nothing, sometimes everything. Android backs up app data (including AsyncStorage files) to her Google account automatically; `android:allowBackup` is already true by default, so this is free. But it is **unverifiable** — it runs on the system's schedule, is capped at 25 MB, requires device backup to be enabled, only restores during new-device setup or app reinstall, and gives no UI to confirm it ever happened. A good safety net; not a guarantee. |
| **Manual JSON export via the share sheet** | ~half a day | Everything since her last export. But it is **verifiable** — she can see the file land in Keep, Drive or WhatsApp. One button, `expo-sharing`, dumps the whole document as a `.json` (or honestly, as plain readable text) wherever she wants. |
| **JSON import / restore** | ~half a day | — Required to make the above mean anything. An export with no restore path is theatre. |
| **Google Drive / account sync** | Days: OAuth client setup, consent screen, token refresh, conflict resolution, plus ongoing API maintenance | Nothing. Also the only option that gives her the multi-device access Keep already has. Wildly disproportionate for one user, and it reintroduces exactly the kind of moving part that makes a hobby app rot. |

**Recommendation: take both cheap options together, and ship the import side in
v1.**

1. Leave Android auto-backup on and confirm it is enabled in the built app's
   manifest. Free, invisible, covers the common case of an orderly phone
   upgrade.
2. Add a **Back up** button that fires the Android share sheet with the full
   dataset as a JSON file. One screen, one button.
3. Add a **Restore** path that accepts that file back (`expo-document-picker`),
   shows what it contains — "14 months, 312 days, 1 Oct 2026 to 30 Nov 2027" —
   and asks before replacing anything.
4. Put a quiet **Back up** affordance on the month summary screen, so the
   natural moment to export is the same moment she reads the total to her boss.

That combination costs about a day, and it is the cheapest arrangement that
makes losing a month of records require two independent failures.

Belt and braces that cost nothing to say out loud: the monthly total gets
reported to her boss anyway, so the *number that matters* leaves the phone every
month regardless. The exposure is the day-level detail, not the total.

### 3.4 Data model and genericity

```json
{
  "schemaVersion": 1,
  "activity": {
    "name": "Hours",
    "unitLabel": "hours"
  },
  "entries": {
    "2026-10-01": 2.5,
    "2026-10-02": 4
  },
  "monthLabels": {
    "2026-10": "Hours"
  }
}
```

- **Entries are a flat map of ISO local date → decimal number.** Nothing else.
  No notes, no categories, no timestamps. The date string is the key, which
  means month filtering is a `startsWith('2026-10')` and sorting is lexical.
- **No domain vocabulary anywhere.** The default activity name is a neutral
  placeholder, not "Yoga classes". The data model has no concept of
  lessons, students, pools or classes.

**Renaming, which the original spec correctly flagged.** Two approaches:

- **Name as a pure display label** (one field, retroactive). Rename it and every
  screen including last year's archive shows the new name. Simplest. But if she
  renames it, the archive silently becomes a mild lie about what she was doing
  in 2026.
- **Snapshot the name per month** (`monthLabels` above). When a day is first
  written in a month with no label recorded, copy the current activity name into
  `monthLabels["YYYY-MM"]`. Archived months then display the name they were
  recorded under; the current name only affects the current and future months.

**Recommendation: snapshot per month.** It is one extra field, about ten lines
of code, and no migration complexity, and it makes the archive self-describing —
which matters, because the archive is one of the two things §1 says must be
excellent. History is preserved by construction rather than by remembering not
to rename.

**Open question, deliberately not decided here: hours or lessons?**

Someone who teaches may well think in lessons rather than hours — "I did four
lessons today" is a more natural thing to count than "I did three hours". There
are three positions:

- **Hours only.** Matches what the boss is told. Zero config. If she thinks in
  lessons, she does the conversion in her head every single day — exactly the
  manual arithmetic this app exists to abolish, just moved earlier.
- **A configurable unit *label*.** A single free-text string ("hours",
  "lessons", "classes") used in headings and summaries. The stored value stays a
  plain decimal with no conversion logic anywhere. Cost: one text field in
  settings.
- **A real unit system** — per-entry units, a lessons-to-hours conversion
  factor, mixed-unit totals. Over-engineering for one user, and it creates a
  genuine correctness hazard the moment a conversion factor is wrong.

**My view:** take the configurable label, reject the unit system. A free-text
label serves the genericity goal for one text field and zero model complexity,
and a conversion factor is a bug waiting to happen.

**But that is the wrong question to answer in a document.** The developer should ask her
directly, before building: *what number does your boss actually want, and what
do you count in your head?* If the answers differ, the app needs to hold hours
and she needs to not be doing mental arithmetic — which probably means a lessons
entry with a fixed lesson length, and that is a real decision with real
complexity, not a label. If the answers match, a label is all that is needed.
One question, five minutes, and it determines whether §3.4 is trivial or not.

### 3.5 The month boundary

Keep this almost non-existent:

- **A month is not an object and does not close.** There is no closure event, no
  rollover job, no background task, no state transition. Months are derived
  views over the flat `entries` map.
- **"Current month" = the calendar month of the device's local date, evaluated
  when the screen renders.** On 1 November, October simply stops being current.
  Nothing happened; the filter moved.
- **Editing.** Any day can be edited. If the day being edited falls outside the
  current month, show a confirmation dialog ("This day is in October 2026. Edit
  anyway?"). That is the whole mechanism — no grace period, no lock, no state.
- **Archive.** A list of past months, newest first, each showing month name,
  year and total. Tap one for its day-by-day breakdown plus total, average and
  active days. Presented read-only, with editing reachable behind the
  confirmation dialog. Months with no entries do not appear.
- **Midnight and timezones.** Use the device's local calendar date throughout.
  No UTC, no timezone handling at all. An entry made at 00:30 lands on the new
  day, which is technically wrong and practically fine — the history list makes
  it a two-tap fix, and a late-night logger will learn the pattern. Do not build
  a configurable day-start.
- **Daily average** divides by **active days** (days with a non-zero entry), not
  by days in the month. Label it so that is unambiguous: "4.2 hours per active
  day". Dividing by calendar days produces a number that means nothing to her.

---

## 4. Build sequence

Optimised for getting something on her phone fast, not for completeness. Each
step is independently useful and ends in a thing she can hold.

**Step 1 — one screen, on her phone.** Expo project, AsyncStorage, one screen:
a decimal number input that adds to today, today's running total, and this
month's total. Build a preview APK, sideload it, and ask her to run it alongside
the Keep note for a month. *This is the only step with a deadline.* Everything
after it benefits from a month of real use.

**Step 2 — this month's history and editing.** A list of the current month's
days with their values, tap to edit, and the out-of-month confirmation dialog.
Also fix today's entry properly here — see §6.

**Step 3 — the month summary, done well.** Total, average per active day, active
days count. Large, unambiguous, and **tap-to-copy on the total**. This is the
screen the app exists for; give it the time.

**Step 4 — the archive.** Past months list, drill-down, month name snapshots.

**Step 5 — backup and restore.** Export via share sheet, import with a
confirmation preview, and verify Android auto-backup is actually on in the
release build. Also the point to set up the Play internal testing track so she
stops sideloading.

**Step 6 — settings and polish.** Editable activity name, unit label, follow the
system theme, app icon and name. Empty states.

Then stop. The deferred list in §2 stays deferred until she asks.

---

## 5. What should still be cut

- **"Monthly closure" as a feature.** There is nothing to close. Treating a
  month as an object that transitions state invents a state machine, and with it
  a class of bugs about what happens if the app is not opened for six weeks.
  Months are a filter. (§3.5)
- **The swipe-down gesture** for this month's history. A hidden gesture is the
  least discoverable navigation available, and this app's user will open it
  rarely enough to forget. Use a visible button or tab. If the gesture is
  wanted, add it *as well*, later.
- **Edit history / audit trail.** Not in the spec and should not sneak in. It is
  the one feature that would genuinely justify SQLite, which is reason enough to
  be suspicious of it. Nobody audits these numbers.
- **A customisable activity title in v1.** Ship a neutral default and move the
  setting to step 6. The data model supports renaming from day one (§3.4); the
  UI for it is not what gets the app onto her phone.
- Already dropped and correctly so: the 7-day grace period and hard lock,
  notifications, the widget, PDF/CSV export, goal tracking, custom dark mode.

## 6. What is genuinely missing

- **Restore, not just export.** The original spec listed "local backup or JSON
  export" as an optional extra. Export without import is not a backup, it is a
  file. Both halves belong in step 5, and §3.3 treats them as one decision.
- **Copy the total to the clipboard.** The entire point of the app is one
  number. Make a tap on it copy it, with a confirmation toast. Trivial, and it
  is the last mile of the core use case.
- **Correcting today's entry, not just adding to it.** The spec says the main
  input *adds* to today. So what happens when she fats-fingers 25 instead of
  2.5? There must be a same-day path to set or clear today's value outright —
  either an undo-last-entry affordance on the main screen or a direct edit of
  today from the history list. Step 2 at the latest; the alternative is her
  learning not to trust the number.
- **Decimal input, and the comma.** The value is `2.5` far more often than `2`.
  Use a decimal keypad, and **accept both `.` and `,` as the decimal
  separator** — on an Italian-locale keyboard the comma is what the key
  produces, and silently rejecting it or parsing `2,5` as `25` would be a
  genuinely bad bug in the one field she touches daily.
- **Input sanity bounds.** Reject or softly warn above something like 16 in a
  day. Not validation theatre — a mistyped `24` that silently inflates a monthly
  total is precisely the failure that would make her distrust the app, and
  distrust is fatal because Keep is still sitting there.
- **An app icon and a sensible app name.** She has to find it on a home screen
  full of apps, next to the Keep note it is competing with. Ten minutes of
  effort with a disproportionate effect on whether it gets opened.
- **The parallel-run month.** Written into step 1 above, but worth stating as a
  requirement rather than a suggestion: for one full month, both systems run,
  and at the end the two totals are compared. If they match, she can delete the
  note. If they do not, finding out in a trial month is free and finding out
  after she has reported a wrong number to her boss is not.
