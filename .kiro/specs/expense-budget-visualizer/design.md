# Design Document — Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a single-page, browser-only application built with Vanilla JS, HTML5, and CSS3. It has no build step, no backend, and no framework. Chart.js is loaded from a CDN. All persistent state lives in `localStorage`. The three source files are:

- `index.html` — markup and CDN script tag
- `css/style.css` — all styling, dark-mode CSS variables, responsive grid
- `js/app.js` — all application logic as a single IIFE module

The application covers four functional areas:
1. Transaction management (add, delete, persist, render)
2. Balance and pie-chart derivation from stored transactions
3. Per-category weekly budget tracking with warning indicators
4. Dark/light mode toggle persisted to `localStorage`

---

## Architecture

The app follows a simple **state → render** loop with no virtual DOM or reactive framework.

```
┌─────────────────────────────────────────────────────────┐
│                        index.html                        │
│  - Loads css/style.css                                   │
│  - Loads Chart.js CDN (defer)                            │
│  - Loads js/app.js (defer)                               │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                        js/app.js                         │
│                                                          │
│  ┌──────────────┐    ┌──────────────────────────────┐   │
│  │  State Layer  │◄──►│       Storage Layer          │   │
│  │  - transactions[]  │  - readTransactions()        │   │
│  │  - budgets{}       │  - writeTransactions()       │   │
│  │  - sortOrder       │  - readBudgets()             │   │
│  │  - theme           │  - writeBudgets()            │   │
│  └──────┬───────┘    │  - readTheme() / writeTheme() │   │
│         │             └──────────────────────────────┘   │
│         ▼                                                │
│  ┌──────────────────────────────────────────────────┐   │
│  │               Render Layer                        │   │
│  │  - renderBalance()                                │   │
│  │  - renderTransactionList()                        │   │
│  │  - renderChart()                                  │   │
│  │  - renderBudgetWarnings()                         │   │
│  └──────────────────────────────────────────────────┘   │
│         ▲                                                │
│  ┌──────┴────────────────────────────────────────────┐  │
│  │               Event Layer                         │   │
│  │  - form submit handler                            │   │
│  │  - delete button delegation                       │   │
│  │  - sort dropdown change                           │   │
│  │  - budget input keydown / input                   │   │
│  │  - theme toggle click                             │   │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

State mutations always flow: **Event → mutate state → persist to localStorage → re-render**.

---

## Components and Interfaces

### 1. IIFE Module Shell (`js/app.js`)

```js
(function () {
  'use strict';
  // All code lives here — no globals leak out
})();
```

### 2. Storage Layer

Thin wrappers around `localStorage` with try/catch on every access. All reads return a safe default on failure; all writes emit a user-visible error toast on failure.

```js
// Key constants
const KEYS = {
  TRANSACTIONS: 'ebv_transactions',
  BUDGETS:      'ebv_budgets',
  THEME:        'ebv_theme',
  SORT:         'ebv_sort',
};

function readTransactions()           // → Transaction[] | []
function writeTransactions(arr)       // → void, shows toast on error
function readBudgets()                // → { Food: number, Transport: number, Fun: number }
function writeBudgets(obj)            // → void, shows toast on error
function readTheme()                  // → 'light' | 'dark'
function writeTheme(value)            // → void
function readSort()                   // → SortOrder string
function writeSort(value)             // → void
```

### 3. Utility Functions

```js
/**
 * Format a non-negative integer as Indonesian Rupiah.
 * formatRupiah(0)         → "Rp 0"
 * formatRupiah(6000)      → "Rp 6.000"
 * formatRupiah(1500000)   → "Rp 1.500.000"
 *
 * @param {number} n - Non-negative integer
 * @returns {string}
 */
function formatRupiah(n)

/**
 * Parse a Rupiah-formatted string back to integer.
 * parseRupiah("Rp 1.500.000") → 1500000
 *
 * @param {string} s
 * @returns {number}
 */
function parseRupiah(s)

