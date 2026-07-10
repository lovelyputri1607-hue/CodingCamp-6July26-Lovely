/* ================================================
   EXPENSE & BUDGET VISUALIZER — app.js

   Table of Contents:
   1.  State & Constants
   2.  Local Storage helpers
   3.  DOM references
   4.  Thousand-separator formatting helpers
   5.  Dark / Light Mode        (Optional Challenge)
   6.  Form Validation & Submission
   7.  Budget helpers           (weekly)
   8.  Render Budget Tracker    (Optional Challenge)
   9.  Render Transaction List
   10. Delete Transaction
   11. Update Balance
   12. Chart (Chart.js pie chart)
   13. Sort                     (Optional Challenge)
   14. Render All
   15. Initialisation
   ================================================ */


/* ================================================
   1. STATE & CONSTANTS
   ================================================ */

// Master list of transactions. Each one looks like:
// { id, name, amount, category, date }
let transactions = [];

// Which sort order the user has selected
let currentSort = 'newest';

// Per-category weekly budgets.
// Values are positive numbers or 0 (= not set).
let budgets = { Food: 0, Transport: 0, Fun: 0 };

// The three categories in the app
const CATEGORIES = ['Food', 'Transport', 'Fun'];

// localStorage keys
const STORAGE_KEYS = {
  transactions: 'bv_transactions',
  darkMode:     'bv_dark_mode',
  budgets:      'bv_budgets',
};

// Category → hex color
const CATEGORY_COLORS = {
  Food:      '#f97316',   // orange
  Transport: '#3b82f6',   // blue
  Fun:       '#a855f7',   // purple
};

// Format a number as Indonesian Rupiah: 25000 → "Rp 25.000"
function formatRupiah(amount) {
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

// Unique ID using timestamp + random suffix
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}


/* ================================================
   2. LOCAL STORAGE HELPERS
   ================================================ */

function saveTransactions() {
  localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
}

function loadTransactions() {
  transactions = JSON.parse(localStorage.getItem(STORAGE_KEYS.transactions)) || [];
}

function saveBudgets() {
  localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
}

function loadBudgets() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.budgets)) || {};
  CATEGORIES.forEach(cat => {
    budgets[cat] = (saved[cat] > 0) ? saved[cat] : 0;
  });
}


/* ================================================
   3. DOM REFERENCES
   ================================================ */
const totalBalanceEl    = document.getElementById('total-balance');
const transactionForm   = document.getElementById('transaction-form');
const itemNameInput     = document.getElementById('item-name');
const amountInput       = document.getElementById('amount');
const categorySelect    = document.getElementById('category');
const transactionListEl = document.getElementById('transaction-list');
const emptyStateEl      = document.getElementById('empty-state');
const themeToggleBtn    = document.getElementById('theme-toggle');
const sortSelect        = document.getElementById('sort-select');
const chartCanvas       = document.getElementById('spending-chart');
const chartEmptyEl      = document.getElementById('chart-empty');
const budgetTrackerEl   = document.getElementById('budget-tracker');

const budgetInputs = {
  Food:      document.getElementById('budget-Food'),
  Transport: document.getElementById('budget-Transport'),
  Fun:       document.getElementById('budget-Fun'),
};

const nameError     = document.getElementById('name-error');
const amountError   = document.getElementById('amount-error');
const categoryError = document.getElementById('category-error');

let chartInstance = null;


/* ================================================
   4. THOUSAND-SEPARATOR FORMATTING HELPERS

   Number inputs are type="text" so we can show dots.
   We keep two values for each formatted field:
     - Displayed string:  "250.000"  (dots as thousands separator)
     - Raw numeric value: 250000     (used for all calculations)

   formatWithDots(str) → "250.000"
   parseFormatted(str) → 250000
   attachFormatter(el) → attaches a live input listener that
                          reformats the field as the user types
   ================================================ */

