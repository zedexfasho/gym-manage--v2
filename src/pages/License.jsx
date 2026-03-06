
import React, { useState } from 'react';

function License({ onActivate }) {
  const [licenseKey, setLicenseKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (window.api) {
        const result = await window.api.activateLicense(licenseKey);

        if (result.success && result.data.success) {
          onActivate(true);
        } else {
          setError(result.data.message || 'Clé de licence invalide');
        }
      } else {
        onActivate(true);
      }
    } catch (err) {
      setError('Erreur lors de l\'activation');
      console.error('License activation error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <div className="bg-dark-800 rounded-lg p-8 w-full max-w-md border border-dark-600">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary-600 mb-2">Amitié Fitness</h1>
          <p className="text-dark-400">Activation de la licence</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-dark-400 text-sm mb-2">
              Clé de licence
            </label>
            <input
              type="text"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              className="w-full text-center text-lg tracking-widest"
              placeholder="XXXX-XXXX-XXXX-XXXX"
              required
            />
          </div>

          {error && (
            <div className="bg-red-500 bg-opacity-20 border border-red-500 text-red-500 px-4 py-2 rounded-lg text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !licenseKey}
            className="w-full bg-primary-600 hover:bg-primary-700 disabled:bg-dark-600 text-white py-3 rounded-lg font-medium"
          >
            {loading ? 'Activation...' : 'Activer'}
          </button>
        </form>

        <div className="mt-6 text-center text-dark-400 text-sm">
          <p>Entrez votre clé de licence pour activer l'application</p>
          <p className="mt-2 text-dark-500">Clé par défaut: AMITIE-FITNESS-2024</p>
        </div>
      </div>
    </div>
  );
}

export default License;


