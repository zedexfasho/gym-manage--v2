
import React, { useState, useEffect } from 'react';

function Inventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showSellModal, setShowSellModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [sellingProduct, setSellingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    quantity: '',
    min_quantity: '5'
  });
  const [sellData, setSellData] = useState({
    quantity: 1
  });

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      if (window.api) {
        const result = await window.api.getProducts();
        if (result.success) {
          setProducts(result.data);
        }
      }
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await window.api.updateProduct(editingProduct.id, {
          ...formData,
          price: parseFloat(formData.price),
          quantity: parseInt(formData.quantity),
          min_quantity: parseInt(formData.min_quantity)
        });
      } else {
        await window.api.addProduct({
          ...formData,
          price: parseFloat(formData.price),
          quantity: parseInt(formData.quantity),
          min_quantity: parseInt(formData.min_quantity)
        });
      }
      setShowModal(false);
      resetForm();
      loadProducts();
    } catch (error) {
      console.error('Error saving product:', error);
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      price: product.price.toString(),
      quantity: product.quantity.toString(),
      min_quantity: product.min_quantity.toString()
    });
    setShowModal(true);
  };

  const handleSell = (product) => {
    setSellingProduct(product);
    setSellData({ quantity: 1 });
    setShowSellModal(true);
  };

  const handleSellSubmit = async (e) => {
    e.preventDefault();
    try {
      const totalPrice = sellingProduct.price * sellData.quantity;
      await window.api.sellProduct({
        product_id: sellingProduct.id,
        product_name: sellingProduct.name,
        quantity: parseInt(sellData.quantity),
        total_price: totalPrice,
        user_name: 'admin'
      });
      setShowSellModal(false);
      setSellingProduct(null);
      loadProducts();
    } catch (error) {
      alert(error.message);
      console.error('Error selling product:', error);
    }
  };

  const resetForm = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      price: '',
      quantity: '',
      min_quantity: '5'
    });
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-MG', {
      style: 'currency',
      currency: 'MGA',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const isLowStock = (product) => {
    return product.quantity < product.min_quantity;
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
        <h1 className="text-2xl font-bold text-white">Stock</h1>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg"
        >
          + Nouveau produit
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.length === 0 ? (
          <div className="col-span-full text-center text-dark-400 py-8">
            Aucun produit trouvé
          </div>
        ) : (
          products.map((product) => (
            <div
              key={product.id}
              className={`bg-dark-800 rounded-lg p-4 border ${
                isLowStock(product) ? 'border-red-500' : 'border-dark-600'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-semibold text-white">{product.name}</h3>
                {isLowStock(product) && (
                  <span className="text-red-500 text-sm font-bold">Stock bas!</span>
                )}
              </div>
              <div className="text-dark-400 text-sm mb-3">
                <div>Prix: <span className="text-white">{formatPrice(product.price)}</span></div>
                <div>Quantité: <span className={isLowStock(product) ? 'text-red-500' : 'text-white'}>{product.quantity}</span></div>
                <div>Seuil minimum: {product.min_quantity}</div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleSell(product)}
                  disabled={product.quantity < 1}
                  className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:bg-dark-600 text-white py-1 px-2 rounded text-sm"
                >
                  Vendre
                </button>
                <button
                  onClick={() => handleEdit(product)}
                  className="bg-dark-600 hover:bg-dark-500 text-white py-1 px-2 rounded text-sm"
                >
                  Modifier
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-dark-800 rounded-lg p-6 w-full max-w-md border border-dark-600">
            <h2 className="text-xl font-bold text-white mb-4">
              {editingProduct ? 'Modifier le produit' : 'Nouveau produit'}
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
                <label className="block text-dark-400 text-sm mb-1">Quantité</label>
                <input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full"
                  required
                  min="0"
                />
              </div>
              <div>
                <label className="block text-dark-400 text-sm mb-1">Seuil minimum</label>
                <input
                  type="number"
                  value={formData.min_quantity}
                  onChange={(e) => setFormData({ ...formData, min_quantity: e.target.value })}
                  className="w-full"
                  required
                  min="0"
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

      {showSellModal && sellingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-dark-800 rounded-lg p-6 w-full max-w-md border border-dark-600">
            <h2 className="text-xl font-bold text-white mb-4">
              Vendre: {sellingProduct.name}
            </h2>
            <div className="text-dark-400 mb-4">
              Prix unitaire: {formatPrice(sellingProduct.price)}<br />
              Stock disponible: {sellingProduct.quantity}
            </div>
            <form onSubmit={handleSellSubmit} className="space-y-4">
              <div>
                <label className="block text-dark-400 text-sm mb-1">Quantité</label>
                <input
                  type="number"
                  value={sellData.quantity}
                  onChange={(e) => setSellData({ quantity: e.target.value })}
                  className="w-full"
                  required
                  min="1"
                  max={sellingProduct.quantity}
                />
              </div>
              <div className="text-white font-bold text-lg">
                Total: {formatPrice(sellingProduct.price * sellData.quantity)}
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => { setShowSellModal(false); setSellingProduct(null); }}
                  className="flex-1 bg-dark-600 hover:bg-dark-500 text-white py-2 rounded-lg"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary-600 hover:bg-primary-700 text-white py-2 rounded-lg"
                >
                  Confirmer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventory;


