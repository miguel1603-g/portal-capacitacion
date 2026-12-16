import React, { useState, useEffect, useRef } from 'react';
import { 
  Settings, BookOpen, CheckCircle, XCircle, Award, 
  ChevronRight, ChevronDown, ChevronUp, Plus, Trash2, Edit, Save, User, 
  PlayCircle, FileText, Printer, ArrowLeft, Lock, ExternalLink,
  Link as LinkIcon, Download, Building, X, Users, UserCheck, UserX, Mail, Key, CreditCard, BarChart,
  MessageCircle, Clock, AlertTriangle, Upload, Copy, Calendar, TrendingUp, Activity, Target, Search, ShieldCheck,
  Menu, LayoutDashboard, LogOut, Filter
} from 'lucide-react';

// --- CONFIGURACIÓN DE FIREBASE UNIFICADA ---
import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBUEPxmjXb5hqfc8hW0tGO05IFvX8bjgLU",
  authDomain: "capacitacorp-db.firebaseapp.com",
  projectId: "capacitacorp-db",
  storageBucket: "capacitacorp-db.firebasestorage.app",
  messagingSenderId: "66322810405",
  appId: "1:66322810405:web:a59bb115aee16b532d61cc"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Formatea segundos a mm:ss o hh:mm:ss
function formatDuration(totalSeconds) {
  if (typeof totalSeconds !== 'number' || isNaN(totalSeconds) || totalSeconds < 0) return '00:00';
  const secs = Math.floor(totalSeconds);
  const hours = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const remSecs = secs % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hours > 0 ? `${pad(hours)}:${pad(mins)}:${pad(remSecs)}` : `${pad(mins)}:${pad(remSecs)}`;
}

