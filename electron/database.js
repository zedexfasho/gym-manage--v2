const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const CryptoJS = require('crypto-js');

let db = null;

function getDbPath() {
  const isDev = !require('electron').app.isPackaged;
  if (isDev) {
    return path.join(__dirname, '..', 'gym.db');
  }
  return path.join(process.resourcesPath, 'gym.db');
}

function initDatabase() {
  try {
    const dbPath = getDbPath();
    console.log('[DB] Initializing database at:', dbPath);
    
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    
    createTables();
    seedDefaultData();
    
    console.log('[DB] Database initialized successfully');
    return true;
  } catch (error) {
    console.error('[DB] Initialization error:', error);
    throw error;
  }
}

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS client_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      duration_days INTEGER DEFAULT 30,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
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
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      method TEXT NOT NULL,
      source TEXT NOT NULL,
      description TEXT,
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      user_name TEXT DEFAULT 'admin'
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      quantity INTEGER DEFAULT 0,
      min_quantity INTEGER DEFAULT 5,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS product_sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER,
      product_name TEXT,
      quantity INTEGER NOT NULL,
      total_price REAL NOT NULL,
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      user_name TEXT DEFAULT 'admin',
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS historique_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      description TEXT NOT NULL,
      user_name TEXT DEFAULT 'admin',
      date_heure TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS license (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      key_hash TEXT NOT NULL,
      valid INTEGER DEFAULT 0,
      activation_date TEXT
    )
  `);

  console.log('[DB] Tables created successfully');
}

function seedDefaultData() {
  const clientTypesCount = db.prepare('SELECT COUNT(*) as count FROM client_types').get();
  
  if (clientTypesCount.count === 0) {
    const insert = db.prepare('INSERT INTO client_types (name, price, duration_days) VALUES (?, ?, ?)');
    insert.run('Mensuel', 5000, 30);
    insert.run('Trimestriel', 14000, 90);
    insert.run('Annuel', 50000, 365);
    console.log('[DB] Default client types seeded');
  }

  const licenseCount = db.prepare('SELECT COUNT(*) as count FROM license').get();
  
  if (licenseCount.count === 0) {
    const defaultKey = 'AMITIE-FITNESS-2024';
    const hash = CryptoJS.SHA256(defaultKey).toString();
    db.prepare('INSERT INTO license (id, key_hash, valid, activation_date) VALUES (1, ?, 1, ?)').run(hash, new Date().toISOString());
    console.log('[DB] Default license seeded');
  }

  const productsCount = db.prepare('SELECT COUNT(*) as count FROM products').get();
  
  if (productsCount.count === 0) {
    const insert = db.prepare('INSERT INTO products (name, price, quantity, min_quantity) VALUES (?, ?, ?, ?)');
    insert.run('Protéine Whey', 2500, 20, 5);
    insert.run('Créatine', 1500, 15, 5);
    insert.run('BCAA', 1800, 12, 5);
    insert.run('Gants de musculation', 1200, 8, 3);
    insert.run('Shaker', 800, 10, 3);
    console.log('[DB] Default products seeded');
  }
}

function updateMemberStatuses() {
  const today = new Date().toISOString().split('T')[0];
  
  const result = db.prepare(`
    UPDATE members 
    SET status = CASE 
      WHEN subscription_end IS NULL THEN 'en_attente'
      WHEN subscription_end >= ? THEN 'actif'
      ELSE 'expire'
    END
    WHERE status != 'en_attente'
  `).run(today);
  
  console.log('[DB] Member statuses updated:', result.changes, 'rows affected');
}

function getMembers() {
  updateMemberStatuses();
  return db.prepare(`
    SELECT m.*, ct.name as client_type_name, ct.price as client_type_price
    FROM members m
    LEFT JOIN client_types ct ON m.client_type_id = ct.id
    ORDER BY m.created_at DESC
  `).all();
}

function addMember(data) {
  const { name, phone, email, client_type_id, subscription_start, subscription_end, status } = data;
  
  const result = db.prepare(`
    INSERT INTO members (name, phone, email, client_type_id, subscription_start, subscription_end, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(name, phone || null, email || null, client_type_id || null, subscription_start || null, subscription_end || null, status || 'en_attente');
  
  logAction('ajout_membre', `Nouveau membre ajouté: ${name}`);
  
  return { id: result.lastInsertRowid, ...data };
}