/**
 * Return { start: Date, end: Date } for the current calendar week
 * where the week starts Monday 00:00:00.000 local time
 * and ends Sunday 23:59:59.999 local time.
 *
 * @returns {{ start: Date, end: Date }}
 */
function getCurrentWeekRange()

/**
 * Return true if Date d falls within [weekStart, weekEnd] inclusive.
 *
 * @param {Date} d
 * @param {Date} weekStart
 * @param {Date} weekEnd
 * @returns {boolean}
 */
function isInCurrentWeek(d, weekStart, weekEnd)

/**
 * Validate raw form fields before transaction creation.
 *
 * @param {string} name
 * @param {string} amountStr
 * @param {string} category
 * @returns {{ valid: boolean, errors: { name?: string, amount?: string, category?: string } }}
 */
function validateForm(name, amountStr, category)

/**
 * Show a toast error message at the top of the viewport.
 * Auto-dismisses after 4 seconds.
 *
 * @param {string} message
 */
function showErrorToast(message)
```

### 4. State Object

```js
let state = {
  transactions: [],          // Transaction[]  — authoritative in-memory list
  budgets: {                 // raw unformatted integers
    Food: 0,
    Transport: 0,
    Fun: 0,
  },
  sortOrder: 'newest',       // 'newest' | 'oldest' | 'amountAsc' | 'amountDesc' | 'categoryAz'
  theme: 'light',            // 'light' | 'dark'
  chartInstance: null,       // Chart.js instance — reused / destroyed and recreated on data change
};
```

### 5. Render Functions

```js
function renderBalance()
// Reads state.transactions, sums amounts, calls formatRupiah, sets textContent.

function renderTransactionList()
// Sorts a shallow copy of state.transactions per state.sortOrder,
// builds <li> elements, sets innerHTML of the list container.
// Shows empty-state placeholder when array is empty.

function renderChart()
// Aggregates state.transactions by category.
// Filters out categories with 0 total.
// Destroys and recreates state.chartInstance.
// Shows placeholder canvas overlay when no data.

function renderBudgetWarnings()
// Computes weekly totals per category from state.transactions filtered
// by getCurrentWeekRange().
// Toggles warning indicator class on each budget label.

function renderAll()
// Calls renderBalance(), renderTransactionList(), renderChart(), renderBudgetWarnings()
// in sequence. Called after every state mutation.
```

### 6. Event Handlers

```js
function handleFormSubmit(e)
// Calls validateForm(); on error shows inline messages and returns.
// On success: builds Transaction object, pushes to state.transactions,
// calls writeTransactions(), resets form, calls renderAll().

function handleDeleteClick(e)
// Event delegation on the list container.
// Finds transaction by id, splices from state.transactions,
// calls writeTransactions(), calls renderAll().

function handleSortChange(e)
// Updates state.sortOrder, calls writeSort(), calls renderTransactionList().

function handleBudgetInput(e)
// Reads all three budget fields, strips periods, coerces to integer,
// updates state.budgets, calls writeBudgets(), calls renderBudgetWarnings().

function handleThemeToggle()
// Flips state.theme, calls writeTheme(), applies/removes 'dark' class on <html>,
// updates toggle button icon.
```

### 7. Initialization

```js
function init()
// 1. readTheme() → state.theme → apply CSS class + icon
// 2. readSort()  → state.sortOrder
// 3. readBudgets() → state.budgets → populate input fields
// 4. readTransactions() → state.transactions
// 5. renderAll()
// 6. Attach all event listeners
```

---

## Data Models

### Transaction

```js
/**
 * @typedef {Object} Transaction
 * @property {string}  id         - UUID v4 (crypto.randomUUID() with Date.now() fallback)
 * @property {string}  name       - Item name (non-empty, trimmed)
 * @property {number}  amount     - Positive integer, 1–999,999,999
 * @property {string}  category   - "Food" | "Transport" | "Fun"
 * @property {number}  timestamp  - Unix ms timestamp (Date.now() at insertion time)
 */
