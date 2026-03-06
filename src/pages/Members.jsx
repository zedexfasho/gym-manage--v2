import React, { useState, useEffect } from 'react';

function Members() {
  const [members, setMembers] = useState([]);
  const [clientTypes, setClientTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    client_type_id: '',
    subscription_start: '',
    subscription_end: '',
    status: 'en_attente'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      if (window.electronAPI) {
        const [membersResult, typesResult] = await Promise.all([
          window.electronAPI.getMembers(),
          window.electronAPI.getClientTypes()
        ]);
        
        if (membersResult.success) {
          setMembers(membersResult.data);
        }
        if (typesResult.success) {
          setClientTypes(typesResult.data);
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
      if (editingMember) {
        await window.api.updateMember(editingMember.id, formData);
      } else {
        await window.api.addMember(formData);
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving member:', error);
    }
  };

  const handleEdit = (member) => {
    setEditingMember(member);
    setFormData({
      name: member.name,
      phone: member.phone || '',
      email: member.email || '',
      client_type_id: member.client_type_id || '',
      subscription_start: member.subscription_start || '',
      subscription_end: member.subscription_end || '',
      status: member.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce membre?')) {
      try {
        await window.api.deleteMember(id);
        loadData();
      } catch (error) {
        console.error('Error deleting member:', error);
      }
    }
  };

  const handlePayment = async (member) => {
    if (!member.client_type_id) {
      alert('Veuillez sélectionner un type de client');
      return;
    }

    const clientType = clientTypes.find(ct => ct.id === member.client_type_id);
    if (!clientType) return;

    const today = new Date().toISOString().split('T')[0];
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + clientType.duration_days);
    const subscriptionEnd = endDate.toISOString().split('T')[0];

    try {
      await window.api.addPayment({
        type: 'entree',
        amount: clientType.price,
        method: 'especes',
        source: 'abonnement',
        description: `Abonnement ${clientType.name}`,
        user_name: 'admin'
      });

      await window.api.updateMember(member.id, {
        ...member,
        subscription_start: today,
        subscription_end: subscriptionEnd,
        status: 'actif'
      });

      loadData();
    } catch (error) {
      console.error('Error processing payment:', error);
    }
  };

  const resetForm = () => {
    setEditingMember(null);
    setFormData({
      name: '',
      phone: '',
      email: '',
      client_type_id: '',
      subscription_start: '',
      subscription_end: '',
      status: 'en_attente'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'actif': return 'bg-emerald-500';
      case 'expire': return 'bg-red-500';
      case 'en_attente': return 'bg-amber-500';
      default: return 'bg-gray-500';
    }
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('fr-FR');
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
        <h1 className="text-2xl font-bold text-white">Membres</h1>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg"
        >
          + Nouveau membre
        </button>
      </div>

      <div className="bg-dark-800 rounded-lg border border-dark-600 overflow-hidden">
        <table className="w-full">
          <thead className="bg-dark-700">
            <tr>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Nom</th>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Téléphone</th>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Type</th>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Expiration</th>
              <th className="px-4 py-3 text-left text-dark-400 font-medium">Statut</th>
              <th className="px-4 py-3 text-right text-dark-400 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-dark-400">
                  Aucun membre trouvé
                </td>
              </tr>
            ) : (
              members.map((member) => (
                <tr key={member.id} className="border-t border-dark-600 hover:bg-dark-700">
                  <td className="px-4 py-3 text-white">{member.name}</td>
                  <td className="px-4 py-3 text-dark-400">{member.phone || '-'}</td>
                  <td className="px-4 py-3 text-dark-400">{member.client_type_name || '-'}</td>
                  <td className="px-4 py-3 text-dark-400">{formatDate(member.subscription_end)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs text-white ${getStatusColor(member.status)}`}>
                      {member.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => handlePayment(member)}
                      className="text-primary-500 hover:text-primary-400 text-sm"
                      disabled={member.status === 'actif'}
                    >
                      Payer
                    </button>
                    <button
                      onClick={() => handleEdit(member)}
                      className="text-blue-500 hover:text-blue-400 text-sm"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={() => handleDelete(member.id)}
                      className="text-red-500 hover:text-red-400 text-sm"
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-dark-800 rounded-lg p-6 w-full max-w-md border border-dark-600">
            <h2 className="text-xl font-bold text-white mb-4">
              {editingMember ? 'Modifier le membre' : 'Nouveau membre'}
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
                <label className="block text-dark-400 text-sm mb-1">Téléphone</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-dark-400 text-sm mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-dark-400 text-sm mb-1">Type de client</label>
                <select
                  value={formData.client_type_id}
                  onChange={(e) => setFormData({ ...formData, client_type_id: e.target.value })}
                  className="w-full"
                >
                  <option value="">Sélectionner...</option>
                  {clientTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name} - {type.price} Ariary
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-dark-400 text-sm mb-1">Date début</label>
                  <input
                    type="date"
                    value={formData.subscription_start}
                    onChange={(e) => setFormData({ ...formData, subscription_start: e.target.value })}
                    className="w-full"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-dark-400 text-sm mb-1">Date fin</label>
                  <input
                    type="date"
                    value={formData.subscription_end}
                    onChange={(e) => setFormData({ ...formData, subscription_end: e.target.value })}
                    className="w-full"
                  />
                </div>
              </div>
              <div>
                <label className="block text-dark-400 text-sm mb-1">Statut</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full"
                >
                  <option value="en_attente">En attente</option>
                  <option value="actif">Actif</option>
                  <option value="expire">Expiré</option>
                </select>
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

export default Members;