// Convierte una fecha ISO a formato YYYY-MM-DD para inputs tipo date
function toDateInputValue(isoString) {
  if (!isoString) return new Date().toISOString().split('T')[0];
  try {
    return new Date(isoString).toISOString().split('T')[0];
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

// Formatea cualquier fecha (ISO, Date o YYYY-MM-DD) al formato DD/MM/AAAA (ej. 16/12/2026)
function formatDateDMY(dateInput) {
  if (!dateInput) return '';
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [year, month, day] = dateInput.trim().split('-');
    return `${day}/${month}/${year}`;
  }
  const parsed = new Date(dateInput);
  if (isNaN(parsed.getTime())) return String(dateInput);
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

// --- DATOS POR DEFECTO PARA NUEVOS ENTORNOS ---
const defaultLevels = [
  {
    id: 'lvl-1',
    title: 'Nivel 1: Cultura Corporativa',
    content: 'Bienvenido a nuestra empresa. Nuestra misión es brindar soluciones innovadoras que mejoren la vida de las personas. Nuestros valores centrales son: \n\n1. Integridad\n2. Trabajo en equipo\n3. Excelencia\n4. Innovación\n\nPor favor, lee atentamente estos valores, ya que son el pilar de nuestro trabajo diario.',
    materials: [
      { id: 'm1', title: 'Video de Bienvenida', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', type: 'video' }
    ],
    questions: [
      {
        id: 'q1',
        text: '¿Cuál de los siguientes NO es uno de nuestros valores centrales?',
        options: ['Integridad', 'Trabajo en equipo', 'Individualismo', 'Innovación'],
        correctOptionIndex: 2
      },
      {
        id: 'q2',
        text: 'Nuestra misión principal está enfocada en:',
        options: ['Generar ingresos rápidamente', 'Brindar soluciones innovadoras', 'Vender productos básicos', 'Expandirnos a otros países sin planificación'],
        correctOptionIndex: 1
      }
    ]
  },
  {
    id: 'lvl-2',
    title: 'Nivel 2: Seguridad de la Información',
    content: 'La seguridad de los datos de nuestros clientes es fundamental. \n\nReglas básicas:\n- Nunca compartas tus contraseñas.\n- Bloquea tu equipo cuando te alejes de tu escritorio.\n- No abras correos de remitentes desconocidos.\n- Usa contraseñas alfanuméricas complejas.',
    materials: [],
    questions: [
      {
        id: 'q3',
        text: '¿Qué debes hacer cuando te alejas de tu escritorio?',
        options: ['Dejar la pantalla encendida', 'Bloquear el equipo', 'Apagar el monitor solamente', 'Pedir a un compañero que vigile'],
        correctOptionIndex: 1
      }
    ]
  }
];

const defaultCompanies = [
  {
    id: 'santa',
    name: 'Santa Priscila',
    settings: { maxScore: 100, passingScore: 70 },
    levels: JSON.parse(JSON.stringify(defaultLevels)),
    users: [{ id: 'u1', name: 'Colaborador Demo', cedula: '0999999999', phone: '0999999999', email: 'demo@empresa.com', password: '123' }],
    pendingRequests: []
  },
  {
    id: 'nirsa',
    name: 'Nirsa',
    settings: { maxScore: 20, passingScore: 14 },
    levels: JSON.parse(JSON.stringify(defaultLevels)),
    users: [],
    pendingRequests: []
  },
  {
    id: 'zhumir',
    name: 'Zhumir',
    settings: { maxScore: 10, passingScore: 7 },
    levels: [],
    users: [],
    pendingRequests: []
  }
];

export default function App() {
  const [role, setRole] = useState('admin');
  const [adminAuth, setAdminAuth] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [currentCompanyId, setCurrentCompanyId] = useState(null);
  const [adminView, setAdminView] = useState('companies'); // 'companies' | 'global-dashboard'
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [globalProgress, setGlobalProgress] = useState({});
  const [loadingDb, setLoadingDb] = useState(true);

  const showDialog = (options) => setDialog(options);
  const closeDialog = () => setDialog(null);

  // --- CONEXIÓN EN TIEMPO REAL CON FIREBASE ---
  useEffect(() => {
    try {
      const unsubCompanies = onSnapshot(collection(db, 'companies'), (snapshot) => {
        if (snapshot.empty) {
          defaultCompanies.forEach(async (comp) => {
            await setDoc(doc(db, 'companies', comp.id), comp);
          });
        } else {
          const loaded = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setCompanies(loaded);
        }
        setLoadingDb(false);
      }, (error) => {
        console.error("Error cargando empresas:", error);
        setLoadingDb(false);
      });

      const unsubProgress = onSnapshot(collection(db, 'progress'), (snapshot) => {
         const prog = {};
         snapshot.docs.forEach(doc => { prog[doc.id] = doc.data(); });
         setGlobalProgress(prog);
      });

      return () => { unsubCompanies(); unsubProgress(); };
    } catch (err) {
      console.warn("Ejecutando sin Firebase", err);
      setCompanies(defaultCompanies);
      setLoadingDb(false);
    }
  }, []);

  // Escuchar y aplicar el hash (link directo)
  useEffect(() => {
    try {
      const hash = window.location.hash.replace('#', '');
      if (hash && companies.length > 0) {
        const found = companies.find(c => c.id === hash);
        if (found) {
          setCurrentCompanyId(hash);
          setRole('learner'); 
        }
      }
    } catch (e) {
      console.warn("Entorno bloquea lectura de hash", e);
    }
  }, [companies]);

  // Actualizar el hash en la URL para compartir
  useEffect(() => {
    try {
      if (role === 'learner' && currentCompanyId) {
        window.history.replaceState(null, '', `#${currentCompanyId}`);
      } else if (role === 'admin' || !currentCompanyId) {
        window.history.replaceState(null, '', window.location.pathname || '/');
      }
    } catch (e) {
      console.warn("Entorno bloquea replaceState", e);
    }
  }, [currentCompanyId, role]);

  const currentCompany = companies.find(c => c.id === currentCompanyId);

  // --- FUNCIONES PARA GUARDAR EN FIREBASE ---
  const handleUpdateCompany = async (updatedCompany) => {
    try { 
      if (db) await setDoc(doc(db, 'companies', updatedCompany.id), updatedCompany); 
      else setCompanies(companies.map(c => c.id === updatedCompany.id ? updatedCompany : c));
    } catch (error) { console.error("Error guardando empresa:", error); }
  };

  const handleDeleteCompany = async (companyId) => {
    try { 
      if (db) await deleteDoc(doc(db, 'companies', companyId)); 
      else setCompanies(companies.filter(c => c.id !== companyId));
    } catch (error) { console.error("Error eliminando empresa:", error); }
  };

  const handleUpdateProgress = async (progKey, newProgressData) => {
    try { 
      if (db) await setDoc(doc(db, 'progress', progKey), newProgressData); 
      else setGlobalProgress({...globalProgress, [progKey]: newProgressData});
    } catch (error) { console.error("Error guardando progreso:", error); }
  };

  // PANTALLA DE CARGA PROFESIONAL
  if (loadingDb) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
        <div className="bg-white border border-slate-200/80 shadow-xl shadow-slate-200/50 rounded-3xl px-10 py-10 text-center max-w-sm w-full">
          <div className="relative w-16 h-16 mx-auto mb-5 flex items-center justify-center">
            <div className="absolute inset-0 rounded-2xl bg-indigo-600/10 animate-ping" />
            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <BookOpen className="w-7 h-7" />
            </div>
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">CapacitaCorp e-Learning</h2>
          <p className="text-xs font-medium text-slate-500 mt-1.5">Sincronizando datos en tiempo real...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans antialiased selection:bg-indigo-100 selection:text-indigo-900 relative">
      {/* Cabecera Glassmorphism de nivel SaaS */}
      <header className="bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-3 print:hidden sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-4">
          <div className="flex items-center space-x-3">
            {role === 'admin' && adminAuth && (
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                className="p-2 rounded-xl bg-slate-100/90 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 border border-slate-200/80 transition focus:outline-none"
                title="Abrir / cerrar menú de navegación"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => { setCurrentCompanyId(null); setAdminView('companies'); }}
              className="flex items-center space-x-3 text-left group focus:outline-none"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:scale-[1.03] transition-transform">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight leading-none">
                  Capacita<span className="text-indigo-600">Corp</span>
                </h1>
                <p className="text-[11px] font-semibold text-slate-400 tracking-wide uppercase mt-0.5 hidden sm:block">
                  Corporate LMS Platform
                </p>
              </div>
            </button>
          </div>
          
          <div className="flex items-center p-1 rounded-xl bg-slate-100/90 border border-slate-200/80">
            <button 
              type="button"
              onClick={() => { setRole('learner'); setCurrentCompanyId(null); setSidebarOpen(false); }}
              className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                role === 'learner'
                  ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/70'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Colaborador
            </button>
            <button 
              type="button"
              onClick={() => { setRole('admin'); setCurrentCompanyId(null); }}
              className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                role === 'admin'
                  ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/70'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Administrador
            </button>
          </div>
        </div>
      </header>

      {/* Barra lateral desplegable (Sidebar) para Administrador */}
      {role === 'admin' && adminAuth && (
        <>
          {sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] z-40 print:hidden animate-in fade-in duration-200"
            />
          )}
          <aside
            className={`fixed top-0 left-0 bottom-0 w-72 bg-white border-r border-slate-200/90 shadow-2xl z-50 print:hidden transform transition-transform duration-300 ease-out flex flex-col ${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-900 leading-none">Menú Admin</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Navegación rápida</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-4 space-y-6">
              <div className="space-y-1.5">
                <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                  Vistas Principales
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentCompanyId(null);
                    setAdminView('global-dashboard');
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${
                    !currentCompanyId && adminView === 'global-dashboard'
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard Global</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentCompanyId(null);
                    setAdminView('companies');
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${
                    !currentCompanyId && adminView === 'companies'
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Building className="w-4 h-4" />
                  <span>Empresas y Portales</span>
                  <span className="ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 tabular-nums">
                    {companies.length}
                  </span>
                </button>
              </div>

              {companies.length > 0 && (
                <div className="space-y-1">
                  <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                    Acceso Directo a Empresas
                  </p>
                  {companies.map((comp) => {
                    const isSelected = currentCompanyId === comp.id;
                    const pendingCount = (comp.pendingRequests || []).length;
                    return (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => {
                          setCurrentCompanyId(comp.id);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                          isSelected
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <span className="truncate pr-2">{comp.name}</span>
                        {pendingCount > 0 ? (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white flex-shrink-0">
                            {pendingCount}
                          </span>
                        ) : (
                          <ChevronRight className={`w-3.5 h-3.5 flex-shrink-0 ${isSelected ? 'text-indigo-300' : 'text-slate-300'}`} />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </nav>

            <div className="p-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  setCurrentCompanyId(null);
                  setAdminAuth(false);
                }}
                className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-100 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </aside>
        </>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24">
        {role === 'admin' ? (
          !adminAuth ? (
            <AdminLogin onLogin={() => setAdminAuth(true)} />
          ) : currentCompanyId ? (
            <AdminDashboard 
              company={currentCompany} 
              onUpdateCompany={handleUpdateCompany} 
              onBack={() => setCurrentCompanyId(null)} 
              companies={companies} 
              showDialog={showDialog} 
              globalProgress={globalProgress}
              onUpdateProgress={handleUpdateProgress}
            />
          ) : adminView === 'global-dashboard' ? (
            <GlobalExecutiveDashboard
              companies={companies}
              globalProgress={globalProgress}
              onSelectCompany={(id) => setCurrentCompanyId(id)}
              onGoToCompanies={() => setAdminView('companies')}
            />
          ) : (
            <AdminPortalSelector 
              companies={companies} 
              onUpdateCompany={handleUpdateCompany} 
              onDeleteCompany={handleDeleteCompany} 
              onSelectCompany={setCurrentCompanyId} 
              showDialog={showDialog} 
              onLogout={() => setAdminAuth(false)} 
              globalProgress={globalProgress}
              onOpenGlobalDashboard={() => setAdminView('global-dashboard')}
            />
          )
        ) : (
          !currentCompanyId ? (
            <LearnerGateway companies={companies} onEnterCode={setCurrentCompanyId} />
          ) : (
            <LearnerDashboard 
              company={currentCompany} 
              onUpdateCompany={handleUpdateCompany} 
              globalProgress={globalProgress} 
              onUpdateProgress={handleUpdateProgress} 
              onBack={() => setCurrentCompanyId(null)} 
            />
          )
        )}
      </main>

      <DialogModal dialog={dialog} closeDialog={closeDialog} />
    </div>
  );
}

// ============================================================================
// MODAL DE CONFIRMACIÓN / ALERTA / PROMPT
// ============================================================================

function DialogModal({ dialog, closeDialog }) {
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (dialog && dialog.type === 'prompt') setInputValue('');
  }, [dialog]);

  if (!dialog) return null;

  const isDanger = dialog.variant === 'danger';

  const handleConfirm = () => {
    if (dialog.type === 'prompt') {
      dialog.onConfirm(inputValue);
    } else if (dialog.onConfirm) {
      dialog.onConfirm();
    }
    closeDialog();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
        <div className={`flex justify-between items-center px-6 py-4 border-b ${isDanger ? 'bg-rose-50/70 border-rose-100' : 'bg-slate-50/70 border-slate-100'}`}>
          <div className="flex items-center space-x-2.5">
            {isDanger ? (
              <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
            )}
            <h3 className={`font-bold text-base ${isDanger ? 'text-rose-900' : 'text-slate-900'}`}>{dialog.title}</h3>
          </div>
          <button onClick={closeDialog} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{dialog.message}</p>
          
          {dialog.type === 'prompt' && (
            <input 
              type="text" 
              autoFocus
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={dialog.placeholder}
              className="mt-4 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
              onKeyDown={(e) => { if(e.key === 'Enter') handleConfirm(); }}
            />
          )}

          <div className="flex justify-end space-x-2.5 mt-6 pt-4 border-t border-slate-100">
            {dialog.type !== 'alert' && (
              <button onClick={closeDialog} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl font-semibold transition">
                Cancelar
              </button>
            )}
            <button
              onClick={handleConfirm}
              className={`px-5 py-2 text-sm text-white rounded-xl font-semibold shadow-sm transition ${
                isDanger
                  ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20'
              }`}
            >
              {dialog.confirmLabel || (isDanger ? 'Sí, eliminar' : 'Aceptar')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// INICIO DE SESIÓN DE ADMINISTRADOR
// ============================================================================

function AdminLogin({ onLogin }) {
  const [error, setError] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    const email = e.target.email.value;
    const password = e.target.password.value;
    
    if (email === 'miguelgurumendi92@gmail.com' && password === 'Lmg54321') {
      onLogin();
    } else {
      setError('Credenciales incorrectas o no autorizadas.');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 sm:mt-16 bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-200/80 overflow-hidden animate-in fade-in zoom-in-95 duration-300">
      <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-500" />
      <div className="p-8 sm:p-10">
        <div className="w-14 h-14 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-5 text-indigo-600">
          <Key className="w-7 h-7" />
        </div>
        <div className="text-center mb-7">
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Acceso Administrativo</h2>
          <p className="text-slate-500 mt-1.5 text-sm">Ingresa tus credenciales de super administrador para gestionar los portales.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Correo Electrónico</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                name="email"
                required
                placeholder="admin@empresa.com"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                name="password"
                required
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center space-x-2 text-rose-600 text-xs font-semibold bg-rose-50 border border-rose-100 p-3 rounded-xl">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full mt-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold py-3 rounded-xl hover:from-indigo-700 hover:to-violet-700 shadow-md shadow-indigo-500/20 transition"
          >
            Ingresar al Panel
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// SELECTOR DE EMPRESAS (PORTALES)
// ============================================================================

function AdminPortalSelector({ companies, onUpdateCompany, onDeleteCompany, onSelectCompany, showDialog, onLogout, globalProgress, onOpenGlobalDashboard }) {
  const [searchTerm, setSearchTerm] = useState('');

  const handleAddCompany = () => {
    showDialog({
      type: 'prompt',
      title: 'Nueva Empresa',
      message: 'Ingresa el nombre de la nueva empresa o ambiente de capacitación:',
      placeholder: 'Ej: Empresa S.A.',
      onConfirm: (name) => {
        if (name.trim()) {
          let words = name.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\b(s\.?a\.?|c\.?a\.?|cia|ltda|corp|de|del|la|el|los|las|y)\b/g, '').replace(/[^a-z0-9\s]+/g, '').split(/\s+/).filter(w => w.length > 0);
          let baseSlug = 'emp';
          if (words.length === 1) baseSlug = words[0].substring(0, 6);
          else if (words.length > 1) baseSlug = words.map(w => w[0]).join('').substring(0, 4);
          
          let finalSlug = baseSlug; let counter = 1;
          while (companies.find(c => c.id === finalSlug)) { finalSlug = `${baseSlug}${counter}`; counter++; }

          onUpdateCompany({ id: finalSlug, name: name.trim(), settings: { maxScore: 100, passingScore: 70 }, levels: [], users: [], pendingRequests: [] });
        }
      }
    });
  };

  const handleCloneCompany = (companyToClone, e) => {
    e.stopPropagation();
    showDialog({
      type: 'prompt',
      title: 'Duplicar Empresa',
      message: `Ingresa el nombre para la nueva empresa.\nSe copiará todo el material de estudio y preguntas de "${companyToClone.name}":`,
      placeholder: 'Ej: Nuevo Cliente S.A.',
      onConfirm: (newName) => {
        if (newName.trim()) {
          let words = newName.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\b(s\.?a\.?|c\.?a\.?|cia|ltda|corp|de|del|la|el|los|las|y)\b/g, '').replace(/[^a-z0-9\s]+/g, '').split(/\s+/).filter(w => w.length > 0);
          let baseSlug = 'emp';
          if (words.length === 1) baseSlug = words[0].substring(0, 6);
          else if (words.length > 1) baseSlug = words.map(w => w[0]).join('').substring(0, 4);
          
          let finalSlug = baseSlug; let counter = 1;
          while (companies.find(c => c.id === finalSlug)) { finalSlug = `${baseSlug}${counter}`; counter++; }

          const clonedLevels = JSON.parse(JSON.stringify(companyToClone.levels || [])).map(lvl => ({
            ...lvl,
            id: `lvl-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`
          }));

          const newCompany = {
            id: finalSlug,
            name: newName.trim(),
            logoUrl: companyToClone.logoUrl || '', 
            settings: JSON.parse(JSON.stringify(companyToClone.settings || { maxScore: 100, passingScore: 70 })),
            levels: clonedLevels,
            users: [], 
            pendingRequests: []
          };

          onUpdateCompany(newCompany);
        }
      }
    });
  };

  const handleConfirmDeleteCompany = (company, e) => {
    e.stopPropagation();
    showDialog({
      type: 'confirm',
      variant: 'danger',
      title: 'Eliminar Empresa',
      message: `¿Estás seguro de que deseas eliminar permanentemente "${company.name}"?\n\nSe perderán todos sus módulos, preguntas y colaboradores registrados. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar empresa',
      onConfirm: () => onDeleteCompany(company.id)
    });
  };

  const copyLink = (id, e) => {
    e.stopPropagation();
    let link = "";
    try {
      const origin = window.location.origin === 'null' ? 'https://plataforma-elearning.com' : window.location.origin;
      const pathname = window.location.pathname === 'about:srcdoc' ? '/' : window.location.pathname;
      link = `${origin}${pathname}#${id}`;
    } catch (err) {
      link = `https://plataforma-elearning.com/#${id}`;
    }
    showDialog({
      type: 'alert',
      title: 'Enlace Directo Generado',
      message: `Comparte este enlace directo con los colaboradores:\n\n🔗 ${link}\n\nCódigo de acceso manual: "${id}"`
    });
  };

  // Cálculo de métricas globales entre todas las empresas
  const globalStats = companies.reduce(
    (acc, comp) => {
      const users = comp.users || [];
      const levels = comp.levels || [];
      acc.totalUsers += users.length;
      acc.totalSlots += users.length * levels.length;

      users.forEach((u) => {
        const uProg = globalProgress ? (globalProgress[`${comp.id}_${u.id}`] || {}) : {};
        levels.forEach((lvl) => {
          const st = uProg[lvl.id];
          if (st?.passed) acc.passedSlots += 1;
          if (typeof st?.studyTimeSeconds === 'number') acc.totalStudySeconds += st.studyTimeSeconds;
          if (typeof st?.timeSpentSeconds === 'number') acc.totalQuizSeconds += st.timeSpentSeconds;
        });
      });
      return acc;
    },
    { totalUsers: 0, totalSlots: 0, passedSlots: 0, totalStudySeconds: 0, totalQuizSeconds: 0 }
  );

  const globalProgressPct = globalStats.totalSlots > 0
    ? Math.round((globalStats.passedSlots / globalStats.totalSlots) * 100)
    : 0;
  const globalTotalSeconds = globalStats.totalStudySeconds + globalStats.totalQuizSeconds;

  const filteredCompanies = companies.filter((c) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Encabezado de página */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-bold uppercase tracking-wider mb-2">
            <Building className="w-3.5 h-3.5" />
            <span>Consola Multi-Empresa</span>
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Ambientes de Capacitación</h2>
          <p className="text-slate-500 text-sm mt-1">Administra los portales corporativos, supervisa el cumplimiento global y clona programas de formación.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenGlobalDashboard && (
            <button
              onClick={onOpenGlobalDashboard}
              className="inline-flex items-center space-x-2 bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50 px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm transition"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard Global</span>
            </button>
          )}
          <button
            onClick={handleAddCompany}
            className="inline-flex items-center space-x-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 py-2.5 rounded-xl hover:from-indigo-700 hover:to-violet-700 shadow-md shadow-indigo-500/20 text-sm font-bold transition"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Empresa</span>
          </button>
          <button
            onClick={onLogout}
            className="text-sm font-semibold text-slate-600 hover:text-rose-600 bg-white border border-slate-200 hover:border-rose-200 hover:bg-rose-50 px-4 py-2.5 rounded-xl transition"
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      {/* KPIs Globales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100/80 flex items-center justify-center flex-shrink-0">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Empresas Activas</p>
            <p className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">{companies.length}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100/80 flex items-center justify-center flex-shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Colaboradores</p>
            <p className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">{globalStats.totalUsers}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100/80 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-500">Avance Global</p>
            <div className="flex items-center space-x-2.5 mt-0.5">
              <p className="text-2xl font-black text-slate-900 tabular-nums">{globalProgressPct}%</p>
              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${globalProgressPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 border border-violet-100/80 flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Tiempo Invertido</p>
            <p className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-0.5">{formatDuration(globalTotalSeconds)}</p>
          </div>
        </div>
      </div>

      {/* Barra de búsqueda de empresas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar empresa por nombre o código..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200/90 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
          />
        </div>
        <p className="text-xs font-semibold text-slate-400">
          Mostrando {filteredCompanies.length} de {companies.length} portales
        </p>
      </div>

      {/* Grilla de Empresas */}
      {filteredCompanies.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <Building className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-700">No se encontraron empresas</p>
          <p className="text-xs text-slate-500 mt-1">Intenta con otro término de búsqueda o crea una nueva empresa.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCompanies.map(company => {
            const compUsers = company.users || [];
            const compLevels = company.levels || [];
            const pendingCount = (company.pendingRequests || []).length;
            let compPassed = 0;
            let compStudySecs = 0;
            let compQuizSecs = 0;

            compUsers.forEach((u) => {
              const uProg = globalProgress ? (globalProgress[`${company.id}_${u.id}`] || {}) : {};
              compLevels.forEach((lvl) => {
                const st = uProg[lvl.id];
                if (st?.passed) compPassed += 1;
                if (typeof st?.studyTimeSeconds === 'number') compStudySecs += st.studyTimeSeconds;
                if (typeof st?.timeSpentSeconds === 'number') compQuizSecs += st.timeSpentSeconds;
              });
            });

            const compTotalSlots = compUsers.length * compLevels.length;
            const compPct = compTotalSlots > 0 ? Math.round((compPassed / compTotalSlots) * 100) : 0;
            const compTotalSecs = compStudySecs + compQuizSecs;
            const compAvgSecs = compUsers.length > 0 ? Math.round(compTotalSecs / compUsers.length) : 0;

            return (
              <div
                key={company.id}
                onClick={() => onSelectCompany(company.id)}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-lg hover:shadow-slate-200/60 hover:border-indigo-300 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group flex flex-col overflow-hidden"
              >
                <div className="p-5 border-b border-slate-100 flex justify-between items-start gap-2">
                  <div className="flex items-center space-x-3.5 min-w-0">
                    <div className="w-12 h-12 bg-slate-50 border border-slate-200/80 text-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden p-1">
                      {company.logoUrl ? (
                        <img src={company.logoUrl} alt={company.name} className="w-full h-full object-contain" />
                      ) : (
                        <Building className="w-6 h-6" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-slate-900 text-base truncate group-hover:text-indigo-700 transition-colors">{company.name}</h3>
                      <div className="flex items-center space-x-2 mt-0.5">
                        <span className="text-[11px] text-slate-400 font-mono bg-slate-100 px-1.5 py-0.5 rounded">#{company.id}</span>
                        {pendingCount > 0 && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                            {pendingCount} pend.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-0.5 flex-shrink-0">
                    <button onClick={(e) => copyLink(company.id, e)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition" title="Obtener enlace directo">
                      <LinkIcon className="w-4 h-4" />
                    </button>
                    <button onClick={(e) => handleCloneCompany(company, e)} className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition" title="Duplicar empresa">
                      <Copy className="w-4 h-4" />
                    </button>
                    <button onClick={(e) => handleConfirmDeleteCompany(company, e)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition" title="Eliminar empresa">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-5 bg-slate-50/50 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-500">Estructura</span>
                      <span className="font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200/80 tabular-nums">
                        {compUsers.length} colaboradores · {compLevels.length} módulos
                      </span>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1.5">
                        <span className="text-slate-500">Cumplimiento del curso</span>
                        <span className="text-indigo-600 tabular-nums font-bold">{compPct}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200/80 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 rounded-full transition-all duration-500" style={{ width: `${compPct}%` }} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/70">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tiempo Total</p>
                        <p className="text-xs font-mono font-extrabold text-slate-800 tabular-nums mt-0.5">{formatDuration(compTotalSecs)}</p>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/70">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Prom. / Colab.</p>
                        <p className="text-xs font-mono font-extrabold text-indigo-600 tabular-nums mt-0.5">{formatDuration(compAvgSecs)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 text-indigo-600 font-bold text-xs">
                    <span>Abrir Panel Administrativo</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// DASHBOARD INDEPENDIENTE: RENDIMIENTO GENERAL Y POR EMPRESA
// ============================================================================

function GlobalExecutiveDashboard({ companies, globalProgress, onSelectCompany, onGoToCompanies }) {
  const [selectedScope, setSelectedScope] = useState('all'); // 'all' | companyId
  const [sortBy, setSortBy] = useState('progress'); // 'progress' | 'time' | 'users'

  // Cálculo de métricas consolidadas por cada empresa
  const companySummaries = companies.map((comp) => {
    const users = comp.users || [];
    const levels = comp.levels || [];
    let passedSlots = 0;
    let studySecs = 0;
    let quizSecs = 0;
    let scoreSum = 0;
    let scoreCount = 0;
    let completedUsers = 0;
    let inProgressUsers = 0;

    users.forEach((u) => {
      const uProg = globalProgress ? (globalProgress[`${comp.id}_${u.id}`] || {}) : {};
      let userPassed = 0;
      let userHasActivity = false;

      levels.forEach((lvl) => {
        const st = uProg[lvl.id];
        if (!st) return;
        if (st.passed) {
          passedSlots += 1;
          userPassed += 1;
          userHasActivity = true;
        }
        if (typeof st.studyTimeSeconds === 'number' && st.studyTimeSeconds > 0) {
          studySecs += st.studyTimeSeconds;
          userHasActivity = true;
        }
        if (typeof st.timeSpentSeconds === 'number' && st.timeSpentSeconds > 0) {
          quizSecs += st.timeSpentSeconds;
          userHasActivity = true;
        }
        if (typeof st.score === 'number') {
          scoreSum += st.score;
          scoreCount += 1;
          userHasActivity = true;
        }
      });

      if (levels.length > 0 && userPassed === levels.length) completedUsers += 1;
      else if (userHasActivity) inProgressUsers += 1;
    });

    const totalSlots = users.length * levels.length;
    const progressPct = totalSlots > 0 ? Math.round((passedSlots / totalSlots) * 100) : 0;
    const totalSecs = studySecs + quizSecs;
    const avgSecsPerUser = users.length > 0 ? Math.round(totalSecs / users.length) : 0;
    const avgStudyPerUser = users.length > 0 ? Math.round(studySecs / users.length) : 0;
    const avgQuizPerUser = users.length > 0 ? Math.round(quizSecs / users.length) : 0;
    const avgScore = scoreCount > 0 ? Math.round((scoreSum / scoreCount) * 10) / 10 : null;
    const normalizedScorePct = scoreCount > 0 && comp.settings?.maxScore
      ? Math.round(((scoreSum / scoreCount) / comp.settings.maxScore) * 100)
      : null;

    return {
      company: comp,
      usersCount: users.length,
      levelsCount: levels.length,
      passedSlots,
      totalSlots,
      progressPct,
      completedUsers,
      inProgressUsers,
      notStartedUsers: Math.max(0, users.length - completedUsers - inProgressUsers),
      studySecs,
      quizSecs,
      totalSecs,
      avgSecsPerUser,
      avgStudyPerUser,
      avgQuizPerUser,
      avgScore,
      normalizedScorePct
    };
  });

  const scopedSummaries = selectedScope === 'all'
    ? companySummaries
    : companySummaries.filter((c) => c.company.id === selectedScope);

  const totals = scopedSummaries.reduce(
    (acc, item) => {
      acc.users += item.usersCount;
      acc.levels += item.levelsCount;
      acc.passedSlots += item.passedSlots;
      acc.totalSlots += item.totalSlots;
      acc.completedUsers += item.completedUsers;
      acc.inProgressUsers += item.inProgressUsers;
      acc.notStartedUsers += item.notStartedUsers;
      acc.studySecs += item.studySecs;
      acc.quizSecs += item.quizSecs;
      acc.totalSecs += item.totalSecs;
      if (item.normalizedScorePct !== null) {
        acc.scorePctSum += item.normalizedScorePct;
        acc.scorePctCount += 1;
      }
      return acc;
    },
    {
      users: 0,
      levels: 0,
      passedSlots: 0,
      totalSlots: 0,
      completedUsers: 0,
      inProgressUsers: 0,
      notStartedUsers: 0,
      studySecs: 0,
      quizSecs: 0,
      totalSecs: 0,
      scorePctSum: 0,
      scorePctCount: 0
    }
  );

  const overallProgressPct = totals.totalSlots > 0 ? Math.round((totals.passedSlots / totals.totalSlots) * 100) : 0;
  const overallAvgSecsPerUser = totals.users > 0 ? Math.round(totals.totalSecs / totals.users) : 0;
  const overallAvgScorePct = totals.scorePctCount > 0 ? Math.round(totals.scorePctSum / totals.scorePctCount) : 0;

  const sortedSummaries = [...scopedSummaries].sort((a, b) => {
    if (sortBy === 'time') return b.totalSecs - a.totalSecs;
    if (sortBy === 'users') return b.usersCount - a.usersCount;
    return b.progressPct - a.progressPct || b.usersCount - a.usersCount;
  });

  const maxCompanyTotalSecs = Math.max(1, ...scopedSummaries.map((c) => c.totalSecs));

  // Desglose por módulo si se filtró una empresa específica
  const selectedCompanyObj = selectedScope !== 'all' ? companies.find((c) => c.id === selectedScope) : null;
  const selectedCompanyModules = selectedCompanyObj
    ? (selectedCompanyObj.levels || []).map((lvl, idx) => {
        const users = selectedCompanyObj.users || [];
        let passed = 0;
        let studySum = 0;
        let quizSum = 0;
        let scoreSum = 0;
        let scoreCount = 0;

        users.forEach((u) => {
          const st = globalProgress ? globalProgress[`${selectedCompanyObj.id}_${u.id}`]?.[lvl.id] : null;
          if (!st) return;
          if (st.passed) passed += 1;
          if (typeof st.studyTimeSeconds === 'number') studySum += st.studyTimeSeconds;
          if (typeof st.timeSpentSeconds === 'number') quizSum += st.timeSpentSeconds;
          if (typeof st.score === 'number') {
            scoreSum += st.score;
            scoreCount += 1;
          }
        });

        const total = studySum + quizSum;
        return {
          id: lvl.id,
          index: idx + 1,
          title: lvl.title,
          passed,
          pct: users.length > 0 ? Math.round((passed / users.length) * 100) : 0,
          avgScore: scoreCount > 0 ? Math.round((scoreSum / scoreCount) * 10) / 10 : null,
          studySum,
          quizSum,
          total,
          avgTotal: users.length > 0 ? Math.round(total / users.length) : 0
        };
      })
    : [];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Cabecera Ejecutiva + Filtro por Empresa */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white shadow-lg shadow-slate-900/10">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-20 w-64 h-64 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-semibold mb-3">
              <LayoutDashboard className="w-3.5 h-3.5 text-emerald-400" />
              <span>Centro de Control Analítico</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              {selectedCompanyObj ? `Rendimiento: ${selectedCompanyObj.name}` : 'Dashboard Global de Rendimiento'}
            </h2>
            <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
              {selectedCompanyObj
                ? `Métricas detalladas de avance, calificaciones y tiempos de ${selectedCompanyObj.name}.`
                : `Vista consolidada del desempeño general y comparativa entre las ${companies.length} empresas activas.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2 backdrop-blur-sm">
              <Filter className="w-4 h-4 text-indigo-300 flex-shrink-0" />
              <select
                value={selectedScope}
                onChange={(e) => setSelectedScope(e.target.value)}
                className="bg-transparent text-white text-xs sm:text-sm font-bold focus:outline-none cursor-pointer pr-2"
              >
                <option value="all" className="text-slate-900">Todas las empresas (General)</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id} className="text-slate-900">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedCompanyObj ? (
              <button
                type="button"
                onClick={() => onSelectCompany(selectedCompanyObj.id)}
                className="inline-flex items-center space-x-2 bg-white text-slate-900 hover:bg-indigo-50 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <span>Administrar Empresa</span>
                <ChevronRight className="w-4 h-4 text-indigo-600" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToCompanies}
                className="inline-flex items-center space-x-2 bg-white/10 hover:bg-white/20 text-white border border-white/15 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition"
              >
                <Building className="w-4 h-4" />
                <span>Ver Portales</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4 Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Avance Consolidado</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-slate-900 tabular-nums">{overallProgressPct}%</span>
            <span className="text-xs font-semibold text-emerald-600 tabular-nums">{totals.passedSlots}/{totals.totalSlots} mód.</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            <strong className="text-slate-800">{totals.completedUsers}</strong> completados · <strong className="text-indigo-600">{totals.inProgressUsers}</strong> en curso
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 to-indigo-500" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Colaboradores</span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 tabular-nums">{totals.users}</div>
          <p className="text-xs text-slate-500 mt-2">
            En <strong className="text-slate-800">{scopedSummaries.length}</strong> {scopedSummaries.length === 1 ? 'empresa' : 'empresas'} · {totals.levels} módulos
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 to-indigo-600" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Tiempo Total Invertido</span>
            <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono tabular-nums text-slate-900">{formatDuration(totals.totalSecs)}</div>
          <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px] font-semibold font-mono">
            <span className="text-violet-700 bg-violet-50 px-2 py-0.5 rounded-md">Est: {formatDuration(totals.studySecs)}</span>
            <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">Prb: {formatDuration(totals.quizSecs)}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Eficiencia / Promedio</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black font-mono tabular-nums text-slate-900">{formatDuration(overallAvgSecsPerUser)}</span>
            <span className="text-xs font-semibold text-slate-400">/ colab.</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Rendimiento promedio: <strong className="text-emerald-600">{overallAvgScorePct}%</strong>
          </p>
        </div>
      </div>

      {/* Comparativa Visual por Empresa */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Avance por Empresa</h3>
              <p className="text-xs text-slate-500 mt-0.5">Porcentaje de cumplimiento del curso</p>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none"
            >
              <option value="progress">Ordenar por Avance</option>
              <option value="time">Ordenar por Tiempo</option>
              <option value="users">Ordenar por Colaboradores</option>
            </select>
          </div>

          <div className="space-y-4">
            {sortedSummaries.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-8">No hay empresas registradas.</p>
            ) : (
              sortedSummaries.map((item) => (
                <div
                  key={item.company.id}
                  onClick={() => setSelectedScope(selectedScope === item.company.id ? 'all' : item.company.id)}
                  className="cursor-pointer group space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 group-hover:text-indigo-600 transition truncate pr-2">
                      {item.company.name}
                    </span>
                    <span className="font-extrabold text-indigo-600 tabular-nums flex-shrink-0">
                      {item.progressPct}% <span className="text-slate-400 font-semibold">({item.completedUsers}/{item.usersCount} al 100%)</span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-600 to-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${item.progressPct}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Tiempos por Empresa</h3>
              <p className="text-xs text-slate-500 mt-0.5">Estudio vs. Pruebas acumuladas</p>
            </div>
            <div className="flex items-center space-x-3 text-[11px] font-bold">
              <span className="flex items-center space-x-1 text-slate-600"><span className="w-2.5 h-2.5 rounded-sm bg-violet-500" /><span>Estudio</span></span>
              <span className="flex items-center space-x-1 text-slate-600"><span className="w-2.5 h-2.5 rounded-sm bg-indigo-600" /><span>Pruebas</span></span>
            </div>
          </div>

          <div className="space-y-4">
            {sortedSummaries.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-8">No hay datos de tiempo registrados.</p>
            ) : (
              sortedSummaries.map((item) => {
                const studyPct = Math.round((item.studySecs / maxCompanyTotalSecs) * 100);
                const quizPct = Math.round((item.quizSecs / maxCompanyTotalSecs) * 100);
                return (
                  <div key={item.company.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 truncate pr-2">{item.company.name}</span>
                      <span className="font-mono font-bold text-slate-700 tabular-nums flex-shrink-0">
                        {formatDuration(item.totalSecs)}{' '}
                        <span className="text-[11px] text-indigo-600 font-semibold">(Prom: {formatDuration(item.avgSecsPerUser)})</span>
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                      {item.studySecs > 0 && (
                        <div className="h-full bg-violet-500" style={{ width: `${Math.max(studyPct, 2)}%` }} />
                      )}
                      {item.quizSecs > 0 && (
                        <div className="h-full bg-indigo-600" style={{ width: `${Math.max(quizPct, 2)}%` }} />
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Tabla Comparativa por Empresa */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">Rendimiento Detallado por Empresa</h3>
            <p className="text-xs text-slate-500 mt-0.5">Haz clic en "Abrir" para ingresar directamente al panel de esa empresa</p>
          </div>
          {selectedScope !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedScope('all')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-lg transition"
            >
              Ver todas las empresas
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-5">Empresa</th>
                <th className="py-3.5 px-4">Colab.</th>
                <th className="py-3.5 px-4">Avance</th>
                <th className="py-3.5 px-4">Nota Prom.</th>
                <th className="py-3.5 px-4">Estudio (Tot / Prom)</th>
                <th className="py-3.5 px-4">Pruebas (Tot / Prom)</th>
                <th className="py-3.5 px-4">Tiempo Total</th>
                <th className="py-3.5 px-5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {sortedSummaries.map((item) => (
                <tr key={item.company.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden p-1 flex-shrink-0">
                        {item.company.logoUrl ? (
                          <img src={item.company.logoUrl} alt={item.company.name} className="w-full h-full object-contain" />
                        ) : (
                          <Building className="w-4 h-4 text-indigo-600" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{item.company.name}</p>
                        <p className="text-[11px] text-slate-400">{item.levelsCount} módulos · #{item.company.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-700 tabular-nums">
                    {item.usersCount}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center space-x-2 min-w-[120px]">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${item.progressPct}%` }} />
                      </div>
                      <span className="font-bold text-slate-800 tabular-nums">{item.progressPct}%</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-bold tabular-nums">
                    {item.avgScore !== null ? (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                        {item.avgScore} / {item.company.settings?.maxScore || 100}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">
                    <div className="font-bold text-violet-700">{formatDuration(item.studySecs)}</div>
                    <div className="text-[11px] text-slate-400">Prom: {formatDuration(item.avgStudyPerUser)}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">
                    <div className="font-bold text-indigo-700">{formatDuration(item.quizSecs)}</div>
                    <div className="text-[11px] text-slate-400">Prom: {formatDuration(item.avgQuizPerUser)}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums font-black text-slate-900">
                    {formatDuration(item.totalSecs)}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectCompany(item.company.id)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-bold transition"
                    >
                      <span>Abrir</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Desglose por Módulos cuando se selecciona una empresa específica */}
      {selectedCompanyObj && selectedCompanyModules.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden animate-in fade-in duration-200">
          <div className="p-5 sm:p-6 border-b border-slate-100">
            <h3 className="text-base font-extrabold text-slate-900">Desglose de Módulos · {selectedCompanyObj.name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">Avance y tiempos acumulados en cada módulo de esta empresa</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Módulo</th>
                  <th className="py-3 px-4">Aprobación</th>
                  <th className="py-3 px-4">Nota Prom.</th>
                  <th className="py-3 px-4">Estudio</th>
                  <th className="py-3 px-4">Pruebas</th>
                  <th className="py-3 px-5">Total / Promedio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {selectedCompanyModules.map((mod) => (
                  <tr key={mod.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-bold text-slate-800">M{mod.index}: {mod.title}</td>
                    <td className="py-3 px-4 font-bold text-emerald-700 tabular-nums">{mod.pct}% ({mod.passed}/{(selectedCompanyObj.users || []).length})</td>
                    <td className="py-3 px-4 font-bold text-slate-700 tabular-nums">
                      {mod.avgScore !== null ? `${mod.avgScore} / ${selectedCompanyObj.settings?.maxScore || 100}` : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-violet-700 font-semibold">{formatDuration(mod.studySum)}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-indigo-700 font-semibold">{formatDuration(mod.quizSum)}</td>
                    <td className="py-3 px-5 font-mono tabular-nums">
                      <span className="font-black text-slate-900">{formatDuration(mod.total)}</span>
                      <span className="text-slate-400 ml-2">(Prom: {formatDuration(mod.avgTotal)})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// PANEL DE ADMINISTRACIÓN DE EMPRESA (DASHBOARD + GESTIÓN)
// ============================================================================

function AdminDashboard({ company, onUpdateCompany, onBack, companies, showDialog, globalProgress, onUpdateProgress }) {
  const [editingLevel, setEditingLevel] = useState(null);
  const [printingUserCerts, setPrintingUserCerts] = useState(null);
  const [printingCompanyReport, setPrintingCompanyReport] = useState(false);
  const [bulkDate, setBulkDate] = useState('');
  const [expandedTimeUsers, setExpandedTimeUsers] = useState({});
  const [activeAdminTab, setActiveAdminTab] = useState('dashboard');
  const [userSearch, setUserSearch] = useState('');

  const toggleUserTimeDetails = (userId) => {
    setExpandedTimeUsers(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdateCompany({ ...company, logoUrl: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const addNewLevel = () => {
    const newLevel = { id: `lvl-${Date.now()}`, title: 'Nuevo Módulo', content: '', materials: [], questions: [] };
    onUpdateCompany({ ...company, levels: [...company.levels, newLevel] });
    setEditingLevel(newLevel);
  };

  const deleteLevel = (id) => {
    const lvl = company.levels.find(l => l.id === id);
    showDialog({
      type: 'confirm',
      variant: 'danger',
      title: 'Eliminar Módulo',
      message: `¿Seguro que deseas eliminar "${lvl?.title || 'este módulo'}" y todo su material y preguntas? Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar módulo',
      onConfirm: () => onUpdateCompany({ ...company, levels: company.levels.filter(l => l.id !== id) })
    });
  };

  const saveLevel = (updatedLevel) => {
    onUpdateCompany({ ...company, levels: company.levels.map(l => l.id === updatedLevel.id ? updatedLevel : l) });
    setEditingLevel(null);
  };

  const approveRequest = (req) => {
    const newUser = { id: `u-${Date.now()}`, name: req.name, cedula: req.cedula, phone: req.phone, email: req.email, password: req.password };
    onUpdateCompany({
      ...company,
      users: [...(company.users || []), newUser],
      pendingRequests: (company.pendingRequests || []).filter(r => r.id !== req.id)
    });
  };

  const rejectRequest = (req) => {
    showDialog({
      type: 'confirm',
      variant: 'danger',
      title: 'Rechazar Solicitud',
      message: `¿Estás seguro de rechazar y eliminar la solicitud de acceso de "${req.name}"?`,
      confirmLabel: 'Rechazar solicitud',
      onConfirm: () => {
        onUpdateCompany({
          ...company,
          pendingRequests: (company.pendingRequests || []).filter(r => r.id !== req.id)
        });
      }
    });
  };

  const importBank = () => {
    const otherCompanies = companies.filter(c => c.id !== company.id && (c.levels || []).length > 0);
    if (otherCompanies.length === 0) {
      showDialog({ type: 'alert', title: 'Sin bancos disponibles', message: 'No hay otras empresas con módulos configurados para importar.' });
      return;
    }
    const companyListText = otherCompanies.map((c, i) => `${i + 1}. ${c.name} (${c.levels.length} módulos)`).join('\n');
    showDialog({
      type: 'prompt',
      title: 'Importar Banco de Módulos',
      message: `Escribe el NÚMERO de la empresa desde la que deseas importar:\n\n${companyListText}`,
      placeholder: 'Ej: 1',
      onConfirm: (val) => {
        const index = parseInt(val, 10) - 1;
        if (!isNaN(index) && otherCompanies[index]) {
          const sourceCompany = otherCompanies[index];
          const copiedLevels = JSON.parse(JSON.stringify(sourceCompany.levels)).map(lvl => ({
            ...lvl,
            id: `lvl-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`
          }));
          onUpdateCompany({ ...company, levels: [...company.levels, ...copiedLevels] });
        }
      }
    });
  };

  const handleUpdateCertDate = (user, levelId, dateValue) => {
    if (!dateValue) return;
    const isoDate = new Date(`${dateValue}T12:00:00`).toISOString();
    const progKey = `${company.id}_${user.id}`;
    const existingProg = globalProgress ? (globalProgress[progKey] || {}) : {};
    const updatedProg = {
      ...existingProg,
      [levelId]: {
        ...(existingProg[levelId] || {}),
        completedAt: isoDate
      }
    };
    onUpdateProgress(progKey, updatedProg);
    setPrintingUserCerts(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        certs: prev.certs.map(c =>
          c.level.id === levelId
            ? { ...c, status: { ...c.status, completedAt: isoDate } }
            : c
        )
      };
    });
  };

  const handleUpdateAllCertDates = (user, dateValue) => {
    if (!dateValue || !printingUserCerts) return;
    const isoDate = new Date(`${dateValue}T12:00:00`).toISOString();
    const progKey = `${company.id}_${user.id}`;
    const existingProg = globalProgress ? (globalProgress[progKey] || {}) : {};
    const updatedProg = { ...existingProg };
    printingUserCerts.certs.forEach(c => {
      updatedProg[c.level.id] = {
        ...(updatedProg[c.level.id] || c.status),
        completedAt: isoDate
      };
    });
    onUpdateProgress(progKey, updatedProg);
    setPrintingUserCerts(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        certs: prev.certs.map(c => ({
          ...c,
          status: { ...c.status, completedAt: isoDate }
        }))
      };
    });
  };

  const handleDownloadReport = () => {
    let csvContent = '\uFEFF';
    const baseHeaders = [
      'Colaborador',
      'Cédula',
      'Correo Electrónico',
      'Niveles Aprobados',
      'Tiempo Total Estudio',
      'Tiempo Total Pruebas',
      'Tiempo Total General'
    ];
    const levelHeaders = company.levels.map((l, i) => `Nivel ${i + 1}: ${l.title}`);
    csvContent += [...baseHeaders, ...levelHeaders].join(';') + '\n';

    if (!company.users || company.users.length === 0) {
      showDialog({ type: 'alert', title: 'Sin datos', message: 'No hay colaboradores para exportar.' });
      return;
    }

    company.users.forEach(user => {
      const userProg = globalProgress ? (globalProgress[`${company.id}_${user.id}`] || {}) : {};
      let passedCount = 0;
      let totalQuizSeconds = 0;
      let totalStudySeconds = 0;
      const levelData = company.levels.map(lvl => {
        const status = userProg[lvl.id];
        if (status) {
          if (status.passed) passedCount++;
          if (typeof status.timeSpentSeconds === 'number') totalQuizSeconds += status.timeSpentSeconds;
          if (typeof status.studyTimeSeconds === 'number') totalStudySeconds += status.studyTimeSeconds;
          const quizText = typeof status.timeSpentSeconds === 'number' ? `Prueba: ${formatDuration(status.timeSpentSeconds)}` : '';
          const studyText = typeof status.studyTimeSeconds === 'number' ? `Estudio: ${formatDuration(status.studyTimeSeconds)}` : '';
          const matDetails = (lvl.materials || [])
            .map(mat => {
              const secs = status.materialTimes?.[mat.id];
              return typeof secs === 'number' && secs > 0 ? `${mat.title || mat.type}: ${formatDuration(secs)}` : null;
            })
            .filter(Boolean)
            .join(', ');
          const timeParts = [studyText, matDetails ? `[${matDetails}]` : '', quizText].filter(Boolean).join(' | ');
          if (typeof status.score === 'number') {
            return `${status.score} (${status.passed ? 'Aprobado' : 'Reprobado'}${timeParts ? ' - ' + timeParts : ''})`;
          }
          return `Pendiente${timeParts ? ' (' + timeParts + ')' : ''}`;
        }
        return 'Pendiente';
      });

      const row = [
        user.name,
        user.cedula,
        user.email,
        `${passedCount} de ${company.levels.length}`,
        formatDuration(totalStudySeconds),
        formatDuration(totalQuizSeconds),
        formatDuration(totalStudySeconds + totalQuizSeconds),
        ...levelData
      ];
      csvContent += row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Reporte_${company.name.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (editingLevel) {
    return (
      <LevelEditor
        level={editingLevel}
        onSave={saveLevel}
        onCancel={() => setEditingLevel(null)}
        showDialog={showDialog}
      />
    );
  }

  if (printingUserCerts) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm print:hidden space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <button
              onClick={() => { setPrintingUserCerts(null); setBulkDate(''); }}
              className="inline-flex items-center space-x-2 text-slate-600 hover:text-indigo-600 font-semibold text-sm transition"
            >
              <ArrowLeft className="w-4 h-4" /> <span>Volver al Panel</span>
            </button>
            <div className="text-center">
              <h3 className="font-extrabold text-slate-900">Certificados de {printingUserCerts.user.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ajusta las fechas si lo requieres y haz clic en "Descargar PDF"
              </p>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center space-x-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-5 py-2.5 rounded-xl hover:from-indigo-700 hover:to-violet-700 font-bold text-sm shadow-md shadow-indigo-500/20 transition"
            >
              <Printer className="w-4 h-4" /> <span>Descargar PDF ({printingUserCerts.certs.length})</span>
            </button>
          </div>

          {printingUserCerts.certs.length > 1 && (
            <div className="pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-indigo-50/70 border border-indigo-100 p-3.5 rounded-xl">
              <div className="flex items-center space-x-2 text-xs sm:text-sm font-bold text-indigo-950">
                <Calendar className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                <span>Aplicar misma fecha a los {printingUserCerts.certs.length} certificados:</span>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="date"
                  value={bulkDate}
                  onChange={(e) => setBulkDate(e.target.value)}
                  className="px-3 py-1.5 border border-indigo-200 rounded-lg text-sm bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
                <button
                  onClick={() => handleUpdateAllCertDates(printingUserCerts.user, bulkDate)}
                  disabled={!bulkDate}
                  className="px-4 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 disabled:opacity-40 transition"
                >
                  Aplicar a todos
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-8 print:space-y-0">
          {printingUserCerts.certs.map((item, idx) => (
            <div
              key={item.level.id}
              className={idx < printingUserCerts.certs.length - 1 ? 'print:break-after-page' : ''}
              style={idx < printingUserCerts.certs.length - 1 ? { pageBreakAfter: 'always' } : {}}
            >
              <div className="mb-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border border-slate-200/80 px-4 py-2.5 rounded-xl shadow-sm print:hidden">
                <span className="text-xs font-bold text-slate-800 truncate">
                  {idx + 1}. {item.level.title}
                </span>
                <div className="flex items-center space-x-2 flex-shrink-0">
                  <label className="text-xs font-semibold text-slate-500 flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Fecha:</span>
                  </label>
                  <input
                    type="date"
                    value={toDateInputValue(item.status.completedAt)}
                    onChange={(e) => handleUpdateCertDate(printingUserCerts.user, item.level.id, e.target.value)}
                    className="px-2.5 py-1 border border-slate-300 rounded-lg text-xs font-semibold bg-slate-50 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              </div>

              <Certificate
                userName={printingUserCerts.user.name}
                companyName={company.name}
                companyLogo={company.logoUrl}
                levelTitle={item.level.title}
                score={item.status.score}
                maxScore={company.settings.maxScore}
                date={item.status.completedAt || new Date().toISOString()}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const getInitials = (name = '') => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  // --- CÁLCULO DE INDICADORES DEL DASHBOARD ---
  const companyUsers = company.users || [];
  const companyLevels = company.levels || [];
  const totalCompanyUsers = companyUsers.length;
  const totalCompanyLevels = companyLevels.length;

  let globalScoreSum = 0;
  let globalScoreCount = 0;

  const moduleAnalytics = companyLevels.map((lvl, index) => {
    let passedCount = 0;
    let studySum = 0;
    let studyParticipants = 0;
    let quizSum = 0;
    let quizParticipants = 0;
    let activeParticipants = 0;
    let scoreSum = 0;
    let scoreCount = 0;

    companyUsers.forEach((u) => {
      const st = globalProgress ? (globalProgress[`${company.id}_${u.id}`]?.[lvl.id] || null) : null;
      if (!st) return;
      if (st.passed) passedCount += 1;

      if (typeof st.score === 'number') {
        scoreSum += st.score;
        scoreCount += 1;
        globalScoreSum += st.score;
        globalScoreCount += 1;
      }

      const hasStudy = typeof st.studyTimeSeconds === 'number' && st.studyTimeSeconds > 0;
      const hasQuiz = typeof st.timeSpentSeconds === 'number' && st.timeSpentSeconds > 0;

      if (hasStudy) {
        studySum += st.studyTimeSeconds;
        studyParticipants += 1;
      }
      if (hasQuiz) {
        quizSum += st.timeSpentSeconds;
        quizParticipants += 1;
      }
      if (hasStudy || hasQuiz) activeParticipants += 1;
    });

    const totalSum = studySum + quizSum;
    const completionPct = totalCompanyUsers > 0 ? Math.round((passedCount / totalCompanyUsers) * 100) : 0;

    return {
      id: lvl.id,
      index: index + 1,
      title: lvl.title,
      passedCount,
      completionPct,
      avgScore: scoreCount > 0 ? Math.round((scoreSum / scoreCount) * 10) / 10 : null,
      scoreCount,
      studySum,
      avgStudy: studyParticipants > 0 ? Math.round(studySum / studyParticipants) : 0,
      studyParticipants,
      quizSum,
      avgQuiz: quizParticipants > 0 ? Math.round(quizSum / quizParticipants) : 0,
      quizParticipants,
      totalSum,
      avgTotal: activeParticipants > 0 ? Math.round(totalSum / activeParticipants) : 0,
      activeParticipants
    };
  });

  const companyTotalStudySeconds = moduleAnalytics.reduce((acc, m) => acc + m.studySum, 0);
  const companyTotalQuizSeconds = moduleAnalytics.reduce((acc, m) => acc + m.quizSum, 0);
  const companyTotalCombinedSeconds = companyTotalStudySeconds + companyTotalQuizSeconds;
  const totalPassedSlots = moduleAnalytics.reduce((acc, m) => acc + m.passedCount, 0);
  const totalPossibleSlots = totalCompanyUsers * totalCompanyLevels;
  const courseCompletionPct = totalPossibleSlots > 0 ? Math.round((totalPassedSlots / totalPossibleSlots) * 100) : 0;
  const globalAvgScore = globalScoreCount > 0 ? Math.round((globalScoreSum / globalScoreCount) * 10) / 10 : 0;
  const maxModuleTotalSeconds = Math.max(1, ...moduleAnalytics.map((m) => m.totalSum));

  const collaboratorAnalytics = companyUsers.map((u) => {
    const uProg = globalProgress ? (globalProgress[`${company.id}_${u.id}`] || {}) : {};
    let passedCount = 0;
    let studySecs = 0;
    let quizSecs = 0;
    let scoreSum = 0;
    let scoreCount = 0;

    companyLevels.forEach((lvl) => {
      const st = uProg[lvl.id];
      if (!st) return;
      if (st.passed) passedCount += 1;
      if (typeof st.studyTimeSeconds === 'number') studySecs += st.studyTimeSeconds;
      if (typeof st.timeSpentSeconds === 'number') quizSecs += st.timeSpentSeconds;
      if (typeof st.score === 'number') {
        scoreSum += st.score;
        scoreCount += 1;
      }
    });

    const progressPct = totalCompanyLevels > 0 ? Math.round((passedCount / totalCompanyLevels) * 100) : 0;
    const totalSecs = studySecs + quizSecs;
    let status = 'Sin iniciar';
    if (totalCompanyLevels > 0 && passedCount === totalCompanyLevels) status = 'Completado';
    else if (passedCount > 0 || totalSecs > 0 || scoreCount > 0) status = 'En progreso';

    return {
      user: u,
      passedCount,
      progressPct,
      studySecs,
      quizSecs,
      totalSecs,
      avgScore: scoreCount > 0 ? Math.round((scoreSum / scoreCount) * 10) / 10 : null,
      status
    };
  }).sort((a, b) => b.progressPct - a.progressPct || b.totalSecs - a.totalSecs);

  const usersCompletedAllModules = collaboratorAnalytics.filter((c) => c.status === 'Completado').length;
  const usersInProgress = collaboratorAnalytics.filter((c) => c.status === 'En progreso').length;
  const usersNotStarted = collaboratorAnalytics.filter((c) => c.status === 'Sin iniciar').length;

  const avgStudyPerCollaborator = totalCompanyUsers > 0 ? Math.round(companyTotalStudySeconds / totalCompanyUsers) : 0;
  const avgQuizPerCollaborator = totalCompanyUsers > 0 ? Math.round(companyTotalQuizSeconds / totalCompanyUsers) : 0;
  const avgTotalPerCollaborator = totalCompanyUsers > 0 ? Math.round(companyTotalCombinedSeconds / totalCompanyUsers) : 0;

  const donutRadius = 54;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutStrokeOffset = donutCircumference - (courseCompletionPct / 100) * donutCircumference;

  const filteredManagementUsers = companyUsers.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.cedula || '').toLowerCase().includes(q)
    );
  });

  if (printingCompanyReport) {
    return (
      <CompanyManagementReport
        company={company}
        globalProgress={globalProgress}
        moduleAnalytics={moduleAnalytics}
        collaboratorAnalytics={collaboratorAnalytics}
        summary={{
          totalCompanyUsers,
          totalCompanyLevels,
          courseCompletionPct,
          totalPassedSlots,
          totalPossibleSlots,
          usersCompletedAllModules,
          usersInProgress,
          usersNotStarted,
          companyTotalStudySeconds,
          companyTotalQuizSeconds,
          companyTotalCombinedSeconds,
          avgStudyPerCollaborator,
          avgQuizPerCollaborator,
          avgTotalPerCollaborator,
          globalAvgScore,
          globalScoreCount
        }}
        onBack={() => setPrintingCompanyReport(false)}
      />
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Cabecera de Empresa + Navegación por Pestañas */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4 min-w-0">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 text-slate-500 flex items-center justify-center transition flex-shrink-0"
            title="Volver a empresas"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="relative group flex-shrink-0">
            <label className="cursor-pointer block relative" title="Subir o cambiar Logo de la Empresa">
              {company.logoUrl ? (
                <img src={company.logoUrl} alt="Logo" className="w-14 h-14 object-contain bg-white rounded-xl border border-slate-200 p-1.5 shadow-sm" />
              ) : (
                <div className="w-14 h-14 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
                  <Building className="w-7 h-7" />
                </div>
              )}
              <div className="absolute inset-0 bg-slate-900/60 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Upload className="w-5 h-5 text-white" />
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            </label>
          </div>

          <div className="min-w-0">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight uppercase truncate">
              {company.name}
            </h2>
            <p className="text-xs font-bold text-indigo-600 tracking-wider uppercase mt-0.5">
              Panel de Administración · ID #{company.id}
            </p>
          </div>
        </div>

        {/* Pestañas Segmentadas */}
        <div className="flex items-center bg-slate-100/90 p-1.5 rounded-xl border border-slate-200/80 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveAdminTab('dashboard')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
              activeAdminTab === 'dashboard'
                ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/70'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart className="w-4 h-4" />
            <span>Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveAdminTab('management')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
              activeAdminTab === 'management'
                ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/70'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Gestión del Portal</span>
            {(company.pendingRequests || []).length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white">
                {company.pendingRequests.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* =====================================================================
          PESTAÑA 1: DASHBOARD EJECUTIVO
         ===================================================================== */}
      {activeAdminTab === 'dashboard' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Banner Ejecutivo */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white shadow-lg shadow-slate-900/10">
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
            <div className="absolute -left-16 -bottom-20 w-64 h-64 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div>
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-semibold mb-3">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Analítica en Tiempo Real</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Dashboard Ejecutivo de Capacitación
                </h3>
                <p className="text-sm text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
                  Supervisión consolidada del avance del curso, tiempos invertidos y desempeño de los <strong className="text-white">{totalCompanyUsers} colaboradores</strong> en <strong className="text-white">{totalCompanyLevels} módulos</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setPrintingCompanyReport(true)}
                  className="inline-flex items-center space-x-2 bg-indigo-600 text-white hover:bg-indigo-500 border border-indigo-400/40 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition"
                >
                  <FileText className="w-4 h-4" />
                  <span>Reporte Gerencial PDF</span>
                </button>
                <button
                  onClick={handleDownloadReport}
                  className="inline-flex items-center space-x-2 bg-white text-slate-900 hover:bg-indigo-50 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition"
                >
                  <Download className="w-4 h-4 text-indigo-600" />
                  <span>Exportar Reporte CSV</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4 Tarjetas KPI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500" />
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Avance Global</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-slate-900 tabular-nums">{courseCompletionPct}%</span>
                <span className="text-xs font-semibold text-emerald-600 tabular-nums">{totalPassedSlots}/{totalPossibleSlots} mód.</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                <strong className="text-slate-800">{usersCompletedAllModules} de {totalCompanyUsers}</strong> completaron el 100%
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-blue-600" />
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Tiempo Total Empresa</span>
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-black font-mono tabular-nums text-slate-900">
                {formatDuration(companyTotalCombinedSeconds)}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px] font-semibold font-mono">
                <span className="text-violet-700 bg-violet-50 px-2 py-0.5 rounded-md">Est: {formatDuration(companyTotalStudySeconds)}</span>
                <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">Prb: {formatDuration(companyTotalQuizSeconds)}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Promedio / Colaborador</span>
                <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-black font-mono tabular-nums text-slate-900">
                {formatDuration(avgTotalPerCollaborator)}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px] font-semibold font-mono">
                <span className="text-violet-700 bg-violet-50 px-2 py-0.5 rounded-md">Est: {formatDuration(avgStudyPerCollaborator)}</span>
                <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">Prb: {formatDuration(avgQuizPerCollaborator)}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Nota Promedio</span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Target className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline space-x-1.5 tabular-nums">
                <span className="text-3xl font-black text-slate-900">{globalAvgScore}</span>
                <span className="text-sm font-bold text-slate-400">/ {company.settings.maxScore}</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Aprobación: <strong className="text-slate-800">{company.settings.passingScore} pts</strong> ({globalScoreCount} eval.)
              </p>
            </div>
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Donut Chart */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <h4 className="text-base font-extrabold text-slate-900">Estado de Avance</h4>
                <p className="text-xs text-slate-500 mt-0.5">Distribución de {totalCompanyUsers} colaboradores</p>
              </div>

              <div className="flex items-center justify-center my-6">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-36 h-36 -rotate-90" viewBox="0 0 128 128">
                    <circle cx="64" cy="64" r={donutRadius} fill="none" stroke="#f1f5f9" strokeWidth="12" />
                    <circle
                      cx="64"
                      cy="64"
                      r={donutRadius}
                      fill="none"
                      stroke="url(#progressGradient)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={donutCircumference}
                      strokeDashoffset={donutStrokeOffset}
                      className="transition-all duration-700 ease-out"
                    />
                    <defs>
                      <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#4f46e5" />
                        <stop offset="100%" stopColor="#10b981" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-3xl font-black text-slate-900 tabular-nums">{courseCompletionPct}%</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Completado</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center space-x-2 font-semibold text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>Completado (100%)</span>
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">{usersCompletedAllModules}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center space-x-2 font-semibold text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                    <span>En progreso</span>
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">{usersInProgress}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center space-x-2 font-semibold text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                    <span>Sin iniciar</span>
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">{usersNotStarted}</span>
                </div>
              </div>
            </div>

            {/* Barras Apiladas */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                  <h4 className="text-base font-extrabold text-slate-900">Tiempos Acumulados por Módulo</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Comparativa visual entre estudio del material y evaluaciones</p>
                </div>
                <div className="flex items-center space-x-4 text-xs font-semibold">
                  <span className="flex items-center space-x-1.5 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-sm bg-violet-500" />
                    <span>Estudio</span>
                  </span>
                  <span className="flex items-center space-x-1.5 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600" />
                    <span>Pruebas</span>
                  </span>
                </div>
              </div>

              {moduleAnalytics.length === 0 ? (
                <div className="flex-1 flex items-center justify-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
                  No hay módulos registrados para graficar.
                </div>
              ) : (
                <div className="space-y-4 flex-1 flex flex-col justify-center">
                  {moduleAnalytics.map((mod) => {
                    const studyBarPct = Math.round((mod.studySum / maxModuleTotalSeconds) * 100);
                    const quizBarPct = Math.round((mod.quizSum / maxModuleTotalSeconds) * 100);
                    return (
                      <div key={mod.id} className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center space-x-2 min-w-0">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[11px] flex-shrink-0">
                              M{mod.index}
                            </span>
                            <span className="font-bold text-slate-800 truncate">{mod.title}</span>
                          </div>
                          <div className="flex items-center space-x-2.5 font-mono tabular-nums flex-shrink-0">
                            <span className="text-slate-900 font-bold">Total: {formatDuration(mod.totalSum)}</span>
                            <span className="text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded-md">
                              Prom: {formatDuration(mod.avgTotal)}
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                          {mod.studySum > 0 && (
                            <div
                              className="h-full bg-violet-500 transition-all duration-500"
                              style={{ width: `${Math.max(studyBarPct, 2)}%` }}
                              title={`Estudio: ${formatDuration(mod.studySum)} (Prom: ${formatDuration(mod.avgStudy)})`}
                            />
                          )}
                          {mod.quizSum > 0 && (
                            <div
                              className="h-full bg-indigo-600 transition-all duration-500"
                              style={{ width: `${Math.max(quizBarPct, 2)}%` }}
                              title={`Pruebas: ${formatDuration(mod.quizSum)} (Prom: ${formatDuration(mod.avgQuiz)})`}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Tabla Detallada por Módulo */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-base font-extrabold text-slate-900">Desglose Detallado por Módulo</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Suma total y promedio de tiempos (material de estudio y evaluaciones) junto al porcentaje de aprobación
                </p>
              </div>
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">
                {totalCompanyLevels} Módulos Activos
              </span>
            </div>

            {moduleAnalytics.length === 0 ? (
              <p className="text-center text-slate-500 py-10 text-sm">
                Añade módulos en la pestaña "Gestión del Portal" para visualizar las estadísticas.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[740px]">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-5">Módulo</th>
                      <th className="py-3.5 px-4">Avance</th>
                      <th className="py-3.5 px-4">Nota Prom.</th>
                      <th className="py-3.5 px-4">Estudio (Total / Prom.)</th>
                      <th className="py-3.5 px-4">Pruebas (Total / Prom.)</th>
                      <th className="py-3.5 px-5">Total Módulo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {moduleAnalytics.map((mod) => (
                      <tr key={mod.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center space-x-2.5">
                            <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                              M{mod.index}
                            </span>
                            <span className="font-bold text-slate-800">{mod.title}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-2.5 min-w-[140px]">
                            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${mod.completionPct}%` }} />
                            </div>
                            <span className="font-bold text-slate-700 tabular-nums whitespace-nowrap">
                              {mod.passedCount}/{totalCompanyUsers} ({mod.completionPct}%)
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          {mod.avgScore !== null ? (
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-lg font-bold ${
                              mod.avgScore >= company.settings.passingScore
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}>
                              {mod.avgScore} / {company.settings.maxScore}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums">
                          <div className="font-bold text-violet-700">{formatDuration(mod.studySum)}</div>
                          <div className="text-[11px] text-slate-500">
                            Prom: <strong className="text-slate-700">{formatDuration(mod.avgStudy)}</strong>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums">
                          <div className="font-bold text-indigo-700">{formatDuration(mod.quizSum)}</div>
                          <div className="text-[11px] text-slate-500">
                            Prom: <strong className="text-slate-700">{formatDuration(mod.avgQuiz)}</strong>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 font-mono tabular-nums">
                          <div className="font-black text-slate-900">{formatDuration(mod.totalSum)}</div>
                          <div className="text-[11px] text-slate-500">
                            Prom: <strong className="text-indigo-700">{formatDuration(mod.avgTotal)}</strong>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-900 text-white text-xs font-bold">
                      <td className="py-4 px-5 uppercase tracking-wider">Total General ({totalCompanyLevels} Módulos)</td>
                      <td className="py-4 px-4 text-emerald-400 tabular-nums">{courseCompletionPct}% ({totalPassedSlots}/{totalPossibleSlots})</td>
                      <td className="py-4 px-4 text-amber-300 tabular-nums">{globalScoreCount > 0 ? `${globalAvgScore} / ${company.settings.maxScore}` : '—'}</td>
                      <td className="py-4 px-4 font-mono tabular-nums">
                        <div className="text-violet-300">{formatDuration(companyTotalStudySeconds)}</div>
                        <div className="text-[11px] text-slate-400 font-normal">Prom/col: {formatDuration(avgStudyPerCollaborator)}</div>
                      </td>
                      <td className="py-4 px-4 font-mono tabular-nums">
                        <div className="text-indigo-300">{formatDuration(companyTotalQuizSeconds)}</div>
                        <div className="text-[11px] text-slate-400 font-normal">Prom/col: {formatDuration(avgQuizPerCollaborator)}</div>
                      </td>
                      <td className="py-4 px-5 font-mono tabular-nums">
                        <div className="text-white font-black text-sm">{formatDuration(companyTotalCombinedSeconds)}</div>
                        <div className="text-[11px] text-emerald-300 font-normal">Prom/col: {formatDuration(avgTotalPerCollaborator)}</div>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Tabla de Resumen Individual */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-base font-extrabold text-slate-900">Resumen Individual de Colaboradores</h4>
                <p className="text-xs text-slate-500 mt-0.5">Ranking de cumplimiento, calificación promedio y tiempos registrados</p>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
                {totalCompanyUsers} Colaboradores
              </span>
            </div>

            {collaboratorAnalytics.length === 0 ? (
              <p className="text-center text-slate-500 py-10 text-sm">No hay colaboradores registrados en esta empresa.</p>
            ) : (
              <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200">
                    <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-5">Colaborador</th>
                      <th className="py-3 px-4">Estado</th>
                      <th className="py-3 px-4">Avance</th>
                      <th className="py-3 px-4">Nota Prom.</th>
                      <th className="py-3 px-4">Estudio</th>
                      <th className="py-3 px-4">Pruebas</th>
                      <th className="py-3 px-5">Tiempo Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {collaboratorAnalytics.map((item) => (
                      <tr key={item.user.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3 px-5">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                              {getInitials(item.user.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 uppercase truncate max-w-[200px]">{item.user.name}</p>
                              <p className="text-[11px] text-slate-400 truncate max-w-[200px]">{item.user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            item.status === 'Completado'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : item.status === 'En progreso'
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-2 min-w-[120px]">
                            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${item.progressPct === 100 ? 'bg-emerald-500' : 'bg-indigo-600'}`} style={{ width: `${item.progressPct}%` }} />
                            </div>
                            <span className="font-bold text-slate-700 tabular-nums whitespace-nowrap">
                              {item.passedCount}/{totalCompanyLevels}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-700 tabular-nums">
                          {item.avgScore !== null ? `${item.avgScore} / ${company.settings.maxScore}` : '—'}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums font-semibold text-violet-700">
                          {formatDuration(item.studySecs)}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums font-semibold text-indigo-700">
                          {formatDuration(item.quizSecs)}
                        </td>
                        <td className="py-3 px-5 font-mono tabular-nums font-black text-slate-900">
                          {formatDuration(item.totalSecs)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          PESTAÑA 2: GESTIÓN DEL PORTAL
         ===================================================================== */}
      {activeAdminTab === 'management' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* 3 Tarjetas de resumen */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Colaboradores Activos</p>
                <p className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">{totalCompanyUsers}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
                <UserCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Solicitudes Pendientes</p>
                <p className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">{(company.pendingRequests || []).length}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Módulos Activos</p>
                <p className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">{totalCompanyLevels}</p>
              </div>
            </div>
          </div>

          {/* Solicitudes pendientes */}
          {company.pendingRequests && company.pendingRequests.length > 0 && (
            <div className="bg-white border border-amber-200 p-6 rounded-2xl shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900 mb-4 flex items-center">
                <UserCheck className="w-5 h-5 mr-2 text-amber-500" /> Solicitudes de Acceso Pendientes ({company.pendingRequests.length})
              </h3>
              <div className="space-y-3">
                {company.pendingRequests.map(req => (
                  <div key={req.id} className="bg-amber-50/60 p-4 rounded-xl border border-amber-100 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div>
                      <p className="font-bold text-slate-900 flex items-center text-sm"><User className="w-4 h-4 mr-1.5 text-amber-500"/>{req.name}</p>
                      <p className="text-xs text-slate-500 mt-1">C.I: {req.cedula} · Tel: {req.phone} · {req.email}</p>
                    </div>
                    <div className="flex space-x-2">
                      <button onClick={() => approveRequest(req)} className="inline-flex items-center px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-xs font-bold shadow-sm transition">
                        <UserCheck className="w-4 h-4 mr-1.5"/> Permitir
                      </button>
                      <button onClick={() => rejectRequest(req)} className="inline-flex items-center px-4 py-2 bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-xl text-xs font-bold transition">
                        <UserX className="w-4 h-4 mr-1.5"/> Rechazar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Panel de 2 Columnas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Columna Izquierda: Colaboradores */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 flex flex-col">
              <div className="flex flex-wrap justify-between items-center mb-4 gap-2">
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center space-x-2.5">
                  <Users className="w-5 h-5 text-indigo-600" />
                  <span>Colaboradores</span>
                </h3>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setPrintingCompanyReport(true)}
                    className="inline-flex items-center space-x-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 px-3 py-2 rounded-xl hover:bg-indigo-100 transition text-xs font-bold shadow-sm"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Reporte PDF</span>
                  </button>
                  <button
                    onClick={handleDownloadReport}
                    className="inline-flex items-center space-x-2 bg-white text-slate-700 border border-slate-200 px-3.5 py-2 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition text-xs font-bold shadow-sm"
                  >
                    <Download className="w-4 h-4 text-slate-500" />
                    <span>Exportar CSV</span>
                  </button>
                </div>
              </div>

              {/* Buscador de colaboradores */}
              <div className="relative mb-4">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Buscar por nombre, correo o cédula..."
                  className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
              </div>

              <div className="space-y-4 max-h-[580px] overflow-y-auto pr-1">
                {(!company.users || company.users.length === 0) ? (
                  <p className="text-center text-slate-500 py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-sm">
                    No hay colaboradores inscritos en esta empresa.
                  </p>
                ) : filteredManagementUsers.length === 0 ? (
                  <p className="text-center text-slate-500 py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-sm">
                    No se encontraron colaboradores con "{userSearch}".
                  </p>
                ) : (
                  filteredManagementUsers.map((user) => {
                    const userProg = globalProgress ? (globalProgress[`${company.id}_${user.id}`] || {}) : {};
                    let passedCount = 0;
                    let nextPendingLevel = null;
                    let totalQuizSeconds = 0;
                    let totalStudySeconds = 0;
                    const approvedCerts = [];

                    company.levels.forEach((lvl) => {
                      const st = userProg[lvl.id];
                      if (st?.passed) {
                        passedCount++;
                        approvedCerts.push({ level: lvl, status: st });
                      } else if (!nextPendingLevel) {
                        nextPendingLevel = lvl;
                      }
                      if (typeof st?.timeSpentSeconds === 'number') totalQuizSeconds += st.timeSpentSeconds;
                      if (typeof st?.studyTimeSeconds === 'number') totalStudySeconds += st.studyTimeSeconds;
                    });

                    const progressPct = company.levels.length > 0 ? Math.round((passedCount / company.levels.length) * 100) : 0;
                    const isTimeExpanded = !!expandedTimeUsers[user.id];

                    const handleSendWA = () => {
                      if (!user.phone) {
                        showDialog({ type: 'alert', title: 'Sin teléfono', message: 'El colaborador no tiene un número registrado.' });
                        return;
                      }
                      if (!nextPendingLevel) {
                        showDialog({ type: 'alert', title: 'Completado', message: 'Este colaborador ya aprobó todos los módulos.' });
                        return;
                      }
                      const msg = `Hola ${user.name},\nTe recordamos que tienes módulos pendientes en el portal de ${company.name}. El módulo "${nextPendingLevel.title}" vence el ${nextPendingLevel.deadline ? formatDateDMY(nextPendingLevel.deadline) : 'pronto'}. Por favor, completa tu evaluación.`;
                      let phone = user.phone.replace(/[^0-9]/g, '');
                      if (phone.startsWith('09') && phone.length === 10) phone = '593' + phone.substring(1);
                      const a = document.createElement('a');
                      a.href = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
                      a.target = '_blank';
                      a.click();
                    };

                    const handleSendEmail = () => {
                      if (!nextPendingLevel) {
                        showDialog({ type: 'alert', title: 'Completado', message: 'Este colaborador ya aprobó todos los módulos.' });
                        return;
                      }
                      const msg = `Hola ${user.name},\n\nTe recordamos que tienes módulos pendientes en el portal de ${company.name}. El módulo "${nextPendingLevel.title}" debe completarse antes del ${nextPendingLevel.deadline ? formatDateDMY(nextPendingLevel.deadline) : 'pronto'}.\n\nSaludos.`;
                      const a = document.createElement('a');
                      a.href = `mailto:${user.email}?subject=${encodeURIComponent('Recordatorio de Capacitación - ' + company.name)}&body=${encodeURIComponent(msg)}`;
                      a.click();
                    };

                    return (
                      <div key={user.id} className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-indigo-200 hover:shadow-sm transition space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center space-x-3 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                              {getInitials(user.name)}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-extrabold text-slate-900 text-sm uppercase truncate">{user.name}</h4>
                              <p className="text-xs text-slate-500 truncate">{user.email}</p>
                              {(user.cedula || user.phone) && (
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  {user.cedula ? `C.I: ${user.cedula}` : ''}{user.cedula && user.phone ? ' · ' : ''}{user.phone || ''}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center space-x-1 flex-shrink-0">
                            {approvedCerts.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setPrintingUserCerts({ user, certs: approvedCerts })}
                                className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 rounded-lg text-xs font-bold transition"
                                title="Descargar todos los certificados / Editar fechas"
                              >
                                <Award className="w-3.5 h-3.5" />
                                <span>{approvedCerts.length}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleSendWA}
                              className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                              title="Recordatorio por WhatsApp"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={handleSendEmail}
                              className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition"
                              title="Recordatorio por Correo"
                            >
                              <Mail className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                showDialog({
                                  type: 'confirm',
                                  variant: 'danger',
                                  title: 'Eliminar Colaborador',
                                  message: `¿Estás seguro de revocar y eliminar el acceso de "${user.name}"?\n\nEsta acción quitará al colaborador de ${company.name}.`,
                                  confirmLabel: 'Eliminar colaborador',
                                  onConfirm: () => onUpdateCompany({ ...company, users: company.users.filter((u) => u.id !== user.id) })
                                });
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Eliminar colaborador"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Barra de progreso */}
                        <div className="flex items-center space-x-3">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${progressPct === 100 ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-extrabold text-slate-700 tabular-nums">
                            {passedCount}/{company.levels.length}
                          </span>
                        </div>

                        {/* Etiquetas de módulos */}
                        {company.levels.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {company.levels.map((lvl, i) => {
                              const st = userProg[lvl.id];
                              const hasScore = typeof st?.score === 'number';
                              if (st?.passed) {
                                return (
                                  <button
                                    key={lvl.id}
                                    type="button"
                                    onClick={() => setPrintingUserCerts({ user, certs: [{ level: lvl, status: st }] })}
                                    className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-bold transition"
                                    title={`Ver / editar fecha del certificado de ${lvl.title}`}
                                  >
                                    <span>M{i + 1}: {st.score}</span>
                                    {typeof st.timeSpentSeconds === 'number' && (
                                      <span className="font-mono text-[10px] opacity-80">· {formatDuration(st.timeSpentSeconds)}</span>
                                    )}
                                    <Award className="w-3 h-3 text-emerald-600" />
                                  </button>
                                );
                              }
                              return (
                                <span
                                  key={lvl.id}
                                  className={`inline-flex items-center space-x-1 px-2 py-1 rounded-lg text-[11px] font-bold border ${
                                    hasScore
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : 'bg-slate-50 text-slate-400 border-slate-200'
                                  }`}
                                >
                                  <span>M{i + 1}: {hasScore ? st.score : 'Pend.'}</span>
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {/* Resumen y desplegable de tiempos */}
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono font-bold">
                            <span className="text-violet-700 bg-violet-50 px-2 py-0.5 rounded-md">
                              Est: {formatDuration(totalStudySeconds)}
                            </span>
                            <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                              Prb: {formatDuration(totalQuizSeconds)}
                            </span>
                            <span className="text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                              Tot: {formatDuration(totalStudySeconds + totalQuizSeconds)}
                            </span>
                          </div>
                          {company.levels.length > 0 && (
                            <button
                              type="button"
                              onClick={() => toggleUserTimeDetails(user.id)}
                              className="inline-flex items-center space-x-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition"
                            >
                              <span>{isTimeExpanded ? 'Ocultar tiempos' : 'Detalle tiempos'}</span>
                              {isTimeExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>

                        {isTimeExpanded && company.levels.length > 0 && (
                          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-2 text-[11px]">
                            {company.levels.map((lvl, idx) => {
                              const st = userProg[lvl.id] || {};
                              const studySec = typeof st.studyTimeSeconds === 'number' ? st.studyTimeSeconds : 0;
                              const quizSec = typeof st.timeSpentSeconds === 'number' ? st.timeSpentSeconds : 0;
                              return (
                                <div key={lvl.id} className="bg-white p-2.5 rounded-lg border border-slate-200/70 space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-slate-800 truncate">M{idx + 1}: {lvl.title}</span>
                                    <span className="font-mono font-bold text-slate-700 flex-shrink-0">
                                      Est: {formatDuration(studySec)} · Prb: {formatDuration(quizSec)}
                                    </span>
                                  </div>
                                  {(lvl.materials || []).length > 0 && (
                                    <div className="pl-2 space-y-0.5 border-l-2 border-violet-200">
                                      {lvl.materials.map((mat) => {
                                        const mSec = st.materialTimes?.[mat.id] || 0;
                                        return (
                                          <div key={mat.id} className="flex justify-between text-[10px] text-slate-500">
                                            <span className="truncate pr-2">• {mat.title || mat.type}</span>
                                            <span className="font-mono font-semibold text-violet-700 flex-shrink-0">{formatDuration(mSec)}</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Columna Derecha: Ruta de Aprendizaje */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 flex flex-col">
              <div className="flex flex-wrap justify-between items-center mb-5 gap-2">
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center space-x-2.5">
                  <Award className="w-5 h-5 text-indigo-600" />
                  <span>Ruta de Aprendizaje</span>
                </h3>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={importBank}
                    className="inline-flex items-center space-x-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 px-3 py-2 rounded-xl text-xs font-bold transition"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Importar Banco</span>
                  </button>
                  <button
                    type="button"
                    onClick={addNewLevel}
                    className="inline-flex items-center space-x-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 px-3.5 py-2 rounded-xl text-xs font-bold shadow-sm transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Añadir Módulo</span>
                  </button>
                </div>
              </div>

              <div className="max-h-[580px] overflow-y-auto pr-1">
                {company.levels.length === 0 ? (
                  <p className="text-center text-slate-500 py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-sm">
                    No hay módulos configurados. Haz clic en "Añadir Módulo" para comenzar.
                  </p>
                ) : (
                  <div className="relative pl-2 space-y-4">
                    <div className="absolute left-[23px] top-6 bottom-6 w-0.5 bg-indigo-100" />
                    {company.levels.map((lvl, index) => (
                      <div key={lvl.id} className="relative flex items-start space-x-4">
                        <div className="relative z-10 w-8 h-8 rounded-full bg-white border-2 border-indigo-200 text-indigo-600 font-extrabold text-xs flex items-center justify-center flex-shrink-0 mt-3 shadow-sm">
                          {index + 1}
                        </div>
                        <div className="flex-1 bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-indigo-200 hover:shadow-sm transition flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="font-bold text-slate-900 text-sm leading-snug">{lvl.title}</h4>
                            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                              <span className="inline-flex items-center space-x-1">
                                <FileText className="w-3.5 h-3.5 text-slate-400" />
                                <span>{(lvl.materials || []).length} Recursos</span>
                              </span>
                              <span className="inline-flex items-center space-x-1">
                                <Award className="w-3.5 h-3.5 text-slate-400" />
                                <span>{(lvl.questions || []).length} Preguntas</span>
                              </span>
                              {lvl.deadline && (
                                <span className="inline-flex items-center space-x-1 text-amber-600 font-semibold">
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>{formatDateDMY(lvl.deadline)}</span>
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-1.5 flex-shrink-0">
                            <button
                              onClick={() => setEditingLevel(lvl)}
                              className="p-2 text-indigo-600 bg-indigo-50/80 hover:bg-indigo-100 rounded-xl transition"
                              title="Editar módulo"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteLevel(lvl.id)}
                              className="p-2 text-rose-500 bg-rose-50/80 hover:bg-rose-100 rounded-xl transition"
                              title="Eliminar módulo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// EDITOR DE MÓDULO (CONTENIDO, RECURSOS Y PREGUNTAS)
// ============================================================================

function LevelEditor({ level, onSave, onCancel, showDialog }) {
  const [editedLevel, setEditedLevel] = useState({ ...level, materials: level.materials || [], questions: level.questions || [] });

  const addMaterial = () => setEditedLevel({ ...editedLevel, materials: [...editedLevel.materials, { id: `mat-${Date.now()}`, title: '', url: '', type: 'pdf' }] });
  const updateMaterial = (idx, f, v) => {
    const u = [...editedLevel.materials];
    u[idx][f] = v;
    setEditedLevel({ ...editedLevel, materials: u });
  };
  const removeMaterial = (idx) => {
    const mat = editedLevel.materials[idx];
    const doRemove = () => setEditedLevel({ ...editedLevel, materials: editedLevel.materials.filter((_, i) => i !== idx) });
    if (showDialog) {
      showDialog({
        type: 'confirm',
        variant: 'danger',
        title: 'Eliminar Material',
        message: `¿Seguro que deseas eliminar el material "${mat?.title || 'sin título'}"?`,
        confirmLabel: 'Eliminar',
        onConfirm: doRemove
      });
    } else {
      doRemove();
    }
  };

  const addQuestion = () => setEditedLevel({ ...editedLevel, questions: [...editedLevel.questions, { id: `q-${Date.now()}`, text: '', options: ['', '', '', ''], correctOptionIndex: 0 }] });
  const updateQuestion = (idx, f, v, oIdx = null) => {
    const u = [...editedLevel.questions];
    if (f === 'text') u[idx].text = v;
    else if (f === 'option') u[idx].options[oIdx] = v;
    else if (f === 'correctOptionIndex') u[idx].correctOptionIndex = Number(v);
    setEditedLevel({ ...editedLevel, questions: u });
  };
  const removeQuestion = (idx) => {
    const doRemove = () => setEditedLevel({ ...editedLevel, questions: editedLevel.questions.filter((_, i) => i !== idx) });
    if (showDialog) {
      showDialog({
        type: 'confirm',
        variant: 'danger',
        title: 'Eliminar Pregunta',
        message: `¿Seguro que deseas eliminar la Pregunta ${idx + 1}?`,
        confirmLabel: 'Eliminar',
        onConfirm: doRemove
      });
    } else {
      doRemove();
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden animate-in fade-in duration-300">
      <div className="px-6 py-5 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap justify-between items-center gap-3 sticky top-[65px] z-20 backdrop-blur-md">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Editor de Contenido</span>
          <h2 className="text-xl font-extrabold text-slate-900">Configuración del Módulo</h2>
        </div>
        <div className="flex items-center space-x-2.5">
          <button onClick={onCancel} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200/60 bg-white border border-slate-200 rounded-xl transition">
            Cancelar
          </button>
          <button onClick={() => onSave(editedLevel)} className="px-5 py-2 text-sm font-bold bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl hover:from-indigo-700 hover:to-violet-700 shadow-sm inline-flex items-center space-x-2 transition">
            <Save className="w-4 h-4" />
            <span>Guardar Cambios</span>
          </button>
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-8">
        {/* Información Básica */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Título del Módulo</label>
            <input
              type="text"
              value={editedLevel.title}
              onChange={e => setEditedLevel({ ...editedLevel, title: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center">
              <Clock className="w-3.5 h-3.5 mr-1 text-indigo-500" /> Fecha Límite (Opcional)
            </label>
            <input
              type="date"
              value={editedLevel.deadline || ''}
              onChange={e => setEditedLevel({ ...editedLevel, deadline: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 text-slate-700 transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Contenido / Instrucciones de Lectura</label>
          <textarea
            value={editedLevel.content}
            onChange={e => setEditedLevel({ ...editedLevel, content: e.target.value })}
            rows={5}
            placeholder="Escribe el texto teórico o las instrucciones para el colaborador..."
            className="w-full px-3.5 py-3 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition leading-relaxed"
          />
        </div>

        {/* Material de Estudio */}
        <div className="bg-slate-50/80 p-5 sm:p-6 rounded-2xl border border-slate-200/80">
          <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200/80">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Material de Estudio</h3>
              <p className="text-xs text-slate-500">Agrega documentos PDF, videos explicativos o enlaces externos</p>
            </div>
            <button onClick={addMaterial} className="inline-flex items-center space-x-1.5 text-xs bg-indigo-600 text-white px-3.5 py-2 rounded-xl hover:bg-indigo-700 font-bold shadow-sm transition">
              <Plus className="w-3.5 h-3.5" />
              <span>Añadir Recurso</span>
            </button>
          </div>

          <div className="space-y-3">
            {editedLevel.materials.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6 bg-white rounded-xl border border-dashed border-slate-200">
                No has añadido material adicional a este módulo.
              </p>
            ) : (
              editedLevel.materials.map((mat, idx) => (
                <div key={mat.id} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-sm">
                  <select
                    value={mat.type}
                    onChange={e => updateMaterial(idx, 'type', e.target.value)}
                    className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold w-full sm:w-32 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                  >
                    <option value="pdf">PDF</option>
                    <option value="video">Video</option>
                    <option value="link">Enlace web</option>
                  </select>
                  <input
                    type="text"
                    value={mat.title}
                    onChange={e => updateMaterial(idx, 'title', e.target.value)}
                    placeholder="Título del material..."
                    className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium w-full sm:w-1/3 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                  />
                  
                  {mat.type === 'pdf' ? (
                    <div className="flex flex-col sm:flex-row flex-1 gap-2">
                      <input
                        type="text"
                        value={mat.url}
                        onChange={e => updateMaterial(idx, 'url', e.target.value)}
                        placeholder="URL del PDF o sube el archivo"
                        className="px-3 py-2 border border-slate-200 rounded-lg text-xs flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                      />
                      <label className="cursor-pointer bg-slate-100 text-slate-700 border border-slate-200 px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center hover:bg-slate-200 transition whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5 mr-1.5" /> Subir PDF
                        <input type="file" accept=".pdf" className="hidden" onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              const u = [...editedLevel.materials];
                              u[idx].url = reader.result;
                              if (!u[idx].title) u[idx].title = file.name;
                              setEditedLevel({ ...editedLevel, materials: u });
                            };
                            reader.readAsDataURL(file);
                          }
                        }} />
                      </label>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={mat.url}
                      onChange={e => updateMaterial(idx, 'url', e.target.value)}
                      placeholder="https://..."
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                    />
                  )}
                  <button onClick={() => removeMaterial(idx)} className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition self-end sm:self-center" title="Eliminar recurso">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Preguntas de Evaluación */}
        <div className="bg-slate-50/80 p-5 sm:p-6 rounded-2xl border border-slate-200/80">
          <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200/80">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Banco de Preguntas ({editedLevel.questions.length})</h3>
              <p className="text-xs text-slate-500">Marca la respuesta correcta seleccionando el círculo de cada opción</p>
            </div>
            <button onClick={addQuestion} className="inline-flex items-center space-x-1.5 text-xs bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 px-3.5 py-2 rounded-xl font-bold shadow-sm transition">
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva Pregunta</span>
            </button>
          </div>

          <div className="space-y-4">
            {editedLevel.questions.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6 bg-white rounded-xl border border-dashed border-slate-200">
                Aún no hay preguntas en esta evaluación.
              </p>
            ) : (
              editedLevel.questions.map((q, qIdx) => (
                <div key={q.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm relative">
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-extrabold">
                      Pregunta {qIdx + 1}
                    </span>
                    <button onClick={() => removeQuestion(qIdx)} className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition" title="Eliminar pregunta">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={q.text}
                    onChange={e => updateQuestion(qIdx, 'text', e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl mb-4 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 font-semibold"
                    placeholder="Escribe el enunciado de la pregunta..."
                  />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = q.correctOptionIndex === optIdx;
                      return (
                        <div
                          key={optIdx}
                          className={`flex items-center space-x-2.5 px-3 py-2 border rounded-xl transition-all ${
                            isCorrect
                              ? 'bg-emerald-50/80 border-emerald-400 ring-1 ring-emerald-400/50'
                              : 'bg-slate-50/60 hover:bg-slate-100/80 border-slate-200'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            checked={isCorrect}
                            onChange={() => updateQuestion(qIdx, 'correctOptionIndex', optIdx)}
                            className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                            title="Marcar como respuesta correcta"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={e => updateQuestion(qIdx, 'option', e.target.value, optIdx)}
                            className="w-full py-1 border-none bg-transparent text-xs sm:text-sm focus:outline-none font-medium text-slate-800"
                            placeholder={`Opción ${optIdx + 1}`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// PORTAL DE ACCESO DEL COLABORADOR
// ============================================================================

function LearnerGateway({ companies, onEnterCode }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    let processedCode = code.trim().toLowerCase();
    if (processedCode.includes('#')) processedCode = processedCode.split('#').pop();
    else if (processedCode.includes('http')) processedCode = processedCode.split('/').pop();

    const found = companies.find(c => c.id === processedCode);
    if (found) onEnterCode(found.id);
    else setError('Código incorrecto. Verifica el enlace enviado por tu empresa.');
  };

  return (
    <div className="max-w-md mx-auto mt-12 sm:mt-16 bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-200/80 overflow-hidden animate-in fade-in zoom-in-95 duration-300">
      <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500" />
      <div className="p-8 sm:p-10 text-center">
        <div className="w-16 h-16 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-5 text-indigo-600">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Portal de Capacitación</h2>
        <p className="text-slate-500 mt-1.5 mb-7 text-sm">
          Ingresa el <strong className="text-slate-700">código de tu empresa</strong> o pega el enlace directo que recibiste.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={code}
            onChange={e => { setCode(e.target.value); setError(''); }}
            placeholder="Ej: santa"
            className="w-full px-4 py-3 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 text-center transition"
          />
          {error && (
            <div className="flex items-center justify-center space-x-1.5 text-rose-600 text-xs font-semibold bg-rose-50 border border-rose-100 p-2.5 rounded-xl">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <button
            type="submit"
            className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-bold text-sm shadow-md shadow-slate-900/15 transition"
          >
            Ingresar al Portal
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// DASHBOARD DEL COLABORADOR
// ============================================================================

function LearnerDashboard({ company, onUpdateCompany, globalProgress, onUpdateProgress, onBack }) {
  const [loggedUser, setLoggedUser] = useState(null);
  const [authMode, setAuthMode] = useState('login'); 
  const [activeLevel, setActiveLevel] = useState(null);
  const [authError, setAuthError] = useState('');

  const userProgressKey = loggedUser ? `${company.id}_${loggedUser.id}` : '';
  const userProgress = loggedUser ? (globalProgress[userProgressKey] || {}) : {};
  const userProgressRef = useRef(userProgress);

  useEffect(() => {
    userProgressRef.current = userProgress;
  }, [userProgress]);

  const handleLogin = (e) => {
    e.preventDefault();
    const email = e.target.email.value, password = e.target.password.value;
    const foundUser = (company.users || []).find(u => u.email === email && u.password === password);
    if (foundUser) { setLoggedUser(foundUser); setAuthError(''); }
    else if ((company.pendingRequests || []).find(r => r.email === email && r.password === password)) setAuthMode('pending');
    else setAuthError('Credenciales incorrectas o usuario no registrado.');
  };

  const handleRegister = (e) => {
    e.preventDefault();
    const name = e.target.name.value, cedula = e.target.cedula.value, phone = e.target.phone.value, email = e.target.email.value, password = e.target.password.value;
    if ((company.users || []).find(u => u.email === email) || (company.pendingRequests || []).find(r => r.email === email)) {
      setAuthError('El correo ya está registrado.'); return;
    }
    onUpdateCompany({ ...company, pendingRequests: [...(company.pendingRequests || []), { id: `req-${Date.now()}`, name, cedula, phone, email, password }] });
    setAuthMode('pending'); setAuthError('');
  };

  if (!loggedUser) {
    if (authMode === 'pending') return (
      <div className="max-w-md mx-auto mt-14 bg-white p-8 sm:p-10 rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-200/80 text-center animate-in fade-in">
        <div className="w-16 h-16 bg-amber-50 border border-amber-100 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <Clock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Solicitud en Revisión</h2>
        <p className="text-slate-500 text-sm leading-relaxed mb-7">
          Tu registro en <strong className="text-slate-800">{company.name}</strong> fue enviado correctamente. En breve el administrador aprobará tu acceso.
        </p>
        <button onClick={() => setAuthMode('login')} className="px-6 py-2.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold text-sm rounded-xl transition">
          Volver al inicio de sesión
        </button>
      </div>
    );

    return (
      <div className="max-w-md mx-auto mt-10 sm:mt-14 bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-200/80 overflow-hidden animate-in fade-in">
        <div className="h-1.5 bg-gradient-to-r from-indigo-600 to-violet-600" />
        <div className="p-8 sm:p-10">
          <div className="text-center mb-7">
            <div className="w-16 h-16 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-center mx-auto mb-4 overflow-hidden p-2">
              {company.logoUrl ? (
                <img src={company.logoUrl} alt={company.name} className="w-full h-full object-contain" />
              ) : (
                <Building className="w-8 h-8 text-indigo-600" />
              )}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{company.name}</h2>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mt-1">
              {authMode === 'login' ? 'Acceso para Colaboradores' : 'Solicitud de Registro'}
            </p>
          </div>

          {authError && (
            <div className="mb-5 p-3 bg-rose-50 border border-rose-100 text-rose-600 text-xs font-semibold rounded-xl flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input type="email" name="email" required placeholder="Correo electrónico" className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition" />
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input type="password" name="password" required placeholder="Contraseña" className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition" />
              </div>
              <button type="submit" className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold py-3 rounded-xl shadow-md shadow-indigo-500/20 text-sm transition">
                Ingresar
              </button>
              <p className="text-xs text-slate-500 text-center pt-2">
                ¿No tienes cuenta?{' '}
                <button type="button" onClick={() => { setAuthMode('register'); setAuthError(''); }} className="text-indigo-600 hover:text-indigo-800 font-bold">
                  Solicitar acceso
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <input type="text" name="name" required placeholder="Nombres completos" className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition" />
              <input type="text" name="cedula" required placeholder="Número de Cédula" className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition" />
              <input type="tel" name="phone" required placeholder="Teléfono (WhatsApp)" className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition" />
              <input type="email" name="email" required placeholder="Correo electrónico" className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition" />
              <input type="password" name="password" required placeholder="Crea una contraseña" className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition" />
              <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl shadow-md text-sm transition">
                Enviar Solicitud
              </button>
              <p className="text-xs text-slate-500 text-center pt-2">
                ¿Ya tienes cuenta?{' '}
                <button type="button" onClick={() => { setAuthMode('login'); setAuthError(''); }} className="text-indigo-600 hover:text-indigo-800 font-bold">
                  Iniciar sesión
                </button>
              </p>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <button onClick={onBack} className="text-xs font-semibold text-slate-400 hover:text-slate-600 transition">
              ← Cambiar de portal empresarial
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveStudyTime = (levelId, studyTimeSeconds, materialTimes) => {
    if (!loggedUser) return;
    const latestProg = userProgressRef.current || {};
    const existing = latestProg[levelId] || {};
    const updatedLevelProg = {
      ...existing,
      studyTimeSeconds,
      materialTimes: materialTimes || existing.materialTimes || {}
    };
    const nextProgress = {
      ...latestProg,
      [levelId]: updatedLevelProg
    };
    userProgressRef.current = nextProgress;
    onUpdateProgress(userProgressKey, nextProgress);
  };

  if (activeLevel) {
    return (
      <LevelPlayer
        level={activeLevel}
        settings={company.settings}
        userName={loggedUser.name}
        companyName={company.name}
        companyLogo={company.logoUrl}
        progress={userProgress[activeLevel.id]}
        onBack={() => setActiveLevel(null)}
        onSaveStudyTime={(studySecs, matTimes) => handleSaveStudyTime(activeLevel.id, studySecs, matTimes)}
        onFinishQuiz={(score, passed, timeSpentSeconds, studyTimeSeconds, materialTimes) => {
          const latestProg = userProgressRef.current || {};
          onUpdateProgress(userProgressKey, {
            ...latestProg,
            [activeLevel.id]: {
              ...(latestProg[activeLevel.id] || {}),
              score,
              passed,
              timeSpentSeconds,
              studyTimeSeconds,
              materialTimes: materialTimes || latestProg[activeLevel.id]?.materialTimes || {},
              completedAt: new Date().toISOString()
            }
          });
        }}
      />
    );
  }

  const totalLearnerQuizTime = company.levels.reduce((acc, lvl) => {
    const t = userProgress[lvl.id]?.timeSpentSeconds;
    return acc + (typeof t === 'number' ? t : 0);
  }, 0);

  const totalLearnerStudyTime = company.levels.reduce((acc, lvl) => {
    const t = userProgress[lvl.id]?.studyTimeSeconds;
    return acc + (typeof t === 'number' ? t : 0);
  }, 0);

  const passedModulesCount = company.levels.filter((lvl) => userProgress[lvl.id]?.passed).length;
  const learnerProgressPct = company.levels.length > 0 ? Math.round((passedModulesCount / company.levels.length) * 100) : 0;

  return (
    <div className="space-y-6 animate-in fade-in print:hidden">
      {/* Cabecera de bienvenida del Colaborador */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center flex-shrink-0 overflow-hidden p-1.5">
            {company.logoUrl ? (
              <img src={company.logoUrl} alt={company.name} className="w-full h-full object-contain" />
            ) : (
              <Building className="w-6 h-6 text-indigo-600" />
            )}
          </div>
          <div>
            <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider">{company.name}</p>
            <h2 className="text-xl font-extrabold text-slate-900">Hola, {loggedUser.name}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 text-xs font-bold tabular-nums">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <span>Progreso: {passedModulesCount}/{company.levels.length} ({learnerProgressPct}%)</span>
          </div>
          {totalLearnerStudyTime > 0 && (
            <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-violet-50 text-violet-700 rounded-xl border border-violet-100 text-xs font-bold font-mono tabular-nums">
              <BookOpen className="w-3.5 h-3.5 text-violet-500" />
              <span>Estudio: {formatDuration(totalLearnerStudyTime)}</span>
            </div>
          )}
          {totalLearnerQuizTime > 0 && (
            <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100 text-xs font-bold font-mono tabular-nums">
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              <span>Pruebas: {formatDuration(totalLearnerQuizTime)}</span>
            </div>
          )}
          <button
            onClick={() => setLoggedUser(null)}
            className="text-xs font-semibold text-slate-600 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 px-3.5 py-2 rounded-xl transition"
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      {/* Grilla de Módulos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {company.levels.map((lvl, index) => {
          const status = userProgress[lvl.id];
          const hasScore = typeof status?.score === 'number';
          const isLockedByPrev = index > 0 && !userProgress[company.levels[index - 1].id]?.passed;
          
          const todayStr = new Date().toISOString().split('T')[0];
          const isExpired = lvl.deadline && !status?.passed && todayStr > lvl.deadline;
          const isLocked = isLockedByPrev || isExpired;

          return (
            <div
              key={lvl.id}
              className={`bg-white rounded-2xl border relative flex flex-col overflow-hidden transition-all duration-200 ${
                isLocked
                  ? 'border-slate-200/80 opacity-85'
                  : 'border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-300'
              }`}
            >
              {isLockedByPrev && (
                <div className="absolute inset-0 bg-slate-50/90 backdrop-blur-[1px] z-10 flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-2.5 shadow-sm">
                    <Lock className="w-5 h-5 text-slate-400" />
                  </div>
                  <span className="text-sm font-bold text-slate-700">Módulo Bloqueado</span>
                  <span className="text-xs text-slate-500 mt-1">Aprueba el módulo anterior para desbloquear</span>
                </div>
              )}

              {isExpired && !isLockedByPrev && (
                <div className="absolute inset-0 bg-rose-50/95 backdrop-blur-[1px] z-10 flex flex-col items-center justify-center p-6 text-center border border-rose-200 rounded-2xl">
                  <div className="w-11 h-11 rounded-full bg-white border border-rose-200 flex items-center justify-center mb-2.5 shadow-sm">
                    <AlertTriangle className="w-5 h-5 text-rose-500" />
                  </div>
                  <span className="text-sm font-extrabold text-rose-700">Módulo Expirado</span>
                  <span className="text-xs text-slate-600 mt-1">La fecha límite fue el {formatDateDMY(lvl.deadline)}. Contacta a RRHH.</span>
                </div>
              )}
              
              <div className={`p-5 border-b ${status?.passed ? 'bg-emerald-50/60 border-emerald-100' : hasScore ? 'bg-rose-50/60 border-rose-100' : 'bg-slate-50/70 border-slate-100'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 bg-white px-2 py-0.5 rounded-md border border-indigo-100">
                    Módulo {index + 1}
                  </span>
                  {status?.passed ? (
                    <span className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                      <CheckCircle className="w-3 h-3" /> <span>Aprobado</span>
                    </span>
                  ) : hasScore ? (
                    <span className="inline-flex items-center space-x-1 text-[11px] font-bold text-rose-700 bg-rose-100/80 px-2 py-0.5 rounded-full">
                      <XCircle className="w-3 h-3" /> <span>Reprobado</span>
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400">Pendiente</span>
                  )}
                </div>
                <h3 className="font-extrabold text-slate-900 text-base leading-snug">{lvl.title}</h3>
                {lvl.deadline && !status?.passed && (
                  <p className={`text-xs font-semibold mt-2 flex items-center ${isExpired ? 'text-rose-600' : 'text-amber-600'}`}>
                    <Clock className="w-3.5 h-3.5 mr-1" /> Fecha límite: {formatDateDMY(lvl.deadline)}
                  </p>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">Calificación</span>
                    {hasScore ? (
                      <span className={`font-black text-base tabular-nums ${status.passed ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {status.score} / {company.settings.maxScore}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-500">Mínimo: {company.settings.passingScore} pts</span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {typeof status?.studyTimeSeconds === 'number' && status.studyTimeSeconds > 0 && (
                      <span className="inline-flex items-center space-x-1 text-[11px] font-mono font-bold text-violet-700 bg-violet-50 px-2 py-1 rounded-lg border border-violet-100">
                        <BookOpen className="w-3 h-3 text-violet-500" />
                        <span>{formatDuration(status.studyTimeSeconds)}</span>
                      </span>
                    )}
                    {typeof status?.timeSpentSeconds === 'number' && (
                      <span className="inline-flex items-center space-x-1 text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100">
                        <Clock className="w-3 h-3 text-indigo-500" />
                        <span>{formatDuration(status.timeSpentSeconds)}</span>
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => setActiveLevel(lvl)}
                  disabled={isLocked}
                  className={`w-full py-2.5 rounded-xl font-bold text-sm transition ${
                    status?.passed
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                  } disabled:opacity-50`}
                >
                  {status?.passed ? 'Revisar / Ver Certificado' : 'Ingresar al Módulo'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// REPRODUCTOR DE MÓDULO (ESTUDIO + EVALUACIÓN + CERTIFICADO)
// ============================================================================

function LevelPlayer({ level, settings, userName, companyName, companyLogo, onBack, progress, onSaveStudyTime, onFinishQuiz }) {
  const [view, setView] = useState('material');
  const [answers, setAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [currentScore, setCurrentScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [studySeconds, setStudySeconds] = useState(progress?.studyTimeSeconds || 0);
  const [materialTimes, setMaterialTimes] = useState(progress?.materialTimes || {});
  const [activeMaterialId, setActiveMaterialId] = useState(null);

  const studySecondsRef = useRef(studySeconds);
  const materialTimesRef = useRef(materialTimes);
  const activeMaterialIdRef = useRef(activeMaterialId);
  const lastSavedStudyRef = useRef(progress?.studyTimeSeconds || 0);
  const onSaveStudyTimeRef = useRef(onSaveStudyTime);

  useEffect(() => { onSaveStudyTimeRef.current = onSaveStudyTime; }, [onSaveStudyTime]);
  useEffect(() => { studySecondsRef.current = studySeconds; }, [studySeconds]);
  useEffect(() => { materialTimesRef.current = materialTimes; }, [materialTimes]);
  useEffect(() => { activeMaterialIdRef.current = activeMaterialId; }, [activeMaterialId]);

  const persistStudyTime = () => {
    if (onSaveStudyTimeRef.current && studySecondsRef.current !== lastSavedStudyRef.current) {
      lastSavedStudyRef.current = studySecondsRef.current;
      onSaveStudyTimeRef.current(studySecondsRef.current, materialTimesRef.current);
    }
  };

  useEffect(() => {
    if (view !== 'material') return;
    const intervalId = setInterval(() => {
      setStudySeconds((prev) => prev + 1);
      if (activeMaterialIdRef.current) {
        const matId = activeMaterialIdRef.current;
        setMaterialTimes((prev) => ({
          ...prev,
          [matId]: (prev[matId] || 0) + 1
        }));
      }
    }, 1000);
    return () => clearInterval(intervalId);
  }, [view]);

  useEffect(() => {
    if (view !== 'material') return;
    const saveInterval = setInterval(() => persistStudyTime(), 10000);
    const handleVisibilityOrUnload = () => persistStudyTime();

    document.addEventListener('visibilitychange', handleVisibilityOrUnload);
    window.addEventListener('beforeunload', handleVisibilityOrUnload);

    return () => {
      clearInterval(saveInterval);
      document.removeEventListener('visibilitychange', handleVisibilityOrUnload);
      window.removeEventListener('beforeunload', handleVisibilityOrUnload);
      persistStudyTime();
    };
  }, [view]);

  useEffect(() => {
    if (view !== 'quiz' || quizSubmitted) return;
    const intervalId = setInterval(() => setElapsedSeconds((prev) => prev + 1), 1000);
    return () => clearInterval(intervalId);
  }, [view, quizSubmitted]);

  const handleBack = () => {
    persistStudyTime();
    onBack();
  };

  const submitQuiz = () => {
    let correct = 0;
    level.questions.forEach((q, i) => { if (answers[i] === q.correctOptionIndex) correct++; });
    const score = Math.round(correct * (level.questions.length > 0 ? (settings.maxScore / level.questions.length) : 0));
    setCurrentScore(score);
    setQuizSubmitted(true);
    lastSavedStudyRef.current = studySecondsRef.current;
    onFinishQuiz(score, score >= settings.passingScore, elapsedSeconds, studySecondsRef.current, materialTimesRef.current);
  };

  const handleOpenMaterial = (e, mat) => {
    setActiveMaterialId(mat.id);
    if (mat.url && mat.url.startsWith('data:')) {
      e.preventDefault();
      try {
        fetch(mat.url)
          .then(res => res.blob())
          .then(blob => {
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = mat.title ? `${mat.title.replace(/[^a-z0-9]/gi, '_')}.pdf` : 'Material_de_Estudio.pdf';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
          });
      } catch (err) {
        console.error("Error descargando el archivo", err);
      }
    }
  };

  const answeredCount = Object.keys(answers).length;
  const totalQuestions = level.questions.length;
  const quizFillPct = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-5 print:hidden">
        <button onClick={handleBack} className="inline-flex items-center space-x-2 text-slate-600 hover:text-indigo-600 font-semibold bg-white px-4 py-2 rounded-xl border border-slate-200/80 shadow-sm text-sm transition">
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a mis módulos</span>
        </button>
      </div>

      {view === 'material' && (
        <div className="bg-white p-6 sm:p-10 rounded-3xl shadow-sm border border-slate-200/80 animate-in fade-in duration-300 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-100">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Material de Estudio</span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">{level.title}</h2>
            </div>
            <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-violet-50 border border-violet-200/80 text-violet-700 font-mono tabular-nums font-bold text-sm self-start sm:self-auto">
              <BookOpen className="w-4 h-4 text-violet-600 animate-pulse" />
              <span>Estudio: {formatDuration(studySeconds)}</span>
            </div>
          </div>

          <div className="text-slate-700 text-base leading-relaxed mb-10 whitespace-pre-wrap">
            {level.content || 'Revisa los recursos adjuntos a continuación antes de tomar la evaluación.'}
          </div>

          {level.materials?.length > 0 && (
            <div className="mb-10 p-5 sm:p-6 bg-slate-50 rounded-2xl border border-slate-200/80">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider">Recursos Complementarios</h3>
                <span className="text-xs text-slate-500 font-medium">
                  Tu tiempo de revisión se registra automáticamente por recurso
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {level.materials.map(mat => {
                  const isActiveMat = activeMaterialId === mat.id;
                  const matSecs = materialTimes[mat.id] || 0;
                  return (
                    <a 
                      key={mat.id} 
                      href={mat.url} 
                      target="_blank" 
                      rel="noreferrer" 
                      onClick={(e) => handleOpenMaterial(e, mat)}
                      className={`flex items-center justify-between p-3.5 bg-white rounded-xl border transition cursor-pointer ${
                        isActiveMat
                          ? 'border-violet-400 ring-2 ring-violet-100 shadow-sm'
                          : 'border-slate-200/80 hover:border-indigo-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-center overflow-hidden pr-2">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center mr-3 flex-shrink-0 ${
                          mat.type === 'pdf' ? 'bg-rose-50 text-rose-500' :
                          mat.type === 'video' ? 'bg-amber-50 text-amber-500' :
                          'bg-sky-50 text-sky-500'
                        }`}>
                          {mat.type === 'pdf' ? <FileText className="w-5 h-5" /> : 
                           mat.type === 'video' ? <PlayCircle className="w-5 h-5" /> : 
                           <ExternalLink className="w-5 h-5" />}
                        </div>
                        <div className="overflow-hidden">
                          <span className="font-bold text-slate-900 text-sm truncate block">{mat.title || 'Ver material'}</span>
                          <span className="text-xs text-slate-500">{mat.url.startsWith('data:') ? 'Descargar PDF' : 'Abrir recurso'}</span>
                        </div>
                      </div>
                      <div className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums font-bold flex-shrink-0 ${
                        isActiveMat ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        <Clock className={`w-3 h-3 ${isActiveMat ? 'text-violet-600 animate-pulse' : 'text-slate-400'}`} />
                        <span>{formatDuration(matSecs)}</span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-end pt-6 border-t border-slate-100 gap-3">
            {progress?.passed && (
              <button
                onClick={() => { persistStudyTime(); setView('certificate'); }}
                className="inline-flex items-center space-x-2 px-6 py-3 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-sm rounded-xl border border-emerald-200 transition"
              >
                <Award className="w-4 h-4" />
                <span>Ver Certificado</span>
              </button>
            )}
            <button
              onClick={() => { persistStudyTime(); setAnswers({}); setQuizSubmitted(false); setElapsedSeconds(0); setView('quiz'); }}
              className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-sm rounded-xl shadow-md shadow-indigo-500/20 transition"
            >
              {progress?.passed ? 'Rehacer Evaluación' : 'Iniciar Evaluación'}
            </button>
          </div>
        </div>
      )}

      {view === 'quiz' && !quizSubmitted && (
        <div className="bg-white p-6 sm:p-10 rounded-3xl shadow-sm border border-slate-200/80 animate-in fade-in duration-300 print:hidden">
          <div className="mb-7 pb-6 border-b border-slate-100 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Evaluación del Módulo</span>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">{level.title}</h2>
              </div>
              <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono tabular-nums font-bold text-sm self-start sm:self-auto">
                <Clock className="w-4 h-4 text-indigo-600 animate-pulse" />
                <span>Tiempo: {formatDuration(elapsedSeconds)}</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl text-slate-700 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                Calificación sobre <strong>{settings.maxScore} pts</strong> · Mínimo aprobatorio: <strong className="text-indigo-700">{settings.passingScore} pts</strong>
              </div>
              <div className="font-bold text-slate-900 tabular-nums">
                Respondidas: {answeredCount} / {totalQuestions}
              </div>
            </div>

            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 rounded-full transition-all duration-300" style={{ width: `${quizFillPct}%` }} />
            </div>
          </div>

          <div className="space-y-6 mb-8">
            {level.questions.map((q, qIndex) => (
              <div key={q.id} className="bg-slate-50/70 p-5 sm:p-6 rounded-2xl border border-slate-200/80">
                <h3 className="font-bold text-slate-900 text-base mb-4">{qIndex + 1}. {q.text}</h3>
                <div className="space-y-2.5">
                  {q.options.map((opt, optIndex) => {
                    const selected = answers[qIndex] === optIndex;
                    return (
                      <label
                        key={optIndex}
                        className={`flex items-center p-3.5 border rounded-xl cursor-pointer transition-all ${
                          selected
                            ? 'bg-indigo-50/90 border-indigo-500 ring-1 ring-indigo-500/40 text-indigo-950 font-semibold'
                            : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          checked={selected}
                          onChange={() => setAnswers({ ...answers, [qIndex]: optIndex })}
                          className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="ml-3 text-sm">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {totalQuestions > 0 && (
            <div className="flex justify-end border-t border-slate-100 pt-6">
              <button
                onClick={submitQuiz}
                disabled={answeredCount < totalQuestions}
                className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-sm rounded-xl shadow-md shadow-indigo-500/20 disabled:opacity-40 transition"
              >
                Finalizar y Enviar Evaluación
              </button>
            </div>
          )}
        </div>
      )}

      {view === 'quiz' && quizSubmitted && (
        <div className="bg-white p-10 sm:p-12 rounded-3xl shadow-sm text-center border border-slate-200/80 print:hidden animate-in zoom-in-95 duration-300">
          <div className={`w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center ${
            currentScore >= settings.passingScore ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
          }`}>
            {currentScore >= settings.passingScore ? <Award className="w-9 h-9" /> : <XCircle className="w-9 h-9" />}
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-2">
            {currentScore >= settings.passingScore ? '¡Módulo Aprobado!' : 'No alcanzaste el puntaje mínimo'}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            {currentScore >= settings.passingScore
              ? 'Excelente trabajo. Ya puedes descargar o imprimir tu certificado de aprobación.'
              : `Necesitas al menos ${settings.passingScore} puntos para aprobar. Puedes repasar el material e intentarlo nuevamente.`}
          </p>

          <div className="text-6xl font-black tabular-nums text-slate-900 mb-5">
            {currentScore} <span className="text-2xl text-slate-400">/ {settings.maxScore}</span>
          </div>

          <div className="flex flex-wrap justify-center gap-2.5 mb-8">
            <div className="inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold font-mono border border-indigo-100">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>Prueba: {formatDuration(elapsedSeconds)}</span>
            </div>
            <div className="inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-full bg-violet-50 text-violet-700 text-xs font-bold font-mono border border-violet-100">
              <BookOpen className="w-4 h-4 text-violet-600" />
              <span>Estudio: {formatDuration(studySeconds)}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={() => setView('material')} className="px-6 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-sm transition">
              Volver al Material
            </button>
            {currentScore >= settings.passingScore ? (
              <button onClick={() => setView('certificate')} className="inline-flex items-center space-x-2 px-7 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-500/20 transition">
                <Award className="w-4 h-4" />
                <span>Ver Certificado</span>
              </button>
            ) : (
              <button onClick={() => { setAnswers({}); setQuizSubmitted(false); setElapsedSeconds(0); }} className="px-7 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md shadow-indigo-500/20 transition">
                Reintentar Evaluación
              </button>
            )}
          </div>
        </div>
      )}

      {view === 'certificate' && (
        <div>
          <div className="mb-5 flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm print:hidden">
            <button onClick={() => setView('material')} className="inline-flex items-center space-x-1.5 text-slate-600 hover:text-indigo-600 font-semibold text-sm transition">
              <ArrowLeft className="w-4 h-4" />
              <span>Volver al módulo</span>
            </button>
            <button onClick={() => window.print()} className="inline-flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition">
              <Printer className="w-4 h-4" />
              <span>Imprimir / Guardar PDF</span>
            </button>
          </div>
          <Certificate
            userName={userName}
            companyName={companyName}
            companyLogo={companyLogo}
            levelTitle={level.title}
            score={progress?.score || currentScore}
            maxScore={settings.maxScore}
            date={progress?.completedAt || new Date().toISOString()}
          />
        </div>
      )}
    </div>
  );
}

// ============================================================================
// CERTIFICADO FORMAL (OPTIMIZADO PARA IMPRESIÓN / PDF)
// ============================================================================

function Certificate({ userName, companyName, companyLogo, levelTitle, score, maxScore, date }) {
  return (
    <div className="bg-white p-8 sm:p-12 border-[10px] border-double border-slate-200 shadow-2xl relative text-center overflow-hidden rounded-xl print:rounded-none print:shadow-none">
      <div className="absolute top-0 left-0 w-36 h-36 bg-indigo-50/90 rounded-br-full pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-44 h-44 bg-amber-50/90 rounded-tl-full pointer-events-none" />
      <div className="absolute inset-4 border border-slate-200/70 pointer-events-none" />

      <div className="relative z-10 py-1">
        <div className="flex items-center justify-center mb-3.5">
          {companyLogo ? (
            <img
              src={companyLogo}
              alt={companyName}
              className="h-24 sm:h-28 max-w-md w-auto object-contain mx-auto drop-shadow-sm"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center">
              <Building className="w-11 h-11 text-slate-300" />
            </div>
          )}
        </div>
        
        <p className="text-xs font-extrabold text-slate-400 uppercase tracking-[0.25em]">{companyName}</p>
        <h1 className="text-4xl sm:text-5xl font-serif font-bold text-slate-900 mt-4 mb-1.5 uppercase tracking-[0.18em]">Certificado</h1>
        <h2 className="text-lg sm:text-xl text-indigo-600 font-semibold uppercase tracking-[0.22em] mb-8">de Aprobación</h2>

        <p className="text-slate-500 mb-3 italic text-sm">El presente documento certifica que</p>
        <p className="text-3xl sm:text-4xl font-bold text-slate-900 border-b-2 border-indigo-200 pb-2.5 inline-block px-10 mb-7">
          {userName}
        </p>

        <p className="text-slate-500 mb-2.5 italic text-sm">ha completado satisfactoriamente el módulo de capacitación:</p>
        <p className="text-xl sm:text-2xl font-bold text-slate-800 mb-8 max-w-2xl mx-auto">{levelTitle}</p>

        <div className="bg-slate-50 inline-block px-8 py-3 rounded-xl border border-slate-200 mb-10">
          <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">Calificación Obtenida</p>
          <p className="text-2xl font-black text-indigo-600 tabular-nums mt-0.5">{score} / {maxScore}</p>
        </div>

        <div className="flex justify-between items-end px-4 sm:px-10 pt-2">
          <div className="text-left w-1/3">
            <div className="border-b border-slate-400 pb-1.5 font-semibold text-slate-800 text-sm">
              {formatDateDMY(date)}
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 uppercase tracking-wider font-bold">Fecha de Emisión</p>
          </div>
          <div className="w-14 h-14 rounded-full border-4 border-amber-400 bg-amber-50 flex items-center justify-center shadow-sm">
            <Award className="w-6 h-6 text-amber-600" />
          </div>
          <div className="text-right w-1/3">
            <div className="border-b border-slate-400 pb-1.5 font-serif text-lg italic text-slate-800">
              David Castillo
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 uppercase tracking-wider font-bold">Facilitador</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// REPORTE GERENCIAL DETALLADO EN PDF POR EMPRESA
// ============================================================================

function CompanyManagementReport({ company, globalProgress, moduleAnalytics, collaboratorAnalytics, summary, onBack }) {
  const emissionDate = formatDateDMY(new Date());

  const companyLevels = company.levels || [];

  return (
    <div className="max-w-5xl mx-auto animate-in fade-in duration-300">
      {/* Barra superior de acciones (oculta al imprimir/guardar PDF) */}
      <div className="mb-6 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm print:hidden flex flex-col sm:flex-row justify-between items-center gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center space-x-2 text-slate-600 hover:text-indigo-600 font-semibold text-sm transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Panel</span>
        </button>

        <div className="text-center">
          <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
            Reporte Gerencial · {company.name}
          </h3>
          <p className="text-xs text-slate-500">
            Al hacer clic en "Descargar PDF", elige "Guardar como PDF" en el destino de impresión
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center space-x-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-5 py-2.5 rounded-xl hover:from-indigo-700 hover:to-violet-700 font-bold text-sm shadow-md shadow-indigo-500/20 transition"
        >
          <Printer className="w-4 h-4" />
          <span>Descargar / Imprimir PDF</span>
        </button>
      </div>

      {/* Documento Formal Imprimible */}
      <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 p-8 sm:p-10 print:p-2 print:shadow-none print:border-none print:rounded-none space-y-8">
        {/* Encabezado Corporativo */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b-2 border-slate-900">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center p-2 flex-shrink-0">
              {company.logoUrl ? (
                <img src={company.logoUrl} alt={company.name} className="w-full h-full object-contain" />
              ) : (
                <Building className="w-8 h-8 text-indigo-600" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-indigo-600">
                Informe Ejecutivo de Capacitación
              </p>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight uppercase mt-0.5">
                {company.name}
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                CapacitaCorp e-Learning · Código de Portal: <span className="font-mono font-bold">#{company.id}</span>
              </p>
            </div>
          </div>

          <div className="sm:text-right bg-slate-50 px-4 py-3 rounded-xl border border-slate-200/80">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fecha de Emisión</p>
            <p className="text-sm font-bold text-slate-800 capitalize mt-0.5">{emissionDate}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Aprobación mínima: <strong>{company.settings?.passingScore}/{company.settings?.maxScore} pts</strong>
            </p>
          </div>
        </div>

        {/* Resumen Ejecutivo (KPIs) */}
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3 flex items-center space-x-2">
            <TrendingUp className="w-4 h-4 text-indigo-600" />
            <span>1. Resumen Ejecutivo de Gestión</span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
              <p className="text-[11px] font-bold uppercase text-slate-500">Avance Global</p>
              <p className="text-3xl font-black text-indigo-700 tabular-nums mt-1">{summary.courseCompletionPct}%</p>
              <p className="text-[11px] text-slate-600 mt-1">
                {summary.totalPassedSlots} de {summary.totalPossibleSlots} módulos aprobados
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
              <p className="text-[11px] font-bold uppercase text-slate-500">Colaboradores</p>
              <p className="text-3xl font-black text-slate-900 tabular-nums mt-1">{summary.totalCompanyUsers}</p>
              <p className="text-[11px] text-slate-600 mt-1">
                <strong className="text-emerald-700">{summary.usersCompletedAllModules}</strong> al 100% ·{' '}
                <strong className="text-indigo-700">{summary.usersInProgress}</strong> en curso ·{' '}
                <span>{summary.usersNotStarted}</span> sin iniciar
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
              <p className="text-[11px] font-bold uppercase text-slate-500">Tiempo Total Invertido</p>
              <p className="text-2xl font-black font-mono tabular-nums text-slate-900 mt-1">
                {formatDuration(summary.companyTotalCombinedSeconds)}
              </p>
              <p className="text-[11px] text-slate-600 font-mono mt-1">
                Est: {formatDuration(summary.companyTotalStudySeconds)} · Prb: {formatDuration(summary.companyTotalQuizSeconds)}
              </p>
              <p className="text-[11px] text-indigo-700 font-semibold font-mono mt-0.5">
                Prom/colab: {formatDuration(summary.avgTotalPerCollaborator)}
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
              <p className="text-[11px] font-bold uppercase text-slate-500">Nota Promedio</p>
              <p className="text-3xl font-black text-emerald-700 tabular-nums mt-1">
                {summary.globalScoreCount > 0 ? summary.globalAvgScore : '—'}
                <span className="text-sm font-bold text-slate-400"> / {company.settings?.maxScore}</span>
              </p>
              <p className="text-[11px] text-slate-600 mt-1">
                Basado en {summary.globalScoreCount} evaluaciones rendidas
              </p>
            </div>
          </div>
        </div>

        {/* Sección 2: Rendimiento y Tiempos por Módulo */}
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3 flex items-center space-x-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            <span>2. Desempeño y Tiempos por Módulo ({summary.totalCompanyLevels} Módulos)</span>
          </h2>
          {moduleAnalytics.length === 0 ? (
            <p className="text-xs text-slate-500 p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No existen módulos registrados en esta empresa.
            </p>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-3">Módulo</th>
                    <th className="py-2.5 px-3">Aprobación</th>
                    <th className="py-2.5 px-3">Nota Prom.</th>
                    <th className="py-2.5 px-3">Estudio (Tot / Prom)</th>
                    <th className="py-2.5 px-3">Pruebas (Tot / Prom)</th>
                    <th className="py-2.5 px-3">Total (Tot / Prom)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {moduleAnalytics.map((mod) => (
                    <tr key={mod.id}>
                      <td className="py-2.5 px-3 font-bold text-slate-800">
                        M{mod.index}: {mod.title}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-700 tabular-nums">
                        {mod.passedCount}/{summary.totalCompanyUsers} ({mod.completionPct}%)
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-700 tabular-nums">
                        {mod.avgScore !== null ? `${mod.avgScore}/${company.settings?.maxScore}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                        {formatDuration(mod.studySum)} <span className="text-slate-400">/ {formatDuration(mod.avgStudy)}</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                        {formatDuration(mod.quizSum)} <span className="text-slate-400">/ {formatDuration(mod.avgQuiz)}</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums font-bold text-slate-900">
                        {formatDuration(mod.totalSum)} <span className="text-indigo-700 font-semibold">/ {formatDuration(mod.avgTotal)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-900 text-white font-bold">
                    <td className="py-3 px-3 uppercase">Total General</td>
                    <td className="py-3 px-3 tabular-nums">{summary.courseCompletionPct}% ({summary.totalPassedSlots}/{summary.totalPossibleSlots})</td>
                    <td className="py-3 px-3 tabular-nums">{summary.globalScoreCount > 0 ? `${summary.globalAvgScore}/${company.settings?.maxScore}` : '—'}</td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      {formatDuration(summary.companyTotalStudySeconds)} / {formatDuration(summary.avgStudyPerCollaborator)}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      {formatDuration(summary.companyTotalQuizSeconds)} / {formatDuration(summary.avgQuizPerCollaborator)}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      {formatDuration(summary.companyTotalCombinedSeconds)} / {formatDuration(summary.avgTotalPerCollaborator)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Sección 3: Detalle Individual por Colaborador */}
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3 flex items-center space-x-2">
            <Users className="w-4 h-4 text-indigo-600" />
            <span>3. Detalle de Gestión por Colaborador ({summary.totalCompanyUsers} Colaboradores)</span>
          </h2>
          {collaboratorAnalytics.length === 0 ? (
            <p className="text-xs text-slate-500 p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No existen colaboradores registrados en esta empresa.
            </p>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-3">Colaborador / Cédula</th>
                    <th className="py-2.5 px-2.5">Estado</th>
                    <th className="py-2.5 px-2.5">Avance</th>
                    <th className="py-2.5 px-2.5">Detalle Notas</th>
                    <th className="py-2.5 px-2.5">Prom.</th>
                    <th className="py-2.5 px-2.5">Estudio</th>
                    <th className="py-2.5 px-2.5">Pruebas</th>
                    <th className="py-2.5 px-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {collaboratorAnalytics.map((item) => {
                    const uProg = globalProgress ? (globalProgress[`${company.id}_${item.user.id}`] || {}) : {};
                    return (
                      <tr key={item.user.id} className="break-inside-avoid">
                        <td className="py-2.5 px-3">
                          <p className="font-bold text-slate-900 uppercase">{item.user.name}</p>
                          <p className="text-[10px] text-slate-500">
                            C.I: {item.user.cedula || '—'} · {item.user.email}
                          </p>
                        </td>
                        <td className="py-2.5 px-2.5">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.status === 'Completado'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : item.status === 'En progreso'
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-2.5 font-bold text-slate-800 tabular-nums whitespace-nowrap">
                          {item.passedCount}/{summary.totalCompanyLevels} ({item.progressPct}%)
                        </td>
                        <td className="py-2.5 px-2.5">
                          <div className="flex flex-wrap gap-1">
                            {companyLevels.map((lvl, i) => {
                              const st = uProg[lvl.id];
                              const hasScore = typeof st?.score === 'number';
                              return (
                                <span
                                  key={lvl.id}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                    st?.passed
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : hasScore
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : 'bg-slate-50 text-slate-400 border-slate-200'
                                  }`}
                                >
                                  M{i + 1}: {hasScore ? st.score : '—'}
                                </span>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 font-bold text-slate-800 tabular-nums">
                          {item.avgScore !== null ? item.avgScore : '—'}
                        </td>
                        <td className="py-2.5 px-2.5 font-mono tabular-nums text-violet-700 font-semibold">
                          {formatDuration(item.studySecs)}
                        </td>
                        <td className="py-2.5 px-2.5 font-mono tabular-nums text-indigo-700 font-semibold">
                          {formatDuration(item.quizSecs)}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums font-black text-slate-900">
                          {formatDuration(item.totalSecs)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pie de validación y firmas para Gerencia */}
        <div className="pt-8 mt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-10 break-inside-avoid">
          <div className="text-center">
            <div className="border-b border-slate-400 pb-1.5 font-serif text-base italic text-slate-800 max-w-xs mx-auto">
              David Castillo
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-1.5">
              Facilitador / Responsable de Capacitación
            </p>
          </div>
          <div className="text-center">
            <div className="border-b border-slate-400 pb-1.5 text-base text-transparent max-w-xs mx-auto select-none">
              .
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-1.5">
              Recibido por Gerencia / RRHH · {company.name}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