```

### Budgets

```js
/**
 * @typedef {Object} Budgets
 * @property {number} Food       - Weekly budget for Food (0 = unset)
 * @property {number} Transport  - Weekly budget for Transport (0 = unset)
 * @property {number} Fun        - Weekly budget for Fun (0 = unset)
 */
```

### LocalStorage Keys

| Constant Key | `localStorage` key | Value type | Default |
|---|---|---|---|
| `KEYS.TRANSACTIONS` | `"ebv_transactions"` | JSON array of Transaction objects | `[]` |
| `KEYS.BUDGETS` | `"ebv_budgets"` | JSON object `{Food,Transport,Fun}` integers | `{Food:0,Transport:0,Fun:0}` |
| `KEYS.THEME` | `"ebv_theme"` | String `"light"` or `"dark"` | `"light"` |
| `KEYS.SORT` | `"ebv_sort"` | String sort order key | `"newest"` |

---

## Chart.js Configuration

The pie chart is created with the following configuration to guarantee a perfect circle and no distortion:

```js
{
  type: 'pie',
  data: {
    labels: ['Food', 'Transport', 'Fun'],   // filtered to non-zero categories
    datasets: [{
      data: [foodTotal, transportTotal, funTotal],  // filtered to non-zero
      backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56'],
      borderWidth: 2,
    }],
  },
  options: {
    responsive: true,
    maintainAspectRatio: true,
    aspectRatio: 1,          // enforces 1:1 — prevents oval distortion
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          generateLabels(chart) {
            // Returns labels of format "Food 45.3%", "Transport 30.2%", etc.
            const total = chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
            return chart.data.labels.map((label, i) => ({
              text: `${label} ${((chart.data.datasets[0].data[i] / total) * 100).toFixed(1)}%`,
              fillStyle: chart.data.datasets[0].backgroundColor[i],
            }));
          },
        },
      },
      tooltip: { enabled: true },
    },
  },
}
```

**Zero-category handling**: Before constructing chart data, categories with a total of 0 are removed from both `labels` and `data` arrays so no zero-arc segment is rendered.

**Reuse strategy**: On each `renderChart()` call, if `state.chartInstance` exists it is destroyed via `state.chartInstance.destroy()` before creating a new instance. This avoids Chart.js "canvas already in use" errors.

---

## `formatRupiah` Helper

```js
function formatRupiah(n) {
  // n must be a non-negative integer
  return 'Rp ' + Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
```

- Prefix: `"Rp "` (with trailing space)
- Thousand separator: period (`.`)
- No decimal places
- `formatRupiah(0)` → `"Rp 0"`
- `formatRupiah(6000)` → `"Rp 6.000"`
- `formatRupiah(1500000)` → `"Rp 1.500.000"`

---

## Weekly Date Range Logic

```js
function getCurrentWeekRange() {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon, ... 6=Sat
  // Convert to Monday-based index: Mon=0 ... Sun=6
  const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  const start = new Date(now);
  start.setDate(now.getDate() - mondayOffset);
  start.setHours(0, 0, 0, 0);  // Monday 00:00:00.000

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);  // Sunday 23:59:59.999

  return { start, end };
}

function isInCurrentWeek(d, weekStart, weekEnd) {
  return d >= weekStart && d <= weekEnd;
}
```

Weekly budget totals are computed by:

```js
const { start, end } = getCurrentWeekRange();
const weekly = { Food: 0, Transport: 0, Fun: 0 };
state.transactions.forEach(tx => {
  if (isInCurrentWeek(new Date(tx.timestamp), start, end)) {
    weekly[tx.category] += tx.amount;
  }
});
```

---

## Dark Mode via CSS Custom Properties

All colors are defined as CSS custom properties on `:root` (light) and overridden on `html.dark`:

```css
:root {
  --bg-primary:    #f5f7fa;
  --bg-card:       #ffffff;
  --text-primary:  #2d3748;
  --text-muted:    #718096;
  --border:        #e2e8f0;
  --accent:        #4299e1;
  --danger:        #e53e3e;
  --warning-bg:    #fff3cd;
  --warning-text:  #856404;
}

