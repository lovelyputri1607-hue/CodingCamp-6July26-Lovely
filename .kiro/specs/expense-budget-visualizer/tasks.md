# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement a browser-only, single-page expense tracker using Vanilla JS, HTML5, and CSS3. No build step or backend. All state persists in `localStorage`. The three source files are `index.html`, `css/style.css`, and `js/app.js`. Chart.js is loaded from CDN. The app follows a state → render loop: every event mutates state, persists to `localStorage`, then calls `renderAll()`.

---

## Tasks

- [x] 1. Scaffold project files and base HTML structure
  - Create `index.html` with `<!DOCTYPE html>`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, link to `css/style.css`, Chart.js CDN `<script defer>` tag, and `<script src="js/app.js" defer>`
  - Add semantic landmark elements: header with toggle button `#theme-toggle`, main with `.container`, `#error-toast` div, `#total-balance` display card, `#add-form` with `#name-input`, `#amount-input`, `#category-select`, `#sort-select`, `#transaction-list`, `#chart-canvas`, and the three budget inputs `#budget-food`, `#budget-transport`, `#budget-fun`
  - Create `css/style.css` as an empty file with a `/* styles */` comment placeholder
  - Create `js/app.js` as an empty IIFE shell: `(function () { 'use strict'; })();`
  - _Requirements: 2.7, 6.5_

- [x] 2. Implement CSS variables, layout, and dark mode styles
  - [x] 2.1 Add CSS custom properties and base styles
    - Define `:root` with all `--bg-primary`, `--bg-card`, `--text-primary`, `--text-muted`, `--border`, `--accent`, `--danger`, `--warning-bg`, `--warning-text` variables for light mode
    - Define `html.dark` overrides for all variables as specified in the design
    - Apply `font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` globally
    - Style `#error-toast` with `position: fixed`, hidden by default, `visible` class shows it
    - _Requirements: 6.1, 7.3, 7.8_

  - [x] 2.2 Add responsive two-column grid and mobile breakpoint
    - Implement a two-column CSS grid for `.main-grid` that places the transaction list alongside the chart on viewports ≥ 600 px
    - Add `@media (max-width: 599px)` to collapse to a single-column layout with no horizontal scrollbar
    - Ensure the layout renders across 320 px–2560 px without horizontal overflow
    - Style the `#transaction-list` container with `overflow-y: auto` and a fixed max-height to make it scrollable
    - _Requirements: 4.1, 6.2, 6.3, 6.4_

  - [x] 2.3 Add component-level styles
    - Style the total balance card, form inputs, category badge variants (Food/Transport/Fun), delete button, sort dropdown, budget warning indicator (`.warning-active` class), and theme toggle button (moon/sun icon via CSS or Unicode character)
    - _Requirements: 1.1, 3.1, 7.1, 7.2, 9.5_

