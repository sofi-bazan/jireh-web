import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Edit2,
  Database,
  Phone,
  Package,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  LogOut,
  Save,
  ExternalLink,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { CATEGORIES } from '../data/initialProducts.js';
import { login, logout, restoreSession, uploadImage } from '../lib/api.js';

export function AdminPanel({
  isOpen,
  onClose,
  products,
  storeConfig,
  mongoStatus,
  onRefreshMongoStatus,
  onSaveProduct,
  onDeleteProduct,
  onToggleStock,
  onSaveConfig,
}) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const [activeTab, setActiveTab] = useState('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [isEditingModalOpen, setIsEditingModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [newWhatsapp, setNewWhatsapp] = useState(storeConfig.whatsappNumber);
  const [whatsappSaveSuccess, setWhatsappSaveSuccess] = useState(false);

  // Si quedó una sesión válida en esta pestaña, se retoma sin pedir la clave de nuevo.
  useEffect(() => {
    if (!isOpen || isAuthenticated) return;
    restoreSession().then((user) => user && setIsAuthenticated(true));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setAuthError('');
    try {
      await login(usernameInput.trim(), passwordInput);
      setIsAuthenticated(true);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    logout();
    setIsAuthenticated(false);
  };

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploading(true);
    setUploadError('');
    try {
      const { url, publicId } = await uploadImage(file);
      setEditingProduct((prev) => ({ ...prev, image: url, imagePublicId: publicId }));
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenNewProduct = () => {
    setEditingProduct({
      name: '',
      category: 'biblias',
      price: 15000,
      description: '',
      available: true,
      image: '/images/category_gifts_stationery.jpg',
      tag: '',
    });
    setIsEditingModalOpen(true);
  };

  const handleOpenEditProduct = (prod) => {
    setEditingProduct({ ...prod });
    setIsEditingModalOpen(true);
  };

  const handleSaveProductSubmit = async (e) => {
    e.preventDefault();
    if (!editingProduct?.name || isUploading) return;
    const ok = await onSaveProduct(editingProduct);
    if (ok) {
      setIsEditingModalOpen(false);
      setEditingProduct(null);
    }
  };

  const handleSaveWhatsappConfig = async (e) => {
    e.preventDefault();
    const ok = await onSaveConfig({ whatsappNumber: newWhatsapp });
    if (!ok) return;
    setWhatsappSaveSuccess(true);
    setTimeout(() => setWhatsappSaveSuccess(false), 2500);
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const confirmDelete = (p) => {
    if (window.confirm(`¿Eliminar "${p.name}"? No se puede deshacer.`)) onDeleteProduct(p.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center p-0 sm:p-6 bg-stone-950/70 backdrop-blur-xs">
      <div
        className="relative bg-white sm:rounded-2xl max-w-5xl w-full h-full sm:h-[92vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera Principal */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-stone-200 flex items-center justify-between gap-3 bg-stone-900 text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-600/30 border border-amber-500/50 flex items-center justify-center text-amber-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base sm:text-lg font-bold leading-tight">
                Panel de Administración<span className="hidden sm:inline"> · Jireh Regalería</span>
              </h2>
              <p className="hidden sm:block text-xs text-stone-400">
                Gestión del catálogo para Marisa López y configuración técnica
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated && (
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-stone-300 hover:text-white bg-stone-800 rounded-lg transition-colors"
                title="Cerrar sesión"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cerrar Sesión</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 transition-colors"
              aria-label="Cerrar panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Login si no está autenticado */}
        {!isAuthenticated ? (
          <div className="flex-1 min-h-0 overflow-y-auto w-full p-6 sm:p-12 max-w-md mx-auto flex flex-col items-center sm:justify-center text-center">
            <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center text-amber-800 mb-4">
              <Package className="w-7 h-7" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-stone-900 mb-2">
              Acceso Propietaria
            </h3>
            <p className="text-xs text-stone-500 mb-6 leading-relaxed">
              Ingresá tu usuario y contraseña para administrar los artículos del catálogo, cambiar disponibilidad de stock y configurar tu número de WhatsApp.
            </p>

            <form onSubmit={handleLogin} className="w-full space-y-4 text-left">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Usuario</label>
                <input
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Tu usuario"
                  className="w-full px-4 py-2.5 text-sm border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-700"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Contraseña
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete="current-password"
                  required
                  placeholder="Tu contraseña"
                  className="w-full px-4 py-2.5 text-sm border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-700"
                />
                {authError && (
                  <p className="text-xs text-rose-600 mt-1.5 font-medium">{authError}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer"
              >
                {isLoggingIn ? 'Ingresando…' : 'Ingresar al Panel'}
              </button>
            </form>
          </div>
        ) : (
          /* Pantalla con Pestañas */
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="px-2 sm:px-6 border-b border-stone-200 bg-stone-50 overflow-x-auto shrink-0">
              <div className="flex items-center gap-1 sm:gap-2 w-max">
                <button
                  onClick={() => setActiveTab('products')}
                  className={`inline-flex items-center gap-2 py-3 px-3 sm:px-4 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                    activeTab === 'products'
                      ? 'border-amber-700 text-amber-900 bg-white/60'
                      : 'border-transparent text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Package className="w-4 h-4" />
                  <span><span className="sm:hidden">Catálogo</span><span className="hidden sm:inline">Catálogo de Productos</span> ({products.length})</span>
                </button>

                <button
                  onClick={() => setActiveTab('whatsapp')}
                  className={`inline-flex items-center gap-2 py-3 px-3 sm:px-4 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                    activeTab === 'whatsapp'
                      ? 'border-amber-700 text-amber-900 bg-white/60'
                      : 'border-transparent text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Phone className="w-4 h-4 text-emerald-600" />
                  <span><span className="hidden sm:inline">Configuración </span>WhatsApp</span>
                </button>

                <button
                  onClick={() => setActiveTab('mongo')}
                  className={`inline-flex items-center gap-2 py-3 px-3 sm:px-4 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                    activeTab === 'mongo'
                      ? 'border-amber-700 text-amber-900 bg-white/60'
                      : 'border-transparent text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Database className="w-4 h-4 text-amber-600" />
                  <span><span className="hidden sm:inline">Estado del s</span><span className="sm:hidden">S</span>istema</span>
                  {mongoStatus?.status === 'connected' ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" title="Conectado" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-amber-400" title="Pendiente URI" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-6 bg-stone-50/40">

              {/* TAB 1: PRODUCTOS */}
              {activeTab === 'products' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-white p-3 rounded-xl border border-stone-200">
                    <input
                      type="text"
                      placeholder="Buscar por nombre o descripción..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="text-sm sm:text-xs px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-700 sm:flex-1 min-w-0"
                    />

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-stone-500 shrink-0">Categoría:</span>
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="flex-1 sm:flex-none text-sm sm:text-xs px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-700 bg-white"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      onClick={handleOpenNewProduct}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nuevo Producto</span>
                    </button>
                  </div>

                  {/* Celular: tarjetas */}
                  <ul className="sm:hidden space-y-2">
                    {filteredProducts.map((p) => (
                      <li key={p.id} className="bg-white rounded-xl border border-stone-200 p-3 flex gap-3">
                        <div className="w-14 h-14 rounded-lg bg-stone-100 overflow-hidden shrink-0 border border-stone-200">
                          {p.image ? (
                            <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-serif text-[10px] text-stone-400">
                              Jireh
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-stone-900 line-clamp-2">{p.name}</p>
                          <p className="text-xs text-stone-500 capitalize">
                            {p.category} · <span className="font-mono font-semibold text-stone-900">${p.price.toLocaleString('es-AR')}</span>
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <button
                              onClick={() => onToggleStock(p.id, p.available)}
                              className={`px-2.5 py-1 rounded text-xs font-semibold ${
                                p.available ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'
                              }`}
                            >
                              {p.available ? 'Disponible' : 'Agotado'}
                            </button>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleOpenEditProduct(p)}
                                className="p-2 text-stone-600 hover:bg-stone-100 rounded-md"
                                aria-label="Editar producto"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => confirmDelete(p)}
                                className="p-2text-stone-500 hover:text-rose-600 hover:bg-rose-50 rounded-md"
                                aria-label="Eliminar producto"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {filteredProducts.length === 0 && (
                    <p className="sm:hidden p-6 text-center text-stone-400 text-xs">
                      No se encontraron productos con ese filtro.
                    </p>
                  )}

                  <div className="hidden sm:block bg-white rounded-xl border border-stone-200 overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-stone-100/70 border-b border-stone-200 text-stone-600 font-semibold uppercase tracking-wider">
                            <th className="py-3 px-4">Producto</th>
                            <th className="py-3 px-3">Categoría</th>
                            <th className="py-3 px-3">Precio (ARS)</th>
                            <th className="py-3 px-3 text-center">Disponibilidad (Stock)</th>
                            <th className="py-3 px-4 text-right">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {filteredProducts.map((p) => (
                            <tr key={p.id} className="hover:bg-stone-50/80 transition-colors">
                              <td className="py-3 px-4 font-medium text-stone-900 max-w-xs">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded bg-stone-100 overflow-hidden shrink-0 border border-stone-200">
                                    {p.image ? (
                                      <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center font-serif text-[10px] text-stone-400">
                                        Jireh
                                      </div>
                                    )}
                                  </div>
                                  <div>
                                    <p className="line-clamp-1 font-semibold">{p.name}</p>
                                    <p className="text-[11px] text-stone-400 line-clamp-1">{p.description}</p>
                                  </div>
                                </div>
                              </td>

                              <td className="py-3 px-3 capitalize text-stone-600">
                                {p.category}
                              </td>

                              <td className="py-3 px-3 font-mono font-semibold text-stone-900 tabular-nums">
                                ${p.price.toLocaleString('es-AR')}
                              </td>

                              <td className="py-3 px-3 text-center">
                                <button
                                  onClick={() => onToggleStock(p.id, p.available)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
                                    p.available
                                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                      : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                                  }`}
                                  title="Hacé clic para cambiar disponibilidad"
                                >
                                  {p.available ? 'Disponible' : 'Agotado'}
                                </button>
                              </td>

                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() => handleOpenEditProduct(p)}
                                    className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-md transition-colors"
                                    title="Editar producto"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => confirmDelete(p)}
                                    className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                                    title="Eliminar producto"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {filteredProducts.length === 0 && (
                      <div className="p-8 text-center text-stone-400 text-xs">
                        No se encontraron productos con ese filtro.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: WHATSAPP */}
              {activeTab === 'whatsapp' && (
                <div className="max-w-2xl mx-auto bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-6">
                  <div>
                    <div className="flex items-center gap-2 text-emerald-700 mb-1">
                      <Phone className="w-5 h-5" />
                      <h3 className="font-serif text-lg font-bold text-stone-900">
                        Configuración de Pedidos por WhatsApp
                      </h3>
                    </div>
                    <p className="text-xs text-stone-500 leading-relaxed">
                      El número configurado aquí es a donde los clientes enviarán automáticamente sus pedidos generados con el formato estructurado.
                    </p>
                  </div>

                  <form onSubmit={handleSaveWhatsappConfig} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-800 mb-1">
                        Número de Teléfono Receptor (con código de país sin +)
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-2 bg-stone-100 border border-stone-300 rounded-lg text-xs font-mono text-stone-600">
                          +
                        </span>
                        <input
                          type="text"
                          value={newWhatsapp}
                          onChange={(e) => setNewWhatsapp(e.target.value)}
                          placeholder="5492615551234"
                          className="flex-1 px-3 py-2 text-xs font-mono border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-700"
                        />
                      </div>
                      <p className="text-[11px] text-stone-400 mt-1">
                        Formato para Argentina: 54 9 + código de área (ej. 261 para Mendoza, 2622 para Tunuyán) + número local.
                      </p>
                    </div>

                    <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                      <a
                        href={`https://wa.me/${newWhatsapp}?text=${encodeURIComponent('Hola Marisa, este es un mensaje de prueba desde Jireh Regalería.')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-emerald-700 hover:text-emerald-900 underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Probar enlace en WhatsApp Web</span>
                      </a>

                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>Guardar Cambios</span>
                      </button>
                    </div>

                    {whatsappSaveSuccess && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>¡Número de WhatsApp actualizado con éxito!</span>
                      </div>
                    )}
                  </form>
                </div>
              )}

              {/* TAB 3: CONEXIÓN MONGODB */}
              {activeTab === 'mongo' && (
                <div className="space-y-6 max-w-4xl mx-auto">
                  <div className="bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-xs">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Database className="w-5 h-5 text-amber-700" />
                          <h3 className="font-serif text-lg font-bold text-stone-900">
                            Estado de la Conexión a MongoDB
                          </h3>
                        </div>
                        <p className="text-xs text-stone-500">
                          Estado en tiempo real de la conexión con la base de datos.
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                            mongoStatus?.status === 'connected'
                              ? 'bg-emerald-100 text-emerald-800'
                              : mongoStatus?.status === 'connecting'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-stone-200 text-stone-700'
                          }`}
                        >
                          {mongoStatus?.status === 'connected' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                          {mongoStatus?.status === 'error' && <AlertCircle className="w-3.5 h-3.5 text-rose-600" />}
                          <span className="capitalize">{mongoStatus?.status || 'desconectado'}</span>
                        </span>

                        <button
                          onClick={onRefreshMongoStatus}
                          className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
                          title="Actualizar estado"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="pt-4 space-y-2">
                      <p className="text-xs text-stone-700 font-medium">
                        Mensaje del sistema: <span className="font-normal text-stone-600">{mongoStatus?.message}</span>
                      </p>
                      {mongoStatus?.host && (
                        <p className="text-xs text-stone-500 font-mono">
                          Servidor / Clúster: <strong className="text-stone-800">{mongoStatus.host}</strong> · Base de datos: <strong className="text-stone-800">{mongoStatus.databaseName}</strong>
                        </p>
                      )}
                    </div>
                  </div>

                </div>
              )}

            </div>
          </div>
        )}
      </div>

      {/* Modal de Crear / Editar */}
      {isEditingModalOpen && editingProduct && (
        <div 
          className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-stone-950/70"
          onClick={() => setIsEditingModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-stone-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 mb-4">
              <h3 className="font-serif text-lg font-bold text-stone-900">
                {editingProduct.id ? 'Editar Producto' : 'Nuevo Producto'}
              </h3>
              <button 
                onClick={() => setIsEditingModalOpen(false)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProductSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Nombre del Artículo</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  placeholder="Ej: Mate Torpedo de Algarrobo con Versículo"
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Categoría</label>
                  <select
                    value={editingProduct.category || 'biblias'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-amber-700 capitalize"
                  >
                    {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Precio en ARS ($)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={editingProduct.price || 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-700 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Foto del producto</label>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-stone-100 border border-stone-200 shrink-0">
                    {editingProduct.image && (
                      <img src={editingProduct.image} alt="Vista previa" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <label className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 font-semibold cursor-pointer hover:bg-stone-50 ${isUploading ? 'opacity-60 pointer-events-none' : ''}`}>
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploading ? 'Subiendo foto…' : 'Subir foto desde el celular o la compu'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageFile} />
                    </label>
                    {uploadError && <p className="text-rose-600">{uploadError}</p>}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Descripción</label>
                <textarea
                  rows={3}
                  value={editingProduct.description || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  placeholder="Detalles del material, tamaño, frases, versículos o cuidados..."
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-700 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Etiqueta destacada (opcional)</label>
                  <input
                    type="text"
                    value={editingProduct.tag || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, tag: e.target.value })}
                    placeholder="Ej: Artesanal, Más vendido"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Disponibilidad</label>
                  <select
                    value={editingProduct.available ? 'true' : 'false'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, available: e.target.value === 'true' })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white"
                  >
                    <option value="true">Disponible (En stock)</option>
                    <option value="false">Agotado temporalmente</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingModalOpen(false)}
                  className="px-4 py-2 border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white rounded-lg font-semibold transition-colors"
                >
                  Guardar Producto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
