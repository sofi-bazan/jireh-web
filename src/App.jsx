/**
 * ============================================================================
 * COMPONENTE PRINCIPAL (App.jsx)
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { Search, Sparkles, Filter, CheckCircle2, Loader2, AlertCircle, PackageOpen } from 'lucide-react';
import { INITIAL_STORE_CONFIG, CATEGORIES } from './data/initialProducts.js';
import { Navbar } from './components/Navbar.jsx';
import { HeroSection } from './components/HeroSection.jsx';
import { ProductCard } from './components/ProductCard.jsx';
import { ProductModal } from './components/ProductModal.jsx';
import { OrderDrawer } from './components/OrderDrawer.jsx';
import { AdminPanel } from './components/AdminPanel.jsx';
import { api } from './lib/api.js';
import { AboutSection } from './components/AboutSection.jsx';
import { Footer } from './components/Footer.jsx';

export default function App() {
  // Productos del catálogo: SOLO los que vienen de la base (nada hardcodeado en la tienda)
  const [products, setProducts] = useState([]);
  // 'loading' mientras responde la API · 'ready' cuando llegó · 'error' si no se pudo cargar
  const [catalogStatus, setCatalogStatus] = useState('loading');

  // Configuración de la tienda (incluye número de WhatsApp)
  const [storeConfig, setStoreConfig] = useState(INITIAL_STORE_CONFIG);

  // Lista de Pedido (Carrito de Compras) con persistencia local
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('jireh_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('jireh_cart', JSON.stringify(cart));
    } catch {
      // Ignorar fallos de cuota
    }
  }, [cart]);

  // Modales y Vistas
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  // Filtros de navegación
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Estado de la conexión a MongoDB desde el backend
  const [mongoStatus, setMongoStatus] = useState(null);

  // Mensaje flotante tipo toast
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // 1. Cargar datos de la API de Express
  const fetchProductsFromApi = async () => {
    try {
      const res = await fetch('/api/products');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setProducts(Array.isArray(data.products) ? data.products : []);
      setCatalogStatus('ready');
    } catch (e) {
      console.warn('No se pudo cargar el catálogo:', e.message);
      setCatalogStatus('error');
    }
  };

  const fetchConfigFromApi = async () => {
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        setStoreConfig(data);
      }
    } catch (e) {
      // Usar storeConfig predeterminado
    }
  };

  const fetchMongoStatus = async () => {
    try {
      const res = await fetch('/api/db-status');
      if (res.ok) {
        const data = await res.json();
        setMongoStatus(data);
      }
    } catch (e) {
      setMongoStatus({
        status: 'disconnected',
        message: 'No se pudo contactar el endpoint /api/db-status',
        lastChecked: new Date().toISOString(),
        hasEnvUri: false,
      });
    }
  };

  useEffect(() => {
    fetchProductsFromApi();
    fetchConfigFromApi();
    fetchMongoStatus();
  }, []);

  // 2. Operaciones del Carrito
  const handleAddToCart = (product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
    showToast(`"${product.name}" agregado a tu pedido.`);
  };

  const handleUpdateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      handleRemoveItem(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const handleRemoveItem = (productId) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
    showToast('Lista de pedidos vaciada.');
  };

  // 3. Operaciones de Administración (requieren sesión: el token lo agrega src/lib/api.js)
  // Solo se actualiza la pantalla si el servidor confirmó el cambio: así lo que ve la
  // propietaria es siempre lo que quedó guardado en la base.
  const handleAdminError = (err) => {
    showToast(err.status === 401 ? 'Tu sesión venció. Volvé a ingresar al panel.' : err.message);
    return false;
  };

  const handleSaveProduct = async (productData) => {
    const { id, ...fields } = productData;
    try {
      if (id) {
        const { product } = await api(`/products/${id}`, { method: 'PUT', body: fields, auth: true });
        setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
        showToast('Producto actualizado exitosamente.');
      } else {
        const { product } = await api('/products', { method: 'POST', body: fields, auth: true });
        setProducts((prev) => [product, ...prev]);
        showToast('Nuevo producto agregado al catálogo.');
      }
      return true;
    } catch (err) {
      return handleAdminError(err);
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await api(`/products/${id}`, { method: 'DELETE', auth: true });
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showToast('Producto eliminado del catálogo.');
    } catch (err) {
      handleAdminError(err);
    }
  };

  const handleToggleStock = async (id, currentAvailable) => {
    try {
      const { product } = await api(`/products/${id}`, {
        method: 'PUT',
        body: { available: !currentAvailable },
        auth: true,
      });
      setProducts((prev) => prev.map((p) => (p.id === id ? product : p)));
      showToast(product.available ? 'Marcado como Disponible' : 'Marcado como Agotado');
    } catch (err) {
      handleAdminError(err);
    }
  };

  const handleSaveConfig = async (newConfigData) => {
    try {
      const { config } = await api('/config', { method: 'PUT', body: newConfigData, auth: true });
      setStoreConfig(config);
      showToast('Configuración guardada.');
      return true;
    } catch (err) {
      return handleAdminError(err);
    }
  };

  // Filtrado de productos
  const filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesSearch =
      searchQuery.trim() === '' ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const featuredProducts = products.filter((p) => p.featured);
  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-stone-800">
      
      {/* Aviso de Bienvenida */}
      {storeConfig.notice && (
        <div className="bg-stone-900 text-stone-300 text-center py-2 px-4 text-xs font-medium tracking-wide">
          <span>{storeConfig.notice}</span>
        </div>
      )}

      {/* Barra de Navegación */}
      <Navbar
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
        mongoStatus={mongoStatus}
      />

      {/* Hero Section */}
      <HeroSection
        whatsappNumber={storeConfig.whatsappNumber}
        onExploreCatalog={() => {
          const el = document.getElementById('catalogo');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {/* SECCIÓN DESTACADOS */}
      {featuredProducts.length > 0 && selectedCategory === 'all' && !searchQuery && (
        <section id="destacados" className="py-12 bg-white border-b border-stone-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-800 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                  <span>Selección Especial</span>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                  Artículos Más Elegidos
                </h2>
              </div>
              <span className="text-xs text-stone-500 hidden sm:inline">
                Biblias, mates grabados y devocionales destacados
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.slice(0, 4).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={setSelectedProduct}
                  onAddToCart={handleAddToCart}
                  isInCart={cart.some((item) => item.product.id === product.id)}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECCIÓN CATÁLOGO COMPLETO */}
      <section id="catalogo" className="py-14 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex-1">
        
        {/* Encabezado y Buscador */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-stone-200 mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Explorá Nuestro Catálogo
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-stone-900 mt-1">
              Todos los Artículos de Jireh
            </h2>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar Biblia, mate, taza, autor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-10 pr-4 py-2.5 bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-800 shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 text-xs"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        {/* Filtros por Categoría */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-8 scrollbar-none">
          {CATEGORIES.map((cat) => {
            const count = cat.id === 'all'
              ? products.length
              : products.filter((p) => p.category === cat.id).length;

            const isActive = selectedCategory === cat.id;

            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-stone-900 text-white shadow-xs font-semibold'
                    : 'bg-white text-stone-600 hover:text-stone-900 hover:bg-stone-100 border border-stone-200'
                }`}
              >
                <span>{cat.name}</span>
                <span className={`text-[11px] font-mono ${isActive ? 'text-stone-300' : 'text-stone-400'}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        {catalogStatus === 'loading' && (
          <div className="flex flex-col items-center justify-center py-20 text-stone-500" role="status">
            <Loader2 className="w-8 h-8 animate-spin text-amber-700 mb-3" />
            <p className="text-sm">Cargando catálogo…</p>
          </div>
        )}

        {catalogStatus === 'error' && (
          <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center max-w-md mx-auto">
            <AlertCircle className="w-10 h-10 text-amber-600 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-stone-900 mb-1">
              No pudimos cargar el catálogo
            </h3>
            <p className="text-xs text-stone-500 mb-6">
              Probá recargar la página en unos minutos o escribinos por WhatsApp y te contamos qué tenemos disponible.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <a
                href={`https://wa.me/${storeConfig.whatsappNumber}?text=${encodeURIComponent('Hola Marisa, quería consultar por los productos de Jireh Regalería.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold hover:bg-emerald-800 transition-colors"
              >
                Escribinos por WhatsApp
              </a>
              <button
                onClick={() => {
                  setCatalogStatus('loading');
                  fetchProductsFromApi();
                }}
                className="px-4 py-2 border border-stone-300 text-stone-700 rounded-lg text-xs font-medium hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          </div>
        )}

        {catalogStatus === 'ready' && products.length === 0 && (
          <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center max-w-md mx-auto">
            <PackageOpen className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-stone-900 mb-1">
              No hay productos todavía
            </h3>
            <p className="text-xs text-stone-500">
              Estamos preparando el catálogo. Mientras tanto, podés consultarnos por WhatsApp.
            </p>
          </div>
        )}

        {catalogStatus === 'ready' && products.length > 0 && (<>
        {/* Conteo de Resultados */}
        <div className="flex items-center justify-between text-xs text-stone-500 mb-6">
          <span>
            Mostrando <strong>{filteredProducts.length}</strong> de {products.length} artículos publicados
          </span>
          {searchQuery && (
            <span>
              Filtrado por: "<em>{searchQuery}</em>"
            </span>
          )}
        </div>

        {/* Grilla Principal */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={setSelectedProduct}
                onAddToCart={handleAddToCart}
                isInCart={cart.some((item) => item.product.id === product.id)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center max-w-md mx-auto">
            <Filter className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-stone-900 mb-1">
              No encontramos artículos coincidentes
            </h3>
            <p className="text-xs text-stone-500 mb-6">
              Probá buscar con otra palabra clave o elegí otra categoría en el menú superior.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 transition-colors cursor-pointer"
            >
              Ver todos los productos
            </button>
          </div>
        )}
        </>)}

      </section>

      {/* Sección Sobre Jireh & Cómo Pedir */}
      <AboutSection whatsappNumber={storeConfig.whatsappNumber} />

      {/* Footer */}
      <Footer whatsappNumber={storeConfig.whatsappNumber} />

      {/* Modal Ficha Detallada */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        whatsappNumber={storeConfig.whatsappNumber}
      />

      {/* Cajón de Pedido por WhatsApp */}
      <OrderDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        whatsappNumber={storeConfig.whatsappNumber}
      />

      {/* Panel de Administración & Monitor MongoDB */}
      <AdminPanel
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        products={products}
        storeConfig={storeConfig}
        mongoStatus={mongoStatus}
        onRefreshMongoStatus={fetchMongoStatus}
        onSaveProduct={handleSaveProduct}
        onDeleteProduct={handleDeleteProduct}
        onToggleStock={handleToggleStock}
        onSaveConfig={handleSaveConfig}
      />

      {/* Toast Notificación */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-60 bg-stone-900 text-white px-4 py-2.5 rounded-xl shadow-lg border border-stone-800 text-xs font-medium flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