// Converts a digit string into dot-separated thousands.
// "250000" → "250.000"   "6000" → "6.000"   "1500000" → "1.500.000"
function formatWithDots(str) {
  const digits = String(str).replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// Strips dots and returns a plain Number.
// "250.000" → 250000
function parseFormatted(str) {
  return Number(String(str).replace(/\./g, ''));
}

// Attaches a live formatter to a text input.
// Reformats with dots on every keystroke while preserving caret position.
function attachFormatter(inputEl) {
  inputEl.addEventListener('input', () => {
    const raw       = inputEl.value;
    const formatted = formatWithDots(raw);

    if (formatted === raw) return;   // nothing changed, don't touch caret

    // Work out how many digits were before the caret in the old value,
    // then reposition the caret after the same number of digits in the new value.
    const caretPos   = inputEl.selectionStart;
    const digitsTyped = raw.slice(0, caretPos).replace(/\./g, '').length;

    inputEl.value = formatted;

    // Walk through the formatted string counting digits until we've
    // seen digitsTyped of them — that's where the caret goes.
    let newCaret   = 0;
    let digitsSeen = 0;
    while (newCaret < formatted.length && digitsSeen < digitsTyped) {
      if (formatted[newCaret] !== '.') digitsSeen++;
      newCaret++;
    }
    inputEl.setSelectionRange(newCaret, newCaret);
  });
}


/* ================================================
   5. DARK / LIGHT MODE  (Optional Challenge)
   ================================================ */

function applyTheme(isDark) {
  if (isDark) {
    document.body.classList.add('dark');
    themeToggleBtn.textContent = '☀️';
  } else {
    document.body.classList.remove('dark');
    themeToggleBtn.textContent = '🌙';
  }
}

themeToggleBtn.addEventListener('click', () => {
  const isDark = !document.body.classList.contains('dark');
  applyTheme(isDark);
  localStorage.setItem(STORAGE_KEYS.darkMode, JSON.stringify(isDark));
  updateChart();
});


/* ================================================
   6. FORM VALIDATION & SUBMISSION

   amountInput is type="text" with dot formatting.
   parseFormatted() strips the dots before we do math.
   ================================================ */

function clearFormErrors() {
  nameError.textContent     = '';
  amountError.textContent   = '';
  categoryError.textContent = '';
  itemNameInput.classList.remove('invalid');
  amountInput.classList.remove('invalid');
  categorySelect.classList.remove('invalid');
}

function validateForm() {
  let isValid = true;

  if (!itemNameInput.value.trim()) {
    nameError.textContent = 'Item name is required.';
    itemNameInput.classList.add('invalid');
    isValid = false;
  }

  // Strip display dots before parsing: "25.000" → 25000
  const amt = parseFormatted(amountInput.value);
  if (!amountInput.value || isNaN(amt) || amt <= 0) {
    amountError.textContent = 'Enter a valid amount greater than 0.';
    amountInput.classList.add('invalid');
    isValid = false;
  }

  if (!categorySelect.value) {
    categoryError.textContent = 'Please select a category.';
    categorySelect.classList.add('invalid');
    isValid = false;
  }

  return isValid;
}

transactionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  clearFormErrors();
  if (!validateForm()) return;

  const newTransaction = {
    id:       generateId(),
    name:     itemNameInput.value.trim(),
    amount:   parseFormatted(amountInput.value),   // store as plain number
    category: categorySelect.value,
    date:     new Date().toISOString(),
  };

  transactions.unshift(newTransaction);
  saveTransactions();
  transactionForm.reset();
  clearFormErrors();
  renderAll();
});

itemNameInput.addEventListener('input',   () => { nameError.textContent = '';     itemNameInput.classList.remove('invalid'); });
amountInput.addEventListener('input',     () => { amountError.textContent = '';   amountInput.classList.remove('invalid'); });
categorySelect.addEventListener('change', () => { categoryError.textContent = ''; categorySelect.classList.remove('invalid'); });


/* ================================================
   7. BUDGET HELPERS  (weekly)

   getISOWeek(date)       → ISO week number (1–53)
   currentWeekKey()       → "YYYY-Www" for today, e.g. "2026-W28"
   dateToWeekKey(isoStr)  → "YYYY-Www" for any ISO date string
   getWeeklySpend()       → { Food: N, Transport: N, Fun: N }
                             sums for the current ISO week only
   overBudgetCategories() → Set of category names over their budget
   ================================================ */