html.dark {
  --bg-primary:    #1a202c;
  --bg-card:       #2d3748;
  --text-primary:  #f7fafc;
  --text-muted:    #a0aec0;
  --border:        #4a5568;
  --accent:        #63b3ed;
  --danger:        #fc8181;
  --warning-bg:    #744210;
  --warning-text:  #fef3c7;
}
```

Theme toggle applies/removes the `dark` class on the `<html>` element:

```js
document.documentElement.classList.toggle('dark', state.theme === 'dark');
```

No inline styles or JavaScript color assignments — all color changes happen via CSS variable inheritance, ensuring every section updates atomically.

---

## Error Handling

| Scenario | Detection | Response |
|---|---|---|
| `localStorage.getItem` throws | try/catch in `readTransactions()` | `showErrorToast("Could not load saved data.")`, return `[]` |
| `localStorage.setItem` throws | try/catch in `writeTransactions()` | `showErrorToast("Could not save data. Changes may be lost.")`, in-memory state preserved |
| Stored JSON is malformed | `JSON.parse` throws | Caught, `showErrorToast(...)`, return `[]` |
| Stored value is not an array | `Array.isArray()` check after parse | Discard, `showErrorToast(...)`, return `[]` |
| Stored theme is not "dark"/"light" | Equality check in `readTheme()` | Default to `"light"` |
| Amount outside 1–999,999,999 | `validateForm()` | Inline error adjacent to Amount field, no submission |
| Name is empty/whitespace | `validateForm()` | Inline error adjacent to Name field, no submission |
| No category selected | `validateForm()` | Inline error adjacent to Category dropdown, no submission |
| Chart.js not loaded (CDN fail) | `typeof Chart === 'undefined'` | Show "Chart unavailable" placeholder in chart container |

**Error toast implementation**: A single `<div id="error-toast">` element lives in `index.html`. `showErrorToast(msg)` sets its `textContent`, adds a `visible` class, and schedules removal via `setTimeout(4000)`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

---

### Property 1: formatRupiah produces valid Rupiah strings

*For any* non-negative integer `n`, `formatRupiah(n)` SHALL return a string that starts with `"Rp "`, contains no decimal point, uses periods as thousand separators, and `parseRupiah(formatRupiah(n)) === n`.

**Validates: Requirements 1.1, 10.1, 10.4**

---

### Property 2: Whitespace and empty names are invalid

*For any* string composed entirely of whitespace characters (including the empty string), `validateForm(name, "1000", "Food")` SHALL return `{ valid: false }` with an error keyed to the name field, and the transactions array SHALL remain unchanged.

**Validates: Requirements 2.2**

---

### Property 3: Invalid amounts are rejected

*For any* value that is not a positive integer in the range 1 to 999,999,999 (including 0, negative numbers, decimals, non-numeric strings, and values > 999,999,999), `validateForm("item", amountStr, "Food")` SHALL return `{ valid: false }` with an error keyed to the amount field.

**Validates: Requirements 2.3, 10.3**

---

### Property 4: Transaction addition round-trip

*For any* valid `(name, amount, category)` triple, adding the transaction and then reading back `localStorage` SHALL yield an array containing an object with the same `name`, `amount`, `category`, and a numeric `timestamp`, and the Balance display SHALL equal `formatRupiah(sum of all amounts)`.

**Validates: Requirements 2.5, 3.5, 5.1, 1.1**

---

### Property 5: Transaction deletion removes the item

*For any* non-empty transactions array and any transaction `tx` in that array, after deleting `tx` the resulting array SHALL NOT contain any element with `id === tx.id`, and the written `localStorage` value SHALL reflect this removal.

**Validates: Requirements 3.3, 5.2**

---

### Property 6: LocalStorage persistence round-trip

*For any* valid array of Transaction objects, serializing it with `JSON.stringify`, storing it under `KEYS.TRANSACTIONS`, then reading it back with `JSON.parse` SHALL yield an array that is deep-equal to the original.

**Validates: Requirements 3.5, 5.3**

---

### Property 7: Malformed LocalStorage data yields empty state

*For any* string that is not valid JSON representing an array of Transaction objects (including `null`, plain strings, objects, malformed JSON), `readTransactions()` SHALL return `[]` and SHALL NOT throw.

**Validates: Requirements 5.5**

---

### Property 8: Chart data is proportional to category totals

*For any* non-empty transactions array, the chart dataset values computed by `getCategoryTotals(transactions)` SHALL sum to the grand total of all `amount` fields, and each category's value SHALL equal the sum of amounts for that category.

**Validates: Requirements 4.2**

---

### Property 9: Zero-amount categories are excluded from chart

*For any* transactions array in which at least one category has no transactions (total = 0), the chart data arrays (labels and values) computed before rendering SHALL not include an entry for that category.

**Validates: Requirements 4.6**

---

### Property 10: Sorting satisfies the ordering predicate

*For any* non-empty transactions array and any of the five sort orders, the output of `sortTransactions(transactions, sortOrder)` SHALL satisfy the comparison predicate for that order for every adjacent pair, and SHALL contain exactly the same elements as the input (no additions or removals).

**Validates: Requirements 8.2**

---

### Property 11: Sort tie-breaking uses timestamp descending

*For any* pair of transactions with an equal primary sort key (same amount for amount sorts, same category for category sort, same timestamp is impossible by construction), the one with the larger `timestamp` SHALL appear first in the sorted output.

**Validates: Requirements 8.5**

---

### Property 12: Weekly date filter includes only current-week transactions

*For any* transaction with a `timestamp`, `isInCurrentWeek(new Date(timestamp), weekStart, weekEnd)` SHALL return `true` if and only if `timestamp >= weekStart.getTime() && timestamp <= weekEnd.getTime()`.

**Validates: Requirements 9.4**

---

### Property 13: Budget warning threshold is correct

*For any* `(weeklySpent, budget)` pair where `budget > 0`, the warning indicator for that category SHALL be visible if and only if `weeklySpent >= budget`.

**Validates: Requirements 9.5, 9.7, 9.8**

---

### Property 14: Budget persistence round-trip

*For any* valid `(Food, Transport, Fun)` budget triple of non-negative integers, writing them to `localStorage` via `writeBudgets()` and then reading them back via `readBudgets()` SHALL yield the same three integer values.

**Validates: Requirements 9.2, 9.3**

---

### Property 15: Invalid theme values default to light

*For any* string that is not `"dark"` or `"light"` (including empty string, `null` serialized, arbitrary text), `readTheme()` SHALL return `"light"`.

**Validates: Requirements 7.7, 7.6**

---

### Property 16: Theme toggle writes only valid values

*For any* sequence of theme toggle operations starting from any valid theme state, `localStorage.getItem(KEYS.THEME)` SHALL always equal either `"dark"` or `"light"` — never any other string or `null`.

**Validates: Requirements 7.4, 7.5**

---

## Error Handling

*(See the Error Handling table in the Components section above for the full matrix.)*

Key design decisions:
- Every `localStorage` access is wrapped in its own try/catch — failure of one operation (e.g., writing budgets) does not affect other operations.
- In-memory `state` is always the source of truth for rendering; `localStorage` is treated as a write-through cache. If a write fails, the UI stays correct for the current session.
- Inline form validation errors are cleared on the next valid submission attempt, not on every keystroke, to avoid jarring error flash-and-hide behavior.

---

## Testing Strategy

### Unit Tests (example-based)

Use a standard browser test runner (e.g., **Vitest** with jsdom, or **Jest**) to test pure functions in isolation:

| Function | Test cases |
|---|---|
| `formatRupiah` | 0, 999, 6000, 1500000, 999999999 |
| `parseRupiah` | round-trip with formatRupiah for a range of integers |
| `validateForm` | empty name, whitespace name, zero amount, negative amount, string amount, missing category, all valid |
| `getCurrentWeekRange` | Monday boundary, Sunday boundary, mid-week day |
| `isInCurrentWeek` | before Monday, on Monday 00:00, on Sunday 23:59, after Sunday |
| `sortTransactions` | each of 5 sort orders, tie-breaking, empty array, single item |
| `getCategoryTotals` | all three categories, one category absent, all absent |
| `readTransactions` | valid JSON array, malformed JSON, non-array, null, empty string |
| `readTheme` | "dark", "light", arbitrary string, null |

### Property-Based Tests

Use **fast-check** (JavaScript PBT library) with a minimum of **100 iterations** per property. Each test is tagged with the property it validates.

```js
// Tag format: Feature: expense-budget-visualizer, Property N: <property_text>
```

| Property | Generator | Assertion |
|---|---|---|
| P1: formatRupiah round-trip | `fc.integer({ min: 0, max: 999_999_999 })` | `parseRupiah(formatRupiah(n)) === n` and string starts with "Rp " and has no "." after last digit group |
| P2: Whitespace names rejected | `fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'))` | `validateForm(s, "1000", "Food").valid === false` |
| P3: Invalid amounts rejected | `fc.oneof(fc.constant(0), fc.integer({ max: 0 }), fc.float(), fc.string())` | `validateForm("item", String(v), "Food").valid === false` |
| P4: Transaction addition round-trip | `fc.record({ name: fc.string({minLength:1}).filter(s => s.trim().length > 0), amount: fc.integer({min:1, max:999_999_999}), category: fc.constantFrom("Food","Transport","Fun") })` | Stored array contains matching transaction; balance equals sum |
| P5: Deletion removes item | `fc.array(transactionArb, {minLength:1})` + random index | Resulting array length = original - 1; deleted id absent |
| P6: LocalStorage round-trip | `fc.array(transactionArb)` | `JSON.parse(JSON.stringify(arr))` deep equals original |
| P7: Malformed data → empty | `fc.oneof(fc.string(), fc.integer(), fc.boolean(), fc.constant(null))` filtered to non-valid-arrays | `readTransactions()` returns `[]` without throwing |
| P8: Chart proportions | `fc.array(transactionArb, {minLength:1})` | category sums add to grand total; each equals filtered sum |
| P9: Zero categories excluded | Transactions with at least one empty category | Chart labels array has no entry for 0-total category |
| P10: Sort correctness | `fc.array(transactionArb, {minLength:2})` × `fc.constantFrom(5 sort orders)` | Every adjacent pair satisfies sort predicate; same elements |
| P11: Tie-breaking | Two transactions with equal primary key, different timestamps | Earlier timestamp comes second |
| P12: Weekly filter | `fc.date()` + known weekStart/weekEnd | `isInCurrentWeek` result matches arithmetic comparison |
| P13: Budget warning threshold | `fc.integer({min:1})` × `fc.integer({min:0})` | Warning shown iff `spent >= budget > 0` |
| P14: Budget round-trip | `fc.record({Food: fc.integer({min:0}), Transport: fc.integer({min:0}), Fun: fc.integer({min:0})})` | Read after write equals original object |
| P15: Invalid theme → light | `fc.string().filter(s => s !== "dark" && s !== "light")` | `readTheme()` returns "light" |
| P16: Toggle writes valid values | `fc.integer({min:0, max:20})` (toggle count) | After N toggles, localStorage value ∈ {"dark","light"} |

### Integration / Smoke Tests

Run in a real browser (Playwright or manual):
- Form elements exist and are operable
- Two-column layout at 768px, single-column at 375px
- No horizontal scrollbar at 320px
- Dark mode applies to all sections (no light remnants)
- Chart renders as circle (visual regression snapshot)
- App survives localStorage disabled (private browsing mode)
