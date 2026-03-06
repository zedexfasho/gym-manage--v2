
import React, { useState, useEffect } from 'react';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.getDashboardStats();
        if (result.success) {
          setStats(result.data);
        }
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-MG', {
      style: 'currency',
      currency: 'MGA',
      minimumFractionDigits: 0,
    }).format(price);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Chargement...</div>
      </div>
    );
  }

  const maxRevenue = stats?.monthlyData ? Math.max(...stats.monthlyData.map(m => m.revenue)) : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-600">
          <div className="text-slate-400 text-sm mb-2">Membres actifs</div>
          <div className="text-3xl font-bold text-emerald-500">{stats?.activeMembers || 0}</div>
          <div className="text-slate-400 text-sm mt-2">
            {stats?.expiredMembers || 0} expirés • {stats?.pendingMembers || 0} en attente
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-600">
          <div className="text-slate-400 text-sm mb-2">Revenus du mois</div>
          <div className="text-3xl font-bold text-emerald-500">{formatPrice(stats?.monthlyRevenue || 0)}</div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-600">
          <div className="text-slate-400 text-sm mb-2">Solde caisse</div>
          <div className={`text-3xl font-bold ${(stats?.balance || 0) >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            {formatPrice(stats?.balance || 0)}
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-600">
          <div className="text-slate-400 text-sm mb-2">Produit le plus vendu</div>
          <div className="text-xl font-bold text-white">
            {stats?.topProduct?.product_name || 'N/A'}
          </div>
          {stats?.topProduct && (
            <div className="text-slate-400 text-sm mt-2">
              {stats.topProduct.total_qty} unités • {formatPrice(stats.topProduct.total)}
            </div>
          )}
        </div>
      </div>

      <div className="bg-slate-800 rounded-lg p-6 border border-slate-600">
        <h2 className="text-lg font-semibold mb-4">Revenus mensuels</h2>
        <div className="flex items-end justify-between h-48 gap-2">
          {stats?.monthlyData?.map((item, index) => (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className="w-full bg-emerald-600 rounded-t transition-all duration-300"
                style={{
                  height: maxRevenue > 0 ? `${(item.revenue / maxRevenue) * 100}%` : '0%',
                  minHeight: item.revenue > 0 ? '4px' : '0'
                }}
              />
              <div className="text-slate-400 text-xs mt-2">
                {item.month.substring(5)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {stats?.lowStock && stats.lowStock.length > 0 && (
        <div className="bg-slate-800 rounded-lg p-6 border border-red-500">
          <h2 className="text-lg font-semibold mb-4 text-red-500">Alerte stock bas</h2>
          <div className="space-y-2">
            {stats.lowStock.map((product) => (
              <div key={product.id} className="flex justify-between items-center">
                <span className="text-white">{product.name}</span>
                <span className="text-red-500 font-bold">{product.quantity} restants</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;