// ISO week number for a given Date.
// ISO weeks start on Monday; week 1 contains the year's first Thursday.
function getISOWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  return (
    1 +
    Math.round(
      ((d.getTime() - week1.getTime()) / 86400000 -
        3 +
        ((week1.getDay() + 6) % 7)) /
        7
    )
  );
}

// "YYYY-Www" for today, e.g. "2026-W28"
function currentWeekKey() {
  return dateToWeekKey(new Date().toISOString());
}

// Converts any ISO date string to its "YYYY-Www" key
function dateToWeekKey(isoString) {
  const d        = new Date(isoString);
  // ISO week year: use the Thursday of d's week to find the correct year
  const thursday = new Date(d);
  thursday.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const year = thursday.getFullYear();
  const week = getISOWeek(d);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

// Sums spending per category for the current ISO week
function getWeeklySpend() {
  const thisWeek = currentWeekKey();
  const spend    = { Food: 0, Transport: 0, Fun: 0 };
  transactions.forEach(t => {
    if (dateToWeekKey(t.date) === thisWeek && spend.hasOwnProperty(t.category)) {
      spend[t.category] += t.amount;
    }
  });
  return spend;
}

// Returns a Set of categories where weekly spend > budget (and budget is set)
function overBudgetCategories() {
  const spend = getWeeklySpend();
  const over  = new Set();
  CATEGORIES.forEach(cat => {
    if (budgets[cat] > 0 && spend[cat] > budgets[cat]) {
      over.add(cat);
    }
  });
  return over;
}


/* ================================================
   8. RENDER BUDGET TRACKER  (Optional Challenge)
   ================================================ */

function renderBudgetTracker() {
  budgetTrackerEl.innerHTML = '';

  const spend  = getWeeklySpend();
  const active = CATEGORIES.filter(cat => budgets[cat] > 0);

  if (active.length === 0) {
    budgetTrackerEl.innerHTML =
      '<p class="budget-empty">Set a budget above to track your weekly spending.</p>';
    return;
  }

  active.forEach(cat => {
    const spent    = spend[cat];
    const limit    = budgets[cat];
    const isOver   = spent > limit;
    const pct      = Math.min((spent / limit) * 100, 100).toFixed(1);
    const barColor = isOver
      ? '#ef4444'
      : pct >= 80 ? '#f59e0b' : '#10b981';

    const row = document.createElement('div');
    row.className = 'tracker-row';
    row.innerHTML = `
      <div class="tracker-header">
        <span class="tracker-cat">
          <span class="budget-dot dot-${cat}"></span>
          ${escapeHtml(cat)}
        </span>
        <span class="tracker-amounts ${isOver ? 'over' : ''}">
          ${formatRupiah(spent)} / ${formatRupiah(limit)}
          ${isOver ? '<span class="tracker-over-badge">Over budget!</span>' : ''}
        </span>
      </div>
      <div class="tracker-bar-wrap">
        <div class="tracker-bar" style="width:${pct}%; background-color:${barColor}"></div>
      </div>
    `;
    budgetTrackerEl.appendChild(row);
  });
}

// Live listeners for budget inputs: format → parse → save → re-render
CATEGORIES.forEach(cat => {
  budgetInputs[cat].addEventListener('input', () => {
    const val      = parseFormatted(budgetInputs[cat].value);
    budgets[cat]   = (!budgetInputs[cat].value || isNaN(val) || val <= 0) ? 0 : val;
    saveBudgets();
    renderBudgetTracker();
    renderTransactionList();
  });
});


/* ================================================
   9. RENDER TRANSACTION LIST
   ================================================ */

function getSortedTransactions() {
  const copy = [...transactions];

  switch (currentSort) {
    case 'newest':      return copy.sort((a, b) => new Date(b.date) - new Date(a.date));
    case 'oldest':      return copy.sort((a, b) => new Date(a.date) - new Date(b.date));
    case 'amount-high': return copy.sort((a, b) => b.amount - a.amount);
    case 'amount-low':  return copy.sort((a, b) => a.amount - b.amount);
    case 'category':    return copy.sort((a, b) => a.category.localeCompare(b.category));
    default:            return copy;
  }
}

function renderTransactionList() {
  transactionListEl.innerHTML = '';

  const sorted = getSortedTransactions();

  if (sorted.length === 0) {
    transactionListEl.appendChild(emptyStateEl);
    return;
  }

  // Highlight all transactions in a category that is over its weekly budget
  const overBudget = overBudgetCategories();

  sorted.forEach(t => {
    const li = document.createElement('li');
    li.classList.add('transaction-item');
    li.dataset.id = t.id;

    if (overBudget.has(t.category)) {
      li.classList.add('over-limit');
    }

    li.innerHTML = `
      <span class="item-category-dot dot-${t.category}"></span>
      <div class="item-info">
        <div class="item-name">${escapeHtml(t.name)}</div>
        <div class="item-sub">
          <span class="item-badge badge-${t.category}">${escapeHtml(t.category)}</span>
          <span class="item-amount">${formatRupiah(t.amount)}</span>
        </div>
      </div>
      <button class="btn-delete" data-id="${t.id}" aria-label="Delete ${escapeHtml(t.name)}">Delete</button>
    `;

    transactionListEl.appendChild(li);
  });
}

// Escape user input before inserting into innerHTML to prevent XSS
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


/* ================================================
   10. DELETE TRANSACTION
   ================================================ */
transactionListEl.addEventListener('click', (event) => {
  const btn = event.target.closest('.btn-delete');
  if (!btn) return;

  transactions = transactions.filter(t => t.id !== btn.dataset.id);
  saveTransactions();
  renderAll();
});


/* ================================================
   11. UPDATE BALANCE
   ================================================ */
function updateBalance() {
  const total = transactions.reduce((sum, t) => sum + t.amount, 0);
  totalBalanceEl.textContent = formatRupiah(total);
}


/* ================================================
   12. CHART (Chart.js pie chart)
   ================================================ */
function updateChart() {
  const totals = {};
  transactions.forEach(t => {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  });

  const labels  = Object.keys(totals);
  const amounts = Object.values(totals);

  if (labels.length === 0) {
    chartCanvas.classList.add('hidden');
    chartEmptyEl.classList.remove('hidden');
    if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
    return;
  }

  chartCanvas.classList.remove('hidden');
  chartEmptyEl.classList.add('hidden');

  const colors = labels.map(l => CATEGORY_COLORS[l] || '#94a3b8');

  if (chartInstance) { chartInstance.destroy(); }

  chartInstance = new Chart(chartCanvas, {
    type: 'pie',
    data: {
      labels,
      datasets: [{
        data:            amounts,
        backgroundColor: colors,
        borderColor:     colors.map(c => c + 'cc'),
        borderWidth:     2,
        hoverOffset:     8,
      }],
    },
    options: {
      responsive:          true,
      maintainAspectRatio: false,   // let the CSS square box control the shape
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            padding: 14,
            font:    { size: 12 },
            color: getComputedStyle(document.body)
                     .getPropertyValue('--text-primary').trim() || '#1a1a2e',
          },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
              const pct   = ((ctx.parsed / total) * 100).toFixed(1);
              return ` ${formatRupiah(ctx.parsed)}  (${pct}%)`;
            },
          },
        },
      },
    },
  });
}


/* ================================================
   13. SORT  (Optional Challenge)
   ================================================ */
sortSelect.addEventListener('change', () => {
  currentSort = sortSelect.value;
  renderTransactionList();
});


/* ================================================
   14. RENDER ALL
   ================================================ */
function renderAll() {
  renderTransactionList();
  renderBudgetTracker();
  updateBalance();
  updateChart();
}


/* ================================================
   15. INITIALISATION
   ================================================ */
function init() {
  loadTransactions();
  loadBudgets();

  // Attach thousand-separator formatter to the amount field and all budget fields
  attachFormatter(amountInput);
  CATEGORIES.forEach(cat => attachFormatter(budgetInputs[cat]));

  // Pre-fill budget inputs with saved values, formatted with dots
  CATEGORIES.forEach(cat => {
    if (budgets[cat] > 0) {
      budgetInputs[cat].value = formatWithDots(String(budgets[cat]));
    }
  });

  // Restore dark/light preference
  const savedDark = JSON.parse(localStorage.getItem(STORAGE_KEYS.darkMode));
  applyTheme(savedDark === true);

  renderAll();
}

init();