- [x] 3. Implement storage layer in `js/app.js`
  - [x] 3.1 Define KEYS constants and all storage functions
    - Add `const KEYS = { TRANSACTIONS, BUDGETS, THEME, SORT }` with `"ebv_"` prefixed string values
    - Implement `readTransactions()`: try/catch `localStorage.getItem` → `JSON.parse` → `Array.isArray` check; return `[]` and call `showErrorToast` on any failure path
    - Implement `writeTransactions(arr)`: try/catch `localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(arr))`; call `showErrorToast` on error
    - Implement `readBudgets()` / `writeBudgets(obj)` with safe defaults `{Food:0,Transport:0,Fun:0}`
    - Implement `readTheme()`: returns `"light"` for any value that is not exactly `"dark"` or `"light"`
    - Implement `writeTheme(value)` / `readSort()` / `writeSort(value)`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 7.4, 7.5, 7.6, 7.7_

  - [ ]* 3.2 Write property test for `readTransactions` malformed data (P7)
    - **Property 7: Malformed LocalStorage data yields empty state**
    - **Validates: Requirements 5.5**
    - Use `fc.oneof(fc.string(), fc.integer(), fc.boolean(), fc.constant(null))` filtered to non-valid-array strings; assert `readTransactions()` returns `[]` and does not throw

  - [ ]* 3.3 Write property test for `readTheme` invalid values (P15)
    - **Property 15: Invalid theme values default to light**
    - **Validates: Requirements 7.7, 7.6**
    - Use `fc.string().filter(s => s !== "dark" && s !== "light")`; assert `readTheme()` returns `"light"`

  - [ ]* 3.4 Write property test for budget persistence round-trip (P14)
    - **Property 14: Budget persistence round-trip**
    - **Validates: Requirements 9.2, 9.3**
    - Use `fc.record({Food: fc.integer({min:0}), Transport: fc.integer({min:0}), Fun: fc.integer({min:0})})`; assert read-after-write equals original object

  - [ ]* 3.5 Write property test for localStorage round-trip (P6)
    - **Property 6: LocalStorage persistence round-trip**
    - **Validates: Requirements 3.5, 5.3**
    - Use `fc.array(transactionArb)`; assert `JSON.parse(JSON.stringify(arr))` deep-equals the original

- [ ] 4. Implement utility functions
  - [-] 4.1 Implement `formatRupiah`, `parseRupiah`, and `showErrorToast`
    - `formatRupiah(n)`: return `"Rp " + Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")`
    - `parseRupiah(s)`: strip `"Rp "` prefix and all `.` separators, return `parseInt`
    - `showErrorToast(message)`: set `#error-toast` textContent, add `visible` class, `setTimeout` to remove `visible` after 4 000 ms
    - _Requirements: 1.1, 10.1, 10.4_

  - [ ]* 4.2 Write property test for `formatRupiah` round-trip (P1)
    - **Property 1: formatRupiah produces valid Rupiah strings**
    - **Validates: Requirements 1.1, 10.1, 10.4**
    - Use `fc.integer({ min: 0, max: 999_999_999 })`; assert string starts with `"Rp "`, contains no `.` after the last digit group, and `parseRupiah(formatRupiah(n)) === n`

  - [-] 4.3 Implement `validateForm`
    - Return `{ valid: false, errors: { name: "..." } }` when name is empty or whitespace-only
    - Return `{ valid: false, errors: { amount: "..." } }` when amount is not a positive integer in 1–999,999,999
    - Return `{ valid: false, errors: { category: "..." } }` when category is not `"Food"`, `"Transport"`, or `"Fun"`
    - Return `{ valid: true, errors: {} }` when all fields pass
    - _Requirements: 2.2, 2.3, 2.4, 10.3_

  - [ ]* 4.4 Write property test for whitespace names (P2)
    - **Property 2: Whitespace and empty names are invalid**
    - **Validates: Requirements 2.2**
    - Use `fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'))`; assert `validateForm(s, "1000", "Food").valid === false` with error on `name`

  - [ ]* 4.5 Write property test for invalid amounts (P3)
    - **Property 3: Invalid amounts are rejected**
    - **Validates: Requirements 2.3, 10.3**
    - Use `fc.oneof(fc.constant(0), fc.integer({ max: 0 }), fc.float(), fc.string())` stringified; assert `validateForm("item", String(v), "Food").valid === false`

  - [-] 4.6 Implement `getCurrentWeekRange` and `isInCurrentWeek`
    - `getCurrentWeekRange()`: compute Monday 00:00:00.000 and Sunday 23:59:59.999 for the current local week using the Mon-based offset formula from the design
    - `isInCurrentWeek(d, weekStart, weekEnd)`: return `d >= weekStart && d <= weekEnd`
    - _Requirements: 9.4_

  - [ ]* 4.7 Write property test for weekly date filter (P12)
    - **Property 12: Weekly date filter includes only current-week transactions**
    - **Validates: Requirements 9.4**
    - Use `fc.date()`; for known `weekStart`/`weekEnd` assert `isInCurrentWeek` result matches `d >= weekStart && d <= weekEnd`

