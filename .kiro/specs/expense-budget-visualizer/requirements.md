# Requirements Document

## Introduction

The Expense & Budget Visualizer is a mobile-friendly, single-page web application that helps users track daily spending. It runs entirely in the browser using HTML, CSS, and Vanilla JavaScript with data persisted via the browser's Local Storage API — no backend required. Users can log transactions with a name, amount, and category; view a running total balance; browse a scrollable transaction history; and see a pie chart of spending by category. Three optional challenges extend the MVP: a dark/light mode toggle, transaction sorting, and per-category weekly budget tracking with Indonesian Rupiah (Rp) formatting throughout.

---

## Glossary

- **App**: The Expense & Budget Visualizer single-page web application.
- **Transaction**: A single spending record consisting of an item name, an amount (positive integer in Indonesian Rupiah), and a category.
- **Category**: One of three fixed spending categories — Food, Transport, or Fun.
- **Balance**: The sum of all transaction amounts stored in Local Storage, displayed at the top of the App.
- **Local_Storage**: The browser's `localStorage` API, used as the sole persistence layer.
- **Pie_Chart**: A circular chart rendered via Chart.js that shows the spending distribution across categories.
- **Form**: The "Add Transaction" input form containing the Item Name field, Amount field, Category dropdown, and the Add Transaction button.
- **Transaction_List**: The scrollable list of all stored transactions, each showing name, category badge, amount, and a Delete button.
- **Weekly_Budget**: A per-category spending limit (Food, Transport, Fun) set by the user and applied to transactions recorded within the current calendar week (Monday–Sunday).
- **Dark_Mode**: A visual theme with a dark background and light text, toggled by the user and saved to Local_Storage.
- **Sort_Order**: The ordering rule applied to the Transaction_List; one of Newest, Oldest, Amount Low→High, Amount High→Low, or Category A→Z.
- **Rupiah_Format**: A numeric string prefixed with "Rp" and using periods as thousand separators (e.g., Rp 6.000).
- **Validator**: The client-side logic that checks form inputs before a transaction is added.

---

## Requirements

### Requirement 1: Display Total Balance

**User Story:** As a user, I want to see my current total balance at the top of the page, so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE App SHALL display a "TOTAL BALANCE" card at the top of the page showing the sum of all stored transaction amounts formatted in Rupiah_Format (e.g., "Rp 1.500.000").
2. WHEN a Transaction is added, THE App SHALL recalculate and update the Balance display within 300 milliseconds without requiring a page reload.
3. WHEN a Transaction is deleted, THE App SHALL recalculate and update the Balance display within 300 milliseconds without requiring a page reload.
4. WHEN Local_Storage contains no transactions, THE App SHALL display the Balance as "Rp 0".
5. IF Local_Storage is unavailable or throws an error on read during initialization, THEN THE App SHALL display the Balance as "Rp 0" and show a user-visible error message.

---

### Requirement 2: Add Transaction via Form

**User Story:** As a user, I want to add a new spending transaction using a form, so that I can record my daily expenses.

#### Acceptance Criteria

1. THE Form SHALL contain an Item Name text input with placeholder "Write item name", an Amount number input with placeholder "Write amount", a Category dropdown with exactly three options (Food, Transport, Fun), and an "Add Transaction" button.
2. WHEN the Add Transaction button is clicked and the Item Name field is empty or contains only whitespace, THE Validator SHALL prevent submission and display an inline error message adjacent to the Item Name field.
3. WHEN the Add Transaction button is clicked and the Amount field is empty or contains a value that is not a positive integer greater than 0, THE Validator SHALL prevent submission and display an inline error message adjacent to the Amount field.
4. WHEN the Add Transaction button is clicked and no Category option has been selected, THE Validator SHALL prevent submission and display an inline error message adjacent to the Category dropdown.
5. WHEN the Add Transaction button is clicked and all fields are valid, THE App SHALL store the new Transaction as an object with fields (id, name, amount, category, timestamp) in Local_Storage and immediately render it at the top of the Transaction_List.
6. WHEN a Transaction is successfully added, THE Form SHALL reset the Item Name field to empty, the Amount field to empty, and the Category dropdown to its default unselected state.
7. THE App SHALL contain exactly one CSS file located at `css/style.css` and exactly one JavaScript file located at `js/app.js`.

---

### Requirement 3: Transaction List

