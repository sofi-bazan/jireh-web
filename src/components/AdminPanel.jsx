import React, { useState } from 'react';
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
  HelpCircle,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { CATEGORIES } from '../data/initialProducts.js';

export function AdminPanel({
  isOpen,
  onClose,
  products,
  storeConfig,
  mongoStatus,
  onRefreshMongoStatus,
  onConnectMongo,
  onSaveProduct,
  onDeleteProduct,
  onToggleStock,
  onSaveConfig,
}) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [isEditingModalOpen, setIsEditingModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [newWhatsapp, setNewWhatsapp] = useState(storeConfig.whatsappNumber);
  const [whatsappSaveSuccess, setWhatsappSaveSuccess] = useState(false);

  const [customMongoUri, setCustomMongoUri] = useState('');
  const [isTestingMongo, setIsTestingMongo] = useState(false);
  const [mongoFeedback, setMongoFeedback] = useState(null);

  if (!isOpen) return null;

  const handleLogin = (e) => {
    e.preventDefault();
    if (passwordInput === 'jireh2026' || passwordInput === 'admin' || passwordInput === 'marisa') {
      setIsAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError('Contraseña incorrecta. (Pista: prueba "jireh2026" o "admin")');
    }
  };

  const handleOpenNewProduct = () => {
    setEditingProduct({
      name: '',
      category: 'biblias',
      price: 15000,
      description: '',
      available: true,
      image: '/src/assets/images/category_gifts_stationery_1794419264665.jpg',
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
    if (!editingProduct?.name || !editingProduct?.price) return;
    await onSaveProduct(editingProduct);
    setIsEditingModalOpen(false);
    setEditingProduct(null);
  };

  const handleSaveWhatsappConfig = async (e) => {
    e.preventDefault();
    await onSaveConfig({ whatsappNumber: newWhatsapp });
    setWhatsappSaveSuccess(true);
    setTimeout(() => setWhatsappSaveSuccess(false), 2500);
  };

  const handleTestMongo = async (e) => {
    e.preventDefault();
    if (!customMongoUri.trim()) return;
    setIsTestingMongo(true);
    setMongoFeedback(null);
    try {
      const res = await onConnectMongo(customMongoUri.trim());
      if (res.success) {
        setMongoFeedback({ msg: '¡Conexión establecida con éxito con tu clúster de MongoDB!' });
      } else {
        setMongoFeedback({ msg: res.state?.message || 'No se pudo conectar a la URI proporcionada.', isError: true });
      }
    } catch (err) {
      setMongoFeedback({ msg: err.message || 'Error de red al conectar.', isError: true });
    } finally {
      setIsTestingMongo(false);
      onRefreshMongoStatus();
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-950/70 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera Principal */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-900 text-white">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-600/30 border border-amber-500/50 flex items-center justify-center text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold">
                Panel de Administración · Jireh Regalería
              </h2>
              <p className="text-xs text-stone-400">
                Gestión del catálogo para Marisa López y configuración técnica
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                onClick={() => setIsAuthenticated(false)}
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
          <div className="p-8 sm:p-12 max-w-md mx-auto flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center text-amber-800 mb-4">
              <Package className="w-7 h-7" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-stone-900 mb-2">
              Acceso Propietaria
            </h3>
            <p className="text-xs text-stone-500 mb-6 leading-relaxed">
              Ingresa tu contraseña para administrar los artículos del catálogo, cambiar disponibilidad de stock y configurar tu número de WhatsApp.
            </p>

            <form onSubmit={handleLogin} className="w-full space-y-4 text-left">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Contraseña de administración
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Introduce tu clave..."
                  className="w-full px-4 py-2.5 text-sm border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-700"
                  autoFocus
                />
                {authError && (
                  <p className="text-xs text-rose-600 mt-1.5 font-medium">{authError}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer"
              >
                Ingresar al Panel
              </button>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-500 text-center">
                <span className="font-semibold text-stone-700">Clave de acceso rápido de prueba:</span>{' '}
                <code className="bg-stone-200 px-1.5 py-0.5 rounded font-mono text-stone-900">jireh2026</code>
              </div>
            </form>
          </div>
        ) : (
          /* Pantalla con Pestañas */
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-6 border-b border-stone-200 bg-stone-50 flex items-center justify-between overflow-x-auto">
              <div className="flex items-center gap-1 sm:gap-2">
                <button
                  onClick={() => setActiveTab('products')}
                  className={`inline-flex items-center gap-2 py-3 px-3 sm:px-4 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                    activeTab === 'products'
                      ? 'border-amber-700 text-amber-900 bg-white/60'
                      : 'border-transparent text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Package className="w-4 h-4" />
                  <span>Catálogo de Productos ({products.length})</span>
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
                  <span>Configuración WhatsApp</span>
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
                  <span>Conexión MongoDB & Guía</span>
                  {mongoStatus?.status === 'connected' ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" title="Conectado" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-amber-400" title="Pendiente URI" />
                  )}
                </button>
              </div>

              {activeTab === 'products' && (
                <button
                  onClick={handleOpenNewProduct}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nuevo Producto</span>
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-stone-50/40">
              
              {/* TAB 1: PRODUCTOS */}
              {activeTab === 'products' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-stone-200">
                    <input
                      type="text"
                      placeholder="Buscar por nombre o descripción..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="text-xs px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-700 sm:w-72"
                    />

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-stone-500">Categoría:</span>
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="text-xs px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-700 bg-white"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-xs">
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
                                  title="Haz clic para cambiar disponibilidad"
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
                                    onClick={() => onDeleteProduct(p.id)}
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
                <div className="max-w-2xl mx-auto bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-6">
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

                    <div className="pt-2 flex items-center justify-between">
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
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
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
                  <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Database className="w-5 h-5 text-amber-700" />
                          <h3 className="font-serif text-lg font-bold text-stone-900">
                            Estado de la Conexión a MongoDB
                          </h3>
                        </div>
                        <p className="text-xs text-stone-500">
                          Supervisa en tiempo real la conexión del backend con tu base de datos NoSQL.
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

                  {/* Formulario de prueba en vivo */}
                  <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
                    <h4 className="font-semibold text-stone-900 text-sm mb-1">
                      Probar o Vincular tu Cadena de Conexión (MONGODB_URI)
                    </h4>
                    <p className="text-xs text-stone-500 mb-4 leading-relaxed">
                      Pega tu URI de MongoDB Atlas o de tu MongoDB local para probar la conexión directamente desde el backend.
                    </p>

                    <form onSubmit={handleTestMongo} className="space-y-3">
                      <div>
                        <input
                          type="text"
                          value={customMongoUri}
                          onChange={(e) => setCustomMongoUri(e.target.value)}
                          placeholder="mongodb+srv://usuario:password@cluster0.abcde.mongodb.net/jireh_regaleria"
                          className="w-full text-xs font-mono px-3.5 py-2.5 border border-stone-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-700"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-stone-400">
                          Tu contraseña se enmascara en los registros por seguridad.
                        </span>
                        <button
                          type="submit"
                          disabled={isTestingMongo || !customMongoUri.trim()}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-amber-800 hover:bg-amber-900 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {isTestingMongo ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Probando conexión...</span>
                            </>
                          ) : (
                            <>
                              <Database className="w-3.5 h-3.5" />
                              <span>Conectar y Probar</span>
                            </>
                          )}
                        </button>
                      </div>

                      {mongoFeedback && (
                        <div
                          className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                            mongoFeedback.isError
                              ? 'bg-rose-50 border border-rose-200 text-rose-800'
                              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          }`}
                        >
                          {mongoFeedback.isError ? (
                            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                          )}
                          <span>{mongoFeedback.msg}</span>
                        </div>
                      )}
                    </form>
                  </div>

                  {/* Guía Explicativa */}
                  <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-6 text-stone-800 space-y-4">
                    <div className="flex items-center gap-2 text-amber-900 font-serif font-bold text-base">
                      <HelpCircle className="w-5 h-5 text-amber-800" />
                      <span>¿Cómo funciona la conexión a MongoDB en este proyecto?</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                      <div className="space-y-2 bg-white/70 p-4 rounded-xl border border-amber-200/50">
                        <h5 className="font-bold text-stone-900">1. El módulo server/db.js</h5>
                        <p>
                          Creamos un archivo modular exclusivo en JavaScript que usa <code>mongoose.connect()</code>. Escucha eventos automáticos como <code>connected</code>, <code>error</code> y <code>disconnected</code> para mantenernos informados.
                        </p>
                      </div>

                      <div className="space-y-2 bg-white/70 p-4 rounded-xl border border-amber-200/50">
                        <h5 className="font-bold text-stone-900">2. Variables de Entorno (.env)</h5>
                        <p>
                          La dirección privada de tu base de datos se guarda en <code>MONGODB_URI</code>. De este modo tus credenciales nunca quedan expuestas en el código fuente de GitHub o en el cliente React.
                        </p>
                      </div>

                      <div className="space-y-2 bg-white/70 p-4 rounded-xl border border-amber-200/50">
                        <h5 className="font-bold text-stone-900">3. Paso a paso para MongoDB Atlas (Nube Gratuita M0)</h5>
                        <ol className="list-decimal list-inside space-y-1 text-stone-600">
                          <li>Crea tu cuenta en mongodb.com (plan gratuito M0 de 512 MB).</li>
                          <li>Crea una base de datos con nombre <code>jireh_regaleria</code>.</li>
                          <li>En "Network Access", habilita la IP 0.0.0.0/0.</li>
                          <li>Copia tu cadena y pégala en el recuadro superior o en el archivo .env.</li>
                        </ol>
                      </div>

                      <div className="space-y-2 bg-white/70 p-4 rounded-xl border border-amber-200/50">
                        <h5 className="font-bold text-stone-900">4. Resiliencia & Catálogo Activo</h5>
                        <p>
                          Incluso si aún no configuras tu clúster de Atlas, la tienda online funciona con su catálogo completo en memoria para que puedas probar la experiencia de compra por WhatsApp sin interrupciones.
                        </p>
                      </div>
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
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-stone-950/70"
          onClick={() => setIsEditingModalOpen(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200"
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

              <div className="grid grid-cols-2 gap-3">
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
                    step="100"
                    value={editingProduct.price || 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-700 font-mono"
                  />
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

              <div className="grid grid-cols-2 gap-3">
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
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-lg font-semibold transition-colors"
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