- [~] 5. Implement state object, init function, and renderAll skeleton
  - Define `let state = { transactions: [], budgets: {Food:0,Transport:0,Fun:0}, sortOrder: "newest", theme: "light", chartInstance: null }`
  - Implement `init()`: call `readTheme` → `readSort` → `readBudgets` → `readTransactions`, populate budget inputs, apply dark class + icon, call `renderAll()`
  - Implement stub `renderAll()` that calls each render function in sequence; wire `DOMContentLoaded` → `init()`
  - _Requirements: 1.4, 3.5, 5.3, 7.5, 7.6, 8.3, 9.3_

- [ ] 6. Implement balance display
  - [~] 6.1 Implement `renderBalance()`
    - Sum `state.transactions.map(tx => tx.amount)`, call `formatRupiah`, set `#total-balance` textContent
    - Display `"Rp 0"` when the array is empty
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [ ]* 6.2 Write property test for transaction addition round-trip balance (P4)
    - **Property 4: Transaction addition round-trip**
    - **Validates: Requirements 2.5, 3.5, 5.1, 1.1**
    - Use `fc.record({ name: fc.string({minLength:1}).filter(s => s.trim().length > 0), amount: fc.integer({min:1, max:999_999_999}), category: fc.constantFrom("Food","Transport","Fun") })`; assert stored array contains matching transaction and balance equals `formatRupiah` of sum

- [ ] 7. Implement transaction list rendering and form submission
  - [~] 7.1 Implement `sortTransactions(arr, order)` helper
    - Handle all five sort orders: `newest` (timestamp desc), `oldest` (timestamp asc), `amountAsc`, `amountDesc`, `categoryAz`
    - Apply timestamp-descending tie-breaking for `amountAsc`, `amountDesc`, and `categoryAz`
    - Return a shallow copy; do not mutate the input array
    - _Requirements: 8.1, 8.2, 8.5_

  - [ ]* 7.2 Write property test for sort correctness (P10)
    - **Property 10: Sorting satisfies the ordering predicate**
    - **Validates: Requirements 8.2**
    - Use `fc.array(transactionArb, {minLength:2})` × `fc.constantFrom(...5 sort orders)`; assert every adjacent pair satisfies the sort predicate and the result contains exactly the same elements

  - [ ]* 7.3 Write property test for sort tie-breaking (P11)
    - **Property 11: Sort tie-breaking uses timestamp descending**
    - **Validates: Requirements 8.5**
    - Construct two transactions with equal primary sort key but different timestamps; assert the higher-timestamp transaction appears first

  - [~] 7.4 Implement `renderTransactionList()`
    - Sort a shallow copy of `state.transactions` via `sortTransactions`
    - Build `<li>` elements with name (bold), category badge, formatted amount (bold), and Delete button with `data-id` attribute
    - Show empty-state placeholder `<p>` when array is empty
    - Set `innerHTML` of `#transaction-list`
    - _Requirements: 3.1, 3.2, 3.4, 8.1, 8.2_

  - [~] 7.5 Implement `handleFormSubmit` and form validation display
    - Call `validateForm(name, amountStr, category)`; on failure display inline errors adjacent to each invalid field and `return`
    - On success build `{ id: crypto.randomUUID() || fallback, name, amount: parseInt(amountStr), category, timestamp: Date.now() }`, push to `state.transactions`, call `writeTransactions`, reset form, call `renderAll`
    - Clear inline error elements before each validation attempt
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 10.2_

  - [~] 7.6 Implement `handleDeleteClick` (event delegation)
    - Attach single click listener to `#transaction-list` container
    - On click, check `e.target.dataset.id`; splice matching transaction from `state.transactions`; call `writeTransactions`; call `renderAll`
    - _Requirements: 3.3, 5.2_

  - [ ]* 7.7 Write property test for transaction deletion (P5)
    - **Property 5: Transaction deletion removes the item**
    - **Validates: Requirements 3.3, 5.2**
    - Use `fc.array(transactionArb, {minLength:1})` + random index; assert result length is `original.length - 1` and deleted `id` is absent