**User Story:** As a user, I want to browse all my recorded transactions in a scrollable list, so that I can review my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display each Transaction showing the item name in bold, a category badge below the name, the amount formatted in Rupiah_Format in bold, and a Delete button.
2. THE Transaction_List SHALL be scrollable when the number of items exceeds the visible area of the Transaction_List container.
3. WHEN the Delete button for a Transaction is clicked, THE App SHALL remove that Transaction from Local_Storage and re-render the Transaction_List and Balance without a page reload.
4. IF Local_Storage contains no transactions, THEN THE Transaction_List SHALL display a placeholder message indicating that no transactions have been added.
5. WHEN the App is loaded or reloaded, THE Transaction_List SHALL restore and display all Transactions previously saved in Local_Storage in the order they were originally saved.
6. IF a Local_Storage read or write operation throws an error, THEN THE App SHALL display a user-visible error message and leave the Transaction_List in its last known valid state.

---

### Requirement 4: Pie Chart by Category

**User Story:** As a user, I want to see a visual breakdown of my spending by category, so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Pie_Chart SHALL render as a perfect circle using Chart.js and SHALL be positioned beside the Transaction_List in a two-column grid layout on screens wider than 600 px.
2. THE Pie_Chart SHALL display one segment per Category (Food, Transport, Fun) with a distinct color; each segment's arc SHALL be proportional to that category's total amount divided by the sum of all transaction amounts.
3. WHEN a Transaction is added or deleted, THE Pie_Chart SHALL update its data and re-render within 300 milliseconds without a page reload.
4. WHEN Local_Storage contains no transactions, THE Pie_Chart SHALL display a placeholder state indicating no data is available without throwing a JavaScript error.
5. THE Pie_Chart canvas SHALL maintain a 1:1 aspect ratio at all viewport widths to prevent stretching or oval distortion.
6. WHEN a Category has a total amount of zero, THE Pie_Chart SHALL not display a segment for that category.
7. THE Pie_Chart SHALL render a legend showing each category name and its percentage of total spending rounded to one decimal place.

---

### Requirement 5: Data Persistence via Local Storage

**User Story:** As a user, I want my transaction data to persist across browser sessions, so that I do not lose my spending history when I close and reopen the browser.

#### Acceptance Criteria

1. WHEN a Transaction is added, THE App SHALL serialize and write the updated transactions array to Local_Storage under the same fixed key used for all read and write operations; IF the write operation throws an error, THEN THE App SHALL display a user-visible error message indicating the data could not be saved, while preserving the transaction in the in-memory state for the current session.
2. WHEN a Transaction is deleted, THE App SHALL serialize and write the updated transactions array to Local_Storage under the same fixed key used for all read and write operations; IF the write operation throws an error, THEN THE App SHALL display a user-visible error message indicating the data could not be saved, while preserving the deletion in the in-memory state for the current session.
3. WHEN the App initializes, THE App SHALL read the transactions array from Local_Storage and render the Transaction_List, Balance, and Pie_Chart based on the stored data.
4. IF Local_Storage is unavailable or throws an error on read, THEN THE App SHALL display a user-visible error message and render the Transaction_List as empty.
5. IF the value retrieved from Local_Storage during initialization is not a valid transactions array (e.g., malformed or non-array data), THEN THE App SHALL discard the stored value, render the Transaction_List as empty, and display a user-visible error message indicating the stored data could not be loaded.

---

### Requirement 6: Responsive Mobile-Friendly Layout

**User Story:** As a mobile user, I want the app to work and look good on my phone, so that I can track expenses on the go.

#### Acceptance Criteria

1. THE App SHALL use the font stack `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` for all text.
2. IF the viewport width is 600 px or above, THEN THE App SHALL display the Transaction_List and Pie_Chart in a two-column grid.
3. WHEN the viewport width is below 600 px, THE App SHALL stack the Transaction_List above the Pie_Chart in a single-column layout with no horizontal scrollbar.
4. THE App SHALL render all controls visible and operable without horizontal scrolling across viewport widths from 320 px to 2560 px in the current stable release of Chrome, Firefox, Edge, and Safari.
5. THE App SHALL include a `<meta name="viewport" content="width=device-width, initial-scale=1">` tag.

---

### Requirement 7: Dark/Light Mode Toggle

