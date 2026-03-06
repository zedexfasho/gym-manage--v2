
import React, { useState, useEffect } from 'react';

function CashRegister() {
  const [transactions, setTransactions] = useState([]);
  const [balance, setBalance] = useState({ entrees: 0, depenses: 0, balance: 0 });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    type: 'entree',
    amount: '',
    method: 'especes',
    source: 'autre',
    description: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      if (window.api) {
        const [transResult, balanceResult] = await Promise.all([
          window.api.getTransactions(),
          window.api.getBalance()
        ]);

        if (transResult.success) {
          setTransactions(transResult.data);
        }
        if (balanceResult.success) {
          setBalance(balanceResult.data);
        }
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await window.api.addPayment({
        ...formData,
        amount: parseFloat(formData.amount),
        user_name: 'admin'
      });
      setShowModal(false);
      setFormData({
        type: 'entree',
        amount: '',
        method: 'especes',
        source: 'autre',
        description: ''
      });
      loadData();
    } catch (error) {
      console.error('Error adding transaction:', error);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-MG', {
      style: 'currency',
      currency: 'MGA',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString('fr-FR');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-dark-400">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Caisse</h1>
        <button
          onClick={() => setShowModal(true)}
          className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg"
        >
          + Nouvelle transaction
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-dark-800 rounded-lg p-6 border border-dark-600">
          <div className="text-dark-400 text-sm mb-2">Total entrées</div>
          <div className="text-2xl font-bold text-emerald-500">{formatPrice(balance.entrees)}</div>
        </div>
        <div className="bg-dark-800 rounded-lg p-6 border border-dark-600">
          <div className="text-dark-400 text-sm mb-2">Total dépenses</div>
          <div className="text-2xl font-bold text-red-500">{formatPrice(balance.depenses)}</div>
        </div>
        <div className="bg-dark-800 rounded-lg p-6 border border-dark-600">
          <div className="text-dark-400 text-sm mb-2">Solde</div>
          <div className={`text-2xl font-bold ${balance.balance >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            {formatPrice(balance.balance)}
          </div>
        </div>
      </div>

      <div className="bg-dark-800 rounded-lg border border-dark-600 overflow-hidden">
        <table className="w-full">
          <thead className="bg-dark-700">
            <tr>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Date</th>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Type</th>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Montant</th>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Méthode</th>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Source</th>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Description</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-dark-400">
                  Aucune transaction trouvée
                </td>
              </tr>
            ) : (
              transactions.map((trans) => (
                <tr key={trans.id} className="border-t border-dark-600 hover:bg-dark-700">
                  <td className="px-4 py-3 text-dark-400 text-sm">{formatDate(trans.date)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs text-white ${
                      trans.type === 'entree' ? 'bg-emerald-500' : 'bg-red-500'
                    }`}>
                      {trans.type === 'entree' ? 'Entrée' : 'Dépense'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-white font-medium">{formatPrice(trans.amount)}</td>
                  <td className="px-4 py-3 text-dark-400">{trans.method}</td>
                  <td className="px-4 py-3 text-dark-400">{trans.source}</td>
                  <td className="px-4 py-3 text-dark-400">{trans.description || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-dark-800 rounded-lg p-6 w-full max-w-md border border-dark-600">
            <h2 className="text-xl font-bold text-white mb-4">Nouvelle transaction</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-dark-400 text-sm mb-1">Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full"
                >
                  <option value="entree">Entrée</option>
                  <option value="depense">Dépense</option>
                </select>
              </div>
              <div>
                <label className="block text-dark-400 text-sm mb-1">Montant (Ariary)</label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full"
                  required
                  min="0"
                />
              </div>
              <div>
                <label className="block text-dark-400 text-sm mb-1">Méthode</label>
                <select
                  value={formData.method}
                  onChange={(e) => setFormData({ ...formData, method: e.target.value })}
                  className="w-full"
                >
                  <option value="especes">Espèces</option>
                  <option value="carte">Carte</option>
                </select>
              </div>
              <div>
                <label className="block text-dark-400 text-sm mb-1">Source</label>
                <select
                  value={formData.source}
                  onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                  className="w-full"
                >
                  <option value="abonnement">Abonnement</option>
                  <option value="vente">Vente</option>
                  <option value="autre">Autre</option>
                </select>
              </div>
              <div>
                <label className="block text-dark-400 text-sm mb-1">Description</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-dark-600 hover:bg-dark-500 text-white py-2 rounded-lg"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary-600 hover:bg-primary-700 text-white py-2 rounded-lg"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CashRegister;