- [~] 8. Checkpoint — Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Implement Chart.js pie chart
  - [~] 9.1 Implement `getCategoryTotals(transactions)` helper
    - Reduce the transactions array into `{ Food: number, Transport: number, Fun: number }` by summing amounts per category
    - _Requirements: 4.2_

  - [ ]* 9.2 Write property test for chart proportions (P8)
    - **Property 8: Chart data is proportional to category totals**
    - **Validates: Requirements 4.2**
    - Use `fc.array(transactionArb, {minLength:1})`; assert category sums add to grand total and each equals the filtered sum

  - [ ]* 9.3 Write property test for zero-category exclusion (P9)
    - **Property 9: Zero-amount categories are excluded from chart**
    - **Validates: Requirements 4.6**
    - Construct transactions with at least one empty category; assert chart labels and data arrays produced before rendering exclude the zero-total category

  - [~] 9.4 Implement `renderChart()`
    - Call `getCategoryTotals(state.transactions)`, filter out zero-value categories
    - If `state.chartInstance` exists, call `state.chartInstance.destroy()` before recreating
    - Create Chart.js `pie` instance on `#chart-canvas` with `aspectRatio: 1`, `maintainAspectRatio: true`, `responsive: true`, legend at `position: 'bottom'` with `generateLabels` showing `"Category X.X%"` format
    - If `typeof Chart === 'undefined'` show a "Chart unavailable" placeholder in the chart container
    - Show no-data placeholder when all category totals are zero
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

- [ ] 10. Implement dark/light mode toggle
  - [~] 10.1 Implement `handleThemeToggle` and apply theme on init
    - Flip `state.theme` between `"light"` and `"dark"`, call `writeTheme`, toggle `html.dark` class via `document.documentElement.classList.toggle('dark', state.theme === 'dark')`, update `#theme-toggle` text/icon (moon ☾ in light mode, sun ☀ in dark mode)
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.8_

  - [ ]* 10.2 Write property test for theme toggle writes valid values (P16)
    - **Property 16: Theme toggle writes only valid values**
    - **Validates: Requirements 7.4, 7.5**
    - Use `fc.integer({min:0, max:20})` as toggle count; after N toggles assert `localStorage.getItem(KEYS.THEME)` is either `"dark"` or `"light"` — never anything else

- [ ] 11. Implement sort dropdown
  - [~] 11.1 Implement `handleSortChange` and populate sort dropdown
    - Add five `<option>` elements to `#sort-select` in HTML with values `newest`, `oldest`, `amountAsc`, `amountDesc`, `categoryAz`
    - `handleSortChange(e)`: set `state.sortOrder = e.target.value`, call `writeSort`, call `renderTransactionList()`
    - In `init()` set `#sort-select.value = state.sortOrder` after reading sort from localStorage
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.6_

- [ ] 12. Implement per-category weekly budget
  - [~] 12.1 Implement `renderBudgetWarnings()`
    - Compute `{ start, end }` from `getCurrentWeekRange()`
    - Filter `state.transactions` with `isInCurrentWeek` and sum per category
    - For each category, toggle a `.warning-active` class on the corresponding label element when `weeklySpent >= budget` and `budget > 0`; remove the class when `budget === 0` or spending is below threshold
    - _Requirements: 9.4, 9.5, 9.7, 9.8_

  - [ ]* 12.2 Write property test for budget warning threshold (P13)
    - **Property 13: Budget warning threshold is correct**
    - **Validates: Requirements 9.5, 9.7, 9.8**
    - Use `fc.integer({min:1})` × `fc.integer({min:0})`; assert warning is shown if and only if `weeklySpent >= budget && budget > 0`

  - [~] 12.3 Implement `handleBudgetInput` with real-time formatting and keystroke filtering
    - Attach `keydown` listener: if the key is not a digit and not a control key (`Backspace`, `Delete`, `ArrowLeft`, `ArrowRight`, `Tab`), call `e.preventDefault()` to discard the keystroke
    - Attach `input` listener: read raw digit string, parse to integer, update `state.budgets[category]`, call `writeBudgets`, re-display value with thousand-separator formatting via `formatRupiah`-style logic (without the `"Rp "` prefix), call `renderBudgetWarnings`
    - _Requirements: 9.1, 9.2, 9.6_

