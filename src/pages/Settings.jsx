
import React, { useState, useEffect } from 'react';

function Settings() {
  const [clientTypes, setClientTypes] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    duration_days: '30'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      if (window.api) {
        const [typesResult, historyResult] = await Promise.all([
          window.api.getClientTypes(),
          window.api.getHistory(50)
        ]);

        if (typesResult.success) {
          setClientTypes(typesResult.data);
        }
        if (historyResult.success) {
          setHistory(historyResult.data);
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
      if (editingType) {
        await window.api.updateClientType(editingType.id, {
          ...formData,
          price: parseFloat(formData.price),
          duration_days: parseInt(formData.duration_days)
        });
      } else {
        await window.api.addClientType({
          ...formData,
          price: parseFloat(formData.price),
          duration_days: parseInt(formData.duration_days)
        });
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving client type:', error);
    }
  };

  const handleEdit = (type) => {
    setEditingType(type);
    setFormData({
      name: type.name,
      price: type.price.toString(),
      duration_days: type.duration_days.toString()
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setEditingType(null);
    setFormData({
      name: '',
      price: '',
      duration_days: '30'
    });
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

  const getActionLabel = (action) => {
    const labels = {
      'ajout_membre': 'Ajout membre',
      'modification_membre': 'Modification membre',
      'suppression_membre': 'Suppression membre',
      'paiement_abonnement': 'Paiement abonnement',
      'transaction_caisse': 'Transaction caisse',
      'vente_produit': 'Vente produit',
      'ajout_produit': 'Ajout produit',
      'modification_produit': 'Modification produit',
      'ajout_type': 'Ajout type client',
      'modification_type': 'Modification type client',
      'activation_licence': 'Activation licence'
    };
    return labels[action] || action;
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
      <h1 className="text-2xl font-bold text-white">Paramètres</h1>

      <div className="bg-dark-800 rounded-lg border border-dark-600 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-white">Types de clients</h2>
          <button
            onClick={() => { resetForm(); setShowModal(true); }}
            className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            + Nouveau type
          </button>
        </div>

        <div className="space-y-3">
          {clientTypes.map((type) => (
            <div key={type.id} className="flex justify-between items-center bg-dark-700 p-4 rounded-lg">
              <div>
                <div className="text-white font-medium">{type.name}</div>
                <div className="text-dark-400 text-sm">
                  {formatPrice(type.price)} • {type.duration_days} jours
                </div>
              </div>
              <button
                onClick={() => handleEdit(type)}
                className="text-primary-500 hover:text-primary-400 text-sm"
              >
                Modifier
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-dark-800 rounded-lg border border-dark-600 p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Historique des actions</h2>

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {history.length === 0 ? (
            <div className="text-dark-400 text-center py-4">Aucune action enregistrée</div>
          ) : (
            history.map((item) => (
              <div key={item.id} className="flex justify-between items-start bg-dark-700 p-3 rounded-lg">
                <div>
                  <div className="text-white text-sm">{getActionLabel(item.action)}</div>
                  <div className="text-dark-400 text-xs">{item.description}</div>
                </div>
                <div className="text-dark-400 text-xs text-right">
                  <div>{item.user_name}</div>
                  <div>{formatDate(item.date_heure)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-dark-800 rounded-lg p-6 w-full max-w-md border border-dark-600">
            <h2 className="text-xl font-bold text-white mb-4">
              {editingType ? 'Modifier le type' : 'Nouveau type de client'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-dark-400 text-sm mb-1">Nom</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-dark-400 text-sm mb-1">Prix (Ariary)</label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full"
                  required
                  min="0"
                />
              </div>
              <div>
                <label className="block text-dark-400 text-sm mb-1">Durée (jours)</label>
                <input
                  type="number"
                  value={formData.duration_days}
                  onChange={(e) => setFormData({ ...formData, duration_days: e.target.value })}
                  className="w-full"
                  required
                  min="1"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm(); }}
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

export default Settings;


