# Smart Expense Splitter

Smart Expense Splitter is a lightweight web application that helps groups track shared expenses, calculate balances instantly, and generate clear settlement suggestions ("who owes whom").

This project is built using only:
- `HTML`
- `CSS`
- `JavaScript (Vanilla)`

No frameworks or build tools are required.

## Live Demo

- Netlify Deployment: [https://melodic-rabanadas-eb553c.netlify.app/](https://melodic-rabanadas-eb553c.netlify.app/)

## Live Assignment Scope

Implemented as per assignment requirements:
- Create groups and add members
- Add expenses with equal or custom split
- Automatically compute balances in real time
- Show settlement instructions between members
- Clean, responsive UI
- Deployable on Netlify/Vercel

## Features

- **Group Management**
  - Create group
  - Select active group
  - Delete group

- **Member Management**
  - Add members to selected group
  - Duplicate-member validation
  - Remove member (only if not linked to existing expenses)

- **Expense Management**
  - Add expense description, amount, and payer
  - Split methods:
    - Equal split
    - Custom split (manual amount per member)
  - Validations for invalid amount/custom mismatch

- **Balance Engine**
  - Auto-calculates each member's net balance:
    - Positive: member should receive money
    - Negative: member owes money

- **Settlement Simplification**
  - Minimizes transactions using creditor/debtor matching
  - Outputs human-readable settlement lines

- **Persistence**
  - Data is stored in browser `localStorage`
  - Keeps data after page refresh

- **UI/UX**
  - Responsive dashboard layout
  - Dark / Light / Neon themes
  - Improved card, form, list, and status styling

## Tech Stack

- `index.html` - Structure and semantic sections
- `styles.css` - Themes, responsive layout, visual design
- `app.js` - State management, validations, calculations, rendering

## Project Structure

```text
.
├── index.html
├── styles.css
├── app.js
└── README.md
```

## How It Works

1. Create/select a group.
2. Add members in that group.
3. Add an expense:
   - enter description + amount
   - choose payer
   - choose equal/custom split
4. App calculates:
   - balances for all members
   - optimized settlement list
5. Data is automatically saved in `localStorage`.

## Key Validation Rules

- Group name cannot be empty
- Member name cannot be empty or duplicate
- At least 2 members required to split expense
- Expense amount must be `> 0`
- Payer must be a valid member
- Custom split total must match expense amount
- Member cannot be removed if referenced in expenses

## Dry-Run Example

For 4 members, expense `₹10000`, paid by Member 2, equal split:
- Per member share: `₹2500`
- Final balances:
  - Member 1: `-₹2500`
  - Member 2: `+₹7500`
  - Member 3: `-₹2500`
  - Member 4: `-₹2500`
- Settlements:
  - Member 1 owes Member 2 `₹2500`
  - Member 3 owes Member 2 `₹2500`
  - Member 4 owes Member 2 `₹2500`

## Run Locally

Because this is a static app, you can run it directly:

1. Download or clone the repository
2. Open `index.html` in a browser

Optional (recommended) local server:
- VS Code Live Server extension, or
- `python -m http.server` (if Python is installed)

## Deploy on Netlify

1. Push project to a public GitHub repository
2. Go to Netlify -> **Add new site** -> **Import an existing project**
3. Connect the GitHub repository
4. Build settings:
   - **Build command:** *(leave empty)*
   - **Publish directory:** `.`
5. Click **Deploy site**

## Future Enhancements

- Export/import data as JSON
- Expense categories and monthly analytics
- Search/filter expenses
- Edit existing expense entries
- Optional AI-based expense categorization from description

## Author Notes

This codebase is intentionally modular and readable to match internship evaluation criteria around:
- feature completion
- code quality
- scalability/readability
- user experience
