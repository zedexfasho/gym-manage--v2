import React, { useState } from 'react';

const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'members', label: 'Membres', icon: '👥' },
  { id: 'caisse', label: 'Caisse', icon: '💰' },
  { id: 'stock', label: 'Stock', icon: '📦' },
  { id: 'settings', label: 'Paramètres', icon: '⚙️' },
];

function Sidebar({ setPage }) {
  const [collapsed, setCollapsed] = useState(false);
  const [activePage, setActivePage] = useState('dashboard');

  const handleClick = (pageId) => {
    setActivePage(pageId);
    if (setPage) {
      setPage(pageId);
    }
  };

  return (
    <aside
      className={`fixed left-0 top-0 h-full bg-slate-800 border-r border-slate-600 transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="flex flex-col h-full">
        <div className="p-4 border-b border-slate-600">
          <h1 className={`text-xl font-bold text-emerald-600 ${collapsed ? 'text-center' : ''}`}>
            {collapsed ? 'AF' : 'Amitié Fitness'}
          </h1>
        </div>

        <nav className="flex-1 py-4">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleClick(item.id)}
              className={`flex items-center w-full px-4 py-3 mx-0 rounded-lg transition-colors ${
                activePage === item.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:bg-slate-700 hover:text-white'
              } ${collapsed ? 'justify-center' : ''}`}
            >
              <span className="text-xl">{item.icon}</span>
              {!collapsed && <span className="ml-3">{item.label}</span>}
            </button>
          ))}
        </nav>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-4 border-t border-slate-600 text-slate-400 hover:text-white transition-colors"
        >
          {collapsed ? '→' : '←'}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;

