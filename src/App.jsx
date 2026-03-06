import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Members from './pages/Members';
import CashRegister from './pages/CashRegister';
import Inventory from './pages/Inventory';
import Settings from './pages/Settings';
import License from './pages/License';

function App() {
  const [page, setPage] = useState('dashboard');
  const [licenseValid, setLicenseValid] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkLicense();
  }, []);

  const checkLicense = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.checkLicense();
        if (result.success) {
          setLicenseValid(result.data.valid);
        } else {
          setLicenseValid(false);
        }
      } else {
        setLicenseValid(true);
      }
    } catch (error) {
      console.error('License check error:', error);
      setLicenseValid(false);
    } finally {
      setLoading(false);
    }
  };

  const handleLicenseActivate = (valid) => {
    setLicenseValid(valid);
  };

  const renderPage = () => {
    switch (page) {
      case 'dashboard':
        return <Dashboard />;
      case 'members':
        return <Members />;
      case 'caisse':
        return <CashRegister />;
      case 'stock':
        return <Inventory />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400 text-xl">Chargement...</div>
      </div>
    );
  }

  if (!licenseValid) {
    return <License onActivate={handleLicenseActivate} />;
  }

  return (
    <div className="flex h-screen bg-slate-900">
      <Sidebar setPage={setPage} />
      <div className="flex-1 ml-64 p-6 overflow-auto">
        {renderPage()}
      </div>
    </div>
  );
}

export default App;

