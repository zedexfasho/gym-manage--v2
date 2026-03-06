# Amitié Fitness - Desktop Application Specification

## 1. Project Overview

**Project Name:** Amitié Fitness  
**Type:** Desktop Application (Electron + React)  
**Core Functionality:** Complete gym management system with member subscriptions, cash register, inventory, and license protection  
**Target Users:** Gym owners and staff

## 2. Technical Stack

- **Framework:** Electron 28+
- **Frontend:** React 18 + Vite
- **Styling:** Tailwind CSS 3.4
- **Database:** SQLite via better-sqlite3
- **Build Tool:** electron-builder

## 3. Architecture

```
amitie-fitness/
├── electron/
│   ├── main.js          # Main process
│   ├── preload.js       # Secure bridge
│   ├── database.js      # SQLite operations
│   ├── license.js       # License validation
│   └── security.js      # Security configurations
├── src/
│   ├── components/      # Reusable UI components
│   ├── pages/           # Application pages
│   ├── services/        # Business logic
│   ├── hooks/           # Custom React hooks
│   ├── App.jsx          # Root component
│   ├── main.jsx         # Entry point
│   └── index.css        # Tailwind imports
├── assets/              # Images, icons
├── backups/             # Database backups
├── gym.db              # SQLite database
└── package.json        # Dependencies
```

## 4. UI/UX Specification

### 4.1 Color Palette (Dark Mode Pro)
- **Background Primary:** slate-900 (#0f172a)
- **Background Secondary:** slate-800 (#1e293b)
- **Cards:** slate-700 (#334155)
- **Primary Buttons:** emerald-600 (#059669)
- **Danger/Alerts:** red-500 (#ef4444)
- **Warning:** amber-500 (#f59e0b)
- **Success:** emerald-500 (#10b981)
- **Text Primary:** white (#ffffff)
- **Text Secondary:** slate-400 (#94a3b8)
- **Border:** slate-600 (#475569)

### 4.2 Layout
- **Sidebar:** Fixed left, 64px collapsed / 240px expanded
- **Main Content:** Fluid, responsive
- **Header:** Fixed top with title and user info

### 4.3 Pages
1. **Dashboard** - Stats overview, monthly chart
2. **Members** - Member list, add/edit/delete
3. **Cash Register** - Transactions, balance calculation
4. **Inventory** - Products, stock management
5. **Settings** - Prices, configuration
6. **License** - Activation screen

## 5. Database Schema

### 5.1 Tables

```sql
-- Member types with prices
CREATE TABLE client_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    duration_days INTEGER DEFAULT 30
);

-- Members
CREATE TABLE members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    client_type_id INTEGER,
    subscription_start TEXT,
    subscription_end TEXT,
    status TEXT DEFAULT 'en_attente',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_type_id) REFERENCES client_types(id)
);

-- Cash transactions
CREATE TABLE transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL, -- 'entree' or 'depense'
    amount REAL NOT NULL,
    method TEXT NOT NULL, -- 'especes', 'carte'
    source TEXT NOT NULL, -- 'abonnement', 'vente', 'autre'
    description TEXT,
    date TEXT DEFAULT CURRENT_TIMESTAMP,
    user_name TEXT DEFAULT 'admin'
);

-- Products
CREATE TABLE products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    quantity INTEGER DEFAULT 0,
    min_quantity INTEGER DEFAULT 5,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Product sales
CREATE TABLE product_sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER,
    quantity INTEGER NOT NULL,
    total_price REAL NOT NULL,
    date TEXT DEFAULT CURRENT_TIMESTAMP,
    user_name TEXT DEFAULT 'admin',
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Action history (audit log)
CREATE TABLE historique_actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    description TEXT NOT NULL,
    user_name TEXT DEFAULT 'admin',
    date_heure TEXT DEFAULT CURRENT_TIMESTAMP
);

-- License
CREATE TABLE license (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    key_hash TEXT NOT NULL,
    valid INTEGER DEFAULT 0,
    activation_date TEXT
);
```

## 6. Business Rules

### 6.1 Member Status Logic
- On app startup, recalculate ALL member statuses:
  - If `subscription_end >= today` → status = 'actif'
  - If `subscription_end < today` → status = 'expire'
  - New members default to 'en_attente'
- Status is NEVER manual - always calculated

### 6.2 Subscription Payment
- Read price from `client_types` table (never hardcoded)
- On payment: set `subscription_end = today + 30 days`
- Log action in `historique_actions`

### 6.3 Cash Register
- Balance = SUM(entrees) - SUM(depenses)
- No direct balance modification allowed
- Every transaction logged with: amount, method, source, date, user

### 6.4 Inventory
- Stock cannot go negative
- On sale: decrement quantity, add transaction, record sale
- If quantity < 5: show red warning indicator

### 6.5 History Logging
All critical actions logged:
- Member add/delete/update
- Payment received
- Product sale
- Price change
- Cancellation

## 7. Security

### 7.1 Electron Security
```javascript
// Main process
webPreferences: {
    contextIsolation: true,
    nodeIntegration: false,
    preload: path.join(__dirname, 'preload.js')
}
```

### 7.2 Preload API (Only expose)
```javascript
// Members
getMembers, addMember, updateMember, deleteMember

// Payments
addPayment, getTransactions, getBalance

// Products
getProducts, addProduct, updateProduct, sellProduct

// Dashboard
getDashboardStats

// Settings
getClientTypes, addClientType, updateClientType

// License
checkLicense, activateLicense

// History
getHistory
```

## 8. License System

- On first launch: show activation screen
- License key stored as SHA-256 hash in database
- Validation on every app start
- Default key for demo: `AMITIE-FITNESS-2024`

## 9. Backup System

- On app close: copy gym.db to backups/
- Filename format: `backup_YYYY_MM_DD.db`
- Keep only last 30 backups

## 10. Acceptance Criteria

- [ ] App launches without errors
- [ ] License activation works
- [ ] Dashboard shows correct stats
- [ ] Can add/edit/delete members
- [ ] Subscription auto-expires
- [ ] Cash register calculates correctly
- [ ] Inventory decrements on sale
- [ ] Low stock warning shows red
- [ ] All actions logged in history
- [ ] Backup created on close
- [ ] Context isolation enabled
- [ ] Production build generates EXE