function updateMember(id, data) {
  const { name, phone, email, client_type_id, subscription_start, subscription_end, status } = data;
  
  db.prepare(`
    UPDATE members 
    SET name = ?, phone = ?, email = ?, client_type_id = ?, 
        subscription_start = ?, subscription_end = ?, status = ?
    WHERE id = ?
  `).run(name, phone, email, client_type_id, subscription_start, subscription_end, status, id);
  
  logAction('modification_membre', `Membre modifié: ${name} (ID: ${id})`);
  
  return { id, ...data };
}

function deleteMember(id) {
  const member = db.prepare('SELECT name FROM members WHERE id = ?').get(id);
  
  db.prepare('DELETE FROM members WHERE id = ?').run(id);
  
  if (member) {
    logAction('suppression_membre', `Membre supprimé: ${member.name} (ID: ${id})`);
  }
  
  return { success: true };
}

function getClientTypes() {
  return db.prepare('SELECT * FROM client_types ORDER BY price ASC').all();
}

function addClientType(data) {
  const { name, price, duration_days } = data;
  
  const result = db.prepare(`
    INSERT INTO client_types (name, price, duration_days)
    VALUES (?, ?, ?)
  `).run(name, price, duration_days || 30);
  
  logAction('ajout_type', `Nouveau type de client ajouté: ${name} - ${price} Ariary`);
  
  return { id: result.lastInsertRowid, ...data };
}

function updateClientType(id, data) {
  const { name, price, duration_days } = data;
  
  db.prepare(`
    UPDATE client_types 
    SET name = ?, price = ?, duration_days = ?
    WHERE id = ?
  `).run(name, price, duration_days, id);
  
  logAction('modification_type', `Type de client modifié: ${name} (ID: ${id})`);
  
  return { id, ...data };
}

function addPayment(data) {
  const { type, amount, method, source, description, user_name } = data;
  
  const result = db.prepare(`
    INSERT INTO transactions (type, amount, method, source, description, user_name)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(type, amount, method, source, description || null, user_name || 'admin');
  
  let action = source === 'abonnement' ? 'paiement_abonnement' : 'transaction_caisse';
  let desc = `${type === 'entree' ? 'Entrée' : 'Dépense'} de ${amount} Ariary - ${source}`;
  if (description) desc += ` - ${description}`;
  
  logAction(action, desc);
  
  return { id: result.lastInsertRowid, ...data };
}

function getTransactions() {
  return db.prepare(`
    SELECT * FROM transactions 
    ORDER BY date DESC
  `).all();
}

function getBalance() {
  const entrees = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'entree'").get();
  const depenses = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'depense'").get();
  
  return {
    entrees: entrees.total,
    depenses: depenses.total,
    balance: entrees.total - depenses.total
  };
}

function getProducts() {
  return db.prepare('SELECT * FROM products ORDER BY name ASC').all();
}

function addProduct(data) {
  const { name, price, quantity, min_quantity } = data;
  
  const result = db.prepare(`
    INSERT INTO products (name, price, quantity, min_quantity)
    VALUES (?, ?, ?, ?)
  `).run(name, price, quantity || 0, min_quantity || 5);
  
  logAction('ajout_produit', `Nouveau produit ajouté: ${name}`);
  
  return { id: result.lastInsertRowid, ...data };
}

function updateProduct(id, data) {
  const { name, price, quantity, min_quantity } = data;
  
  db.prepare(`
    UPDATE products 
    SET name = ?, price = ?, quantity = ?, min_quantity = ?
    WHERE id = ?
  `).run(name, price, quantity, min_quantity, id);
  
  logAction('modification_produit', `Produit modifié: ${name} (ID: ${id})`);
  
  return { id, ...data };
}

function sellProduct(data) {
  const { product_id, product_name, quantity, total_price, user_name } = data;
  
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
  
  if (!product) {
    throw new Error('Produit non trouvé');
  }
  
  if (product.quantity < quantity) {
    throw new Error('Stock insuffisant');
  }
  
  db.prepare('UPDATE products SET quantity = quantity - ? WHERE id = ?').run(quantity, product_id);
  
  const result = db.prepare(`
    INSERT INTO product_sales (product_id, product_name, quantity, total_price, user_name)
    VALUES (?, ?, ?, ?, ?)
  `).run(product_id, product_name, quantity, total_price, user_name || 'admin');
  
  db.prepare(`
    INSERT INTO transactions (type, amount, method, source, description, user_name)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('entree', total_price, 'especes', 'vente', `Vente: ${product_name} x${quantity}`, user_name || 'admin');
  
  logAction('vente_produit', `Vente: ${product_name} x${quantity} - ${total_price} Ariary`);
  
  return { id: result.lastInsertRowid, ...data };
}

function getDashboardStats() {
  const today = new Date().toISOString().split('T')[0];
  const monthStart = today.substring(0, 7) + '-01';
  
  const activeMembers = db.prepare("SELECT COUNT(*) as count FROM members WHERE status = 'actif'").get();
  const expiredMembers = db.prepare("SELECT COUNT(*) as count FROM members WHERE status = 'expire'").get();
  const pendingMembers = db.prepare("SELECT COUNT(*) as count FROM members WHERE status = 'en_attente'").get();
  
  const monthlyRevenue = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total 
    FROM transactions 
    WHERE type = 'entree' AND date >= ?
  `).get(monthStart);
  
  const balance = getBalance();
  const lowStock = db.prepare('SELECT * FROM products WHERE quantity < min_quantity').all();
  
  const topProduct = db.prepare(`
    SELECT product_name, SUM(quantity) as total_qty, SUM(total_price) as total
    FROM product_sales 
    WHERE date >= ?
    GROUP BY product_id
    ORDER BY total_qty DESC
    LIMIT 1
  `).get(monthStart);
  
  const monthlyData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const month = d.toISOString().substring(0, 7);
    const monthStartDate = month + '-01';
    const monthEndDate = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
    
    const revenue = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM transactions
      WHERE type = 'entree' AND date >= ? AND date <= ?
    `).get(monthStartDate, monthEndDate);
    
    monthlyData.push({
      month: month,
      revenue: revenue.total
    });
  }
  
  return {
    activeMembers: activeMembers.count,
    expiredMembers: expiredMembers.count,
    pendingMembers: pendingMembers.count,
    monthlyRevenue: monthlyRevenue.total,
    balance: balance.balance,
    lowStock: lowStock,
    topProduct: topProduct,
    monthlyData: monthlyData
  };
}

