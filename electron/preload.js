const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Members
  getMembers: () => ipcRenderer.invoke('getMembers'),
  addMember: (data) => ipcRenderer.invoke('addMember', data),
  updateMember: (id, data) => ipcRenderer.invoke('updateMember', id, data),
  deleteMember: (id) => ipcRenderer.invoke('deleteMember', id),
  
  // Client Types
  getClientTypes: () => ipcRenderer.invoke('getClientTypes'),
  addClientType: (data) => ipcRenderer.invoke('addClientType', data),
  updateClientType: (id, data) => ipcRenderer.invoke('updateClientType', id, data),
  
  // Payments/Transactions
  addPayment: (data) => ipcRenderer.invoke('addPayment', data),
  getTransactions: () => ipcRenderer.invoke('getTransactions'),
  getBalance: () => ipcRenderer.invoke('getBalance'),
  
  // Products
  getProducts: () => ipcRenderer.invoke('getProducts'),
  addProduct: (data) => ipcRenderer.invoke('addProduct', data),
  updateProduct: (id, data) => ipcRenderer.invoke('updateProduct', id, data),
  sellProduct: (data) => ipcRenderer.invoke('sellProduct', data),
  
  // Dashboard
  getDashboardStats: () => ipcRenderer.invoke('getDashboardStats'),
  
  // History
  getHistory: (limit) => ipcRenderer.invoke('getHistory', limit),
  
  // License
  checkLicense: () => ipcRenderer.invoke('checkLicense'),
  activateLicense: (key) => ipcRenderer.invoke('activateLicense', key)
});