- [ ] 13. Implement property-based test suite with fast-check
  - [~] 13.1 Set up fast-check test environment
    - Install `fast-check` and `vitest` (or `jest`) as dev dependencies: `npm install --save-dev fast-check vitest`
    - Create `js/app.test.js` (or `app.spec.js`) and export the pure functions under test from `js/app.js` using conditional exports: `if (typeof module !== 'undefined') module.exports = { formatRupiah, parseRupiah, validateForm, getCurrentWeekRange, isInCurrentWeek, sortTransactions, getCategoryTotals, readTransactions, readTheme, readBudgets, writeBudgets, writeTheme };`
    - Configure `vitest` in `package.json` with `"test": "vitest --run"` and environment `jsdom`
    - Define a shared `transactionArb` arbitrary in the test file
    - _Requirements: (test infrastructure for all 16 properties)_

  - [~] 13.2 Implement all 16 property-based tests (P1–P16)
    - Each test uses `fc.assert(fc.property(...))` with a minimum of 100 iterations
    - Tag each test with a comment: `// Feature: expense-budget-visualizer, Property N: <property title>`
    - Group tests by property number using `describe` blocks
    - Cover: P1 formatRupiah round-trip, P2 whitespace names, P3 invalid amounts, P4 transaction add round-trip, P5 deletion removes item, P6 localStorage round-trip, P7 malformed data → empty, P8 chart proportions, P9 zero categories excluded, P10 sort correctness, P11 tie-breaking, P12 weekly filter, P13 budget warning threshold, P14 budget round-trip, P15 invalid theme → light, P16 toggle writes valid values
    - _Requirements: All acceptance criteria validated by the 16 design properties_

- [~] 14. Final checkpoint — Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints at tasks 8 and 14 provide incremental validation milestones
- Property tests use fast-check with `fc.assert(fc.property(...))` and minimum 100 iterations each
- Unit tests validate specific examples; property tests validate universal invariants — both are needed
- The `js/app.js` IIFE module must not expose any globals; export-for-test via `module.exports` is guarded by `typeof module !== 'undefined'`
- Budget input formatting displays thousand separators without the `"Rp "` prefix (raw number display with periods)
- Tie-breaking (P11) applies to amount sorts and category sort, not to newest/oldest (which sort by timestamp directly)

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2.1"] },
    { "id": 1, "tasks": ["2.2", "2.3", "3.1"] },
    { "id": 2, "tasks": ["3.2", "3.3", "3.4", "3.5", "4.1", "4.3", "4.6"] },
    { "id": 3, "tasks": ["4.2", "4.4", "4.5", "4.7", "5"] },
    { "id": 4, "tasks": ["6.1", "7.1", "9.1"] },
    { "id": 5, "tasks": ["6.2", "7.2", "7.3", "7.4", "9.2", "9.3"] },
    { "id": 6, "tasks": ["7.5", "7.6", "9.4", "10.1", "11.1", "12.1"] },
    { "id": 7, "tasks": ["7.7", "10.2", "12.2", "12.3"] },
    { "id": 8, "tasks": ["13.1"] },
    { "id": 9, "tasks": ["13.2"] }
  ]
}
```