function getHistory(limit = 50) {
  return db.prepare(`
    SELECT * FROM historique_actions 
    ORDER BY date_heure DESC 
    LIMIT ?
  `).all(limit);
}

function logAction(action, description, user_name = 'admin') {
  try {
    db.prepare(`
      INSERT INTO historique_actions (action, description, user_name)
      VALUES (?, ?, ?)
    `).run(action, description, user_name);
  } catch (error) {
    console.error('[DB] Error logging action:', error);
  }
}

function checkLicense() {
  const license = db.prepare('SELECT * FROM license WHERE id = 1').get();
  return license ? { valid: license.valid === 1 } : { valid: false };
}

function activateLicense(key) {
  const keyHash = CryptoJS.SHA256(key).toString();
  
  const existing = db.prepare('SELECT * FROM license WHERE id = 1').get();
  
  if (existing && existing.key_hash === keyHash) {
    db.prepare('UPDATE license SET valid = 1, activation_date = ? WHERE id = 1').run(new Date().toISOString());
    logAction('activation_licence', 'Licence activée avec succès');
    return { success: true };
  }
  
  return { success: false, message: 'Clé de licence invalide' };
}

function createBackup() {
  try {
    const dbPath = getDbPath();
    const backupDir = path.join(__dirname, '..', 'backups');
    
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, '_');
    const backupPath = path.join(backupDir, `backup_${dateStr}.db`);
    
    fs.copyFileSync(dbPath, backupPath);
    console.log('[DB] Backup created:', backupPath);
    
    const backups = fs.readdirSync(backupDir)
      .filter(f => f.startsWith('backup_') && f.endsWith('.db'))
      .sort()
      .reverse();
    
    if (backups.length > 30) {
      backups.slice(30).forEach(f => {
        fs.unlinkSync(path.join(backupDir, f));
      });
    }
    
    return true;
  } catch (error) {
    console.error('[DB] Backup error:', error);
    return false;
  }
}

function closeDatabase() {
  if (db) {
    db.close();
    console.log('[DB] Database closed');
  }
}

module.exports = {
  initDatabase,
  closeDatabase,
  createBackup,
  getMembers,
  addMember,
  updateMember,
  deleteMember,
  getClientTypes,
  addClientType,
  updateClientType,
  addPayment,
  getTransactions,
  getBalance,
  getProducts,
  addProduct,
  updateProduct,
  sellProduct,
  getDashboardStats,
  getHistory,
  logAction,
  checkLicense,
  activateLicense
};