**User Story:** As a user, I want to switch between dark and light visual themes, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. WHILE the active theme is light mode, THE App SHALL display a moon icon on the toggle button in the header.
2. WHILE the active theme is Dark_Mode, THE App SHALL display a sun icon on the toggle button in the header.
3. WHEN the toggle button is clicked, THE App SHALL switch the active theme and update all affected colors (background, text, cards) within 100 milliseconds.
4. WHEN the theme is changed, THE App SHALL save the selected theme preference to Local_Storage as the string "dark" or "light".
5. WHEN the App initializes and Local_Storage contains a valid saved theme value of "dark" or "light", THE App SHALL apply that theme before rendering content.
6. IF no theme preference is stored in Local_Storage, THEN THE App SHALL default to light mode on initialization.
7. IF the value retrieved from Local_Storage for the theme preference is not "dark" or "light", THEN THE App SHALL discard the stored value and default to light mode.
8. WHERE Dark_Mode is active, THE App SHALL apply dark background and light text such that no page section retains light-mode colors.

---

### Requirement 8: Transaction Sort Order

**User Story:** As a user, I want to sort my transaction list by different criteria, so that I can find and review transactions more efficiently.

#### Acceptance Criteria

1. THE App SHALL display a sort dropdown above the Transaction_List with exactly five options: Newest, Oldest, Amount Low→High, Amount High→Low, Category A→Z.
2. WHEN a Sort_Order is selected, THE App SHALL re-render the Transaction_List in the chosen order within 300 milliseconds without adding, removing, or modifying any stored transactions.
3. THE App SHALL default to the "Newest" Sort_Order when no preference is saved.
4. WHEN a Transaction is added or deleted, THE App SHALL preserve the currently selected Sort_Order and re-render the list in that order.
5. WHEN two or more Transactions share the same primary sort key, THE App SHALL use the transaction timestamp descending as the secondary sort criterion.
6. IF the Transaction_List is empty, THE App SHALL display the empty-state placeholder message while keeping the sort dropdown visible and interactive.

---

### Requirement 9: Per-Category Weekly Budget

**User Story:** As a user, I want to set a weekly spending budget per category and see warnings when I exceed it, so that I can stay within my financial limits.

#### Acceptance Criteria

1. THE App SHALL display three numeric input fields labeled Food, Transport, and Fun for entering the respective Weekly_Budget amounts, each with placeholder "0".
2. WHEN a budget input field receives a keystroke, THE App SHALL save all three Weekly_Budget values to Local_Storage immediately after each keystroke.
3. WHEN the App initializes, THE App SHALL read the saved Weekly_Budget values from Local_Storage and populate the three budget input fields.
4. THE App SHALL calculate per-category spending totals using only Transactions whose recorded date falls within the current calendar week (Monday 00:00 to Sunday 23:59, local time).
5. IF per-category weekly spending equals or exceeds the corresponding Weekly_Budget and the Weekly_Budget is greater than 0, THEN THE App SHALL display a distinct visual warning indicator (text label or icon) adjacent to that category name.
6. WHEN a budget input field receives a keystroke that would produce a valid integer between 1 and 999,999,999, THE App SHALL format the displayed value using Indonesian thousand separators (periods) in real time while storing and using the raw unformatted numeric value for all calculations; IF the keystroke is a non-digit character, THEN THE App SHALL discard that keystroke without updating the field.
7. IF a budget input value is cleared or set to 0, THEN THE App SHALL remove any active warning indicator for that category.
8. WHEN per-category weekly spending falls below the corresponding Weekly_Budget threshold (after a deletion), THE App SHALL remove any active warning indicator for that category.

---

### Requirement 10: Amount Formatting

**User Story:** As a user, I want all monetary amounts to display in Indonesian Rupiah format, so that the figures match my local currency conventions.

#### Acceptance Criteria

1. THE App SHALL display all Transaction amounts and the Balance prefixed with "Rp " (including a trailing space) and formatted with Indonesian thousand separators using periods as delimiters (e.g., Rp 6.000, Rp 1.500.000).
2. WHEN a user types an amount into the Amount input field on the Form, THE App SHALL accept a plain positive integer between 1 and 999,999,999 and apply Rupiah_Format only when rendering the value in the Transaction_List and Balance.
3. IF the Amount input contains a non-integer value or a value outside the range 1 to 999,999,999, THEN THE Validator SHALL display an inline error message and prevent the transaction from being added.
4. THE App SHALL not display decimal places for any monetary value.
