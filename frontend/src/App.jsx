// ============================================================
//  VittaCare — App.jsx  (React + Tailwind CSS)
//  Paleta: Aqua (#06B6D4), Gris (#6B7280), Plateado (#CBD5E1)
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  FlaskConical, Users, ShoppingCart, BarChart2, Package,
  Plus, Search, Printer, X, AlertTriangle, CheckCircle,
  Calendar, Loader2, TrendingUp, DollarSign, ClipboardList,
  Droplets, Bell, Menu, ChevronRight, ArrowUpDown, RefreshCw
} from 'lucide-react';

// ── Logo de VittaCare ─────────────────────────────────────────
// Coloca logo.png en: frontend/src/assets/logo.png
import vittalcareLogo from './assets/logo.png';

const API = 'http://localhost:8080/api';

// ── Utilidades ─────────────────────────────────────────────────
const fmt       = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n || 0);
const fmtDate   = (d) => d ? new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtTime   = (d) => d ? new Date(d).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : '';
const today     = () => new Date().toISOString().split('T')[0];
const weekAgo   = () => { const d = new Date(); d.setDate(d.getDate() - 6); return d.toISOString().split('T')[0]; };
const monthStart= () => { const d = new Date(); d.setDate(1); return d.toISOString().split('T')[0]; };

async function apiFetch(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error de red' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Notificaciones ──────────────────────────────────────────────
function Toast({ msg, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  const colors = { success: 'bg-cyan-500', error: 'bg-red-500', warn: 'bg-amber-500' };
  return (
    <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-xl text-white shadow-2xl ${colors[type] || colors.success} animate-slide-in`}>
      {type === 'success' ? <CheckCircle size={18}/> : type === 'warn' ? <AlertTriangle size={18}/> : <X size={18}/>}
      <span className="text-sm font-medium">{msg}</span>
      <button onClick={onClose}><X size={14}/></button>
    </div>
  );
}

// ── Sidebar ─────────────────────────────────────────────────────
const NAV = [
  { id: 'dashboard',  label: 'Dashboard',   icon: TrendingUp },
  { id: 'pacientes',  label: 'Pacientes',   icon: Users },
  { id: 'pos',        label: 'Punto de Venta', icon: ShoppingCart },
  { id: 'inventario', label: 'Inventario',  icon: Package },
  { id: 'reportes',   label: 'Reportes',    icon: BarChart2 },
];

function Sidebar({ active, setActive, collapsed, setCollapsed }) {
  return (
    <aside className={`h-screen bg-gray-900 flex flex-col transition-all duration-300 ${collapsed ? 'w-16' : 'w-60'} flex-shrink-0`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-700/50">
        <img
          src={vittalcareLogo}
          alt="VittaCare"
          className="h-9 w-9 rounded-lg object-contain flex-shrink-0 bg-white/5 p-1"
          onError={(e) => { e.target.style.display='none'; }}
        />
        {!collapsed && (
          <div>
            <p className="text-white font-bold text-base leading-tight tracking-wide">VittaCare</p>
            <p className="text-cyan-400 text-xs">Laboratorio Clínico</p>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto text-gray-400 hover:text-cyan-400 transition-colors"
        >
          <Menu size={18}/>
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 space-y-1 px-2">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActive(id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
              ${active === id
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/30'
                : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
          >
            <Icon size={18} className="flex-shrink-0"/>
            {!collapsed && <span>{label}</span>}
          </button>
        ))}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="px-4 py-4 border-t border-gray-700/50">
          <p className="text-gray-500 text-xs text-center">VittaCare v2.0</p>
        </div>
      )}
    </aside>
  );
}

// ── Topbar ──────────────────────────────────────────────────────
function Topbar({ title, alertas }) {
  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center px-6 gap-4">
      <h1 className="text-gray-800 font-semibold text-lg flex-1">{title}</h1>
      {alertas > 0 && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-medium px-3 py-1.5 rounded-full">
          <AlertTriangle size={13}/>
          <span>{alertas} insumo{alertas > 1 ? 's' : ''} con bajo stock</span>
        </div>
      )}
      <div className="flex items-center gap-2 text-gray-500">
        <Bell size={18}/>
        <div className="h-7 w-7 rounded-full bg-cyan-500 text-white text-xs font-bold flex items-center justify-center">VC</div>
      </div>
    </header>
  );
}

// ── Stat Card ────────────────────────────────────────────────────
function StatCard({ label, value, sub, icon: Icon, color }) {
  const colors = {
    cyan:  'bg-cyan-50 text-cyan-600 border-cyan-100',
    gray:  'bg-gray-50  text-gray-600  border-gray-100',
    green: 'bg-green-50 text-green-600 border-green-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
  };
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-500 text-xs font-medium uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-gray-800 mt-1">{value}</p>
          {sub && <p className="text-gray-400 text-xs mt-1">{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-xl border ${colors[color] || colors.cyan}`}>
          <Icon size={20}/>
        </div>
      </div>
    </div>
  );
}

// ============================================================
//  DASHBOARD
// ============================================================
function Dashboard({ notify }) {
  const [stats, setStats] = useState(null);
  const [alertas, setAlertas] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, inv] = await Promise.all([
        apiFetch(`/reportes/resumen?desde=${today()}&hasta=${today()}`),
        apiFetch('/inventario/alertas'),
      ]);
      setStats(res);
      setAlertas(inv);
    } catch (e) { notify(e.message, 'error'); }
    finally { setLoading(false); }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Loader className="m-auto mt-24"/>;

  const t = stats?.totales || {};

  return (
    <div className="p-6 space-y-6">
      {/* Stats del día */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Ventas Hoy"     value={t.total_ventas  || 0}      icon={ShoppingCart} color="cyan"/>
        <StatCard label="Ingresos Hoy"   value={fmt(t.ingresos_totales)}    icon={DollarSign}   color="green"/>
        <StatCard label="Ticket Prom."   value={fmt(t.ticket_promedio)}     icon={TrendingUp}   color="gray"/>
        <StatCard label="Bajo Stock"     value={alertas.length}  sub="insumos" icon={AlertTriangle} color="amber"/>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ventas del día por hora */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-cyan-500"/> Ventas de Hoy
          </h3>
          {(stats?.porDia || []).length === 0
            ? <p className="text-gray-400 text-sm text-center py-8">Sin ventas registradas hoy</p>
            : stats.porDia.map(d => (
                <div key={d.fecha} className="flex justify-between text-sm py-2 border-b border-gray-50">
                  <span className="text-gray-600">{fmtDate(d.fecha)}</span>
                  <span className="font-semibold text-gray-800">{fmt(d.ingresos)}</span>
                </div>
              ))
          }
        </div>

        {/* Alertas de inventario */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-500"/> Alertas de Stock
          </h3>
          {alertas.length === 0
            ? <p className="text-green-500 text-sm text-center py-8 flex flex-col items-center gap-2">
                <CheckCircle size={24}/> Todo el inventario está OK
              </p>
            : <div className="space-y-2">
                {alertas.map(a => (
                  <div key={a.id} className="flex items-center justify-between bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                    <span className="text-sm text-gray-700">{a.nombre}</span>
                    <span className="text-xs font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full">
                      {a.stock_actual} / {a.stock_minimo} mín.
                    </span>
                  </div>
                ))}
              </div>
          }
        </div>
      </div>
    </div>
  );
}

// ============================================================
//  PACIENTES
// ============================================================
function Pacientes({ notify }) {
  const [pacientes, setPacientes]   = useState([]);
  const [q, setQ]                   = useState('');
  const [showForm, setShowForm]     = useState(false);
  const [form, setForm]             = useState({ nombre:'', edad:'', sexo:'F', telefono:'', email:'' });
  const [loading, setLoading]       = useState(false);

  const load = useCallback(async () => {
    try { setPacientes(await apiFetch(`/pacientes?q=${q}`)); }
    catch (e) { notify(e.message, 'error'); }
  }, [q, notify]);

  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    if (!form.nombre || !form.edad) return notify('Nombre y edad son requeridos', 'warn');
    setLoading(true);
    try {
      await apiFetch('/pacientes', { method:'POST', body: JSON.stringify(form) });
      notify('Paciente registrado', 'success');
      setShowForm(false);
      setForm({ nombre:'', edad:'', sexo:'F', telefono:'', email:'' });
      load();
    } catch (e) { notify(e.message, 'error'); }
    finally { setLoading(false); }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input value={q} onChange={e=>setQ(e.target.value)}
            placeholder="Buscar por nombre o folio…"
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
          />
        </div>
        <button onClick={()=>setShowForm(true)}
          className="bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors">
          <Plus size={16}/> Nuevo Paciente
        </button>
      </div>

      {/* Modal nuevo paciente */}
      {showForm && (
        <Modal title="Registrar Paciente" onClose={()=>setShowForm(false)}>
          <div className="space-y-3">
            <Input label="Nombre completo" value={form.nombre} onChange={v=>setForm(f=>({...f,nombre:v}))} required/>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Edad" type="number" value={form.edad} onChange={v=>setForm(f=>({...f,edad:v}))} required/>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Sexo</label>
                <select value={form.sexo} onChange={e=>setForm(f=>({...f,sexo:e.target.value}))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400">
                  <option value="F">Femenino</option>
                  <option value="M">Masculino</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
            </div>
            <Input label="Teléfono" value={form.telefono} onChange={v=>setForm(f=>({...f,telefono:v}))}/>
            <Input label="Email" type="email" value={form.email} onChange={v=>setForm(f=>({...f,email:v}))}/>
          </div>
          <div className="flex gap-3 mt-5">
            <button onClick={()=>setShowForm(false)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm hover:bg-gray-50">Cancelar</button>
            <button onClick={submit} disabled={loading}
              className="flex-1 bg-cyan-500 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-cyan-600 disabled:opacity-50 flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin"/>} Registrar
            </button>
          </div>
        </Modal>
      )}

      {/* Tabla */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>{['Folio','Nombre','Edad','Sexo','Teléfono','Fecha'].map(h=>(
              <th key={h} className="text-left px-4 py-3 text-xs text-gray-500 font-semibold uppercase tracking-wide">{h}</th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {pacientes.map(p => (
              <tr key={p.id} className="hover:bg-cyan-50/40 transition-colors">
                <td className="px-4 py-3"><span className="font-mono text-xs bg-cyan-50 text-cyan-700 px-2 py-1 rounded">{p.folio}</span></td>
                <td className="px-4 py-3 font-medium text-gray-800">{p.nombre}</td>
                <td className="px-4 py-3 text-gray-600">{p.edad} años</td>
                <td className="px-4 py-3 text-gray-600">{p.sexo}</td>
                <td className="px-4 py-3 text-gray-600">{p.telefono || '—'}</td>
                <td className="px-4 py-3 text-gray-400 text-xs">{fmtDate(p.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {pacientes.length === 0 && <p className="text-gray-400 text-sm text-center py-10">Sin resultados</p>}
      </div>
    </div>
  );
}

// ============================================================
//  PUNTO DE VENTA (POS)
// ============================================================
function POS({ notify }) {
  const [pacientes, setPacientes]   = useState([]);
  const [estudios,  setEstudios]    = useState([]);
  const [qPac,      setQPac]        = useState('');
  const [paciente,  setPaciente]    = useState(null);
  const [carrito,   setCarrito]     = useState([]);
  const [pago,      setPago]        = useState('');
  const [loading,   setLoading]     = useState(false);
  const [venta,     setVenta]       = useState(null); // para ticket/etiqueta

  useEffect(() => {
    apiFetch('/estudios').then(setEstudios).catch(e => notify(e.message, 'error'));
  }, [notify]);

  useEffect(() => {
    if (!qPac) { setPacientes([]); return; }
    apiFetch(`/pacientes?q=${qPac}`).then(setPacientes).catch(() => {});
  }, [qPac]);

  const agregarEstudio = (est) => {
    if (carrito.find(c => c.id === est.id)) return notify('Estudio ya agregado', 'warn');
    setCarrito(c => [...c, est]);
  };
  const quitarEstudio = (id) => setCarrito(c => c.filter(e => e.id !== id));
  const total = carrito.reduce((s, e) => s + Number(e.precio), 0);
  const cambio = pago ? Math.max(0, Number(pago) - total) : 0;

  const cobrar = async () => {
    if (!paciente) return notify('Selecciona un paciente', 'warn');
    if (carrito.length === 0) return notify('Agrega al menos un estudio', 'warn');
    if (!pago || Number(pago) < total) return notify('Pago insuficiente', 'warn');
    setLoading(true);
    try {
      const v = await apiFetch('/ventas', {
        method: 'POST',
        body: JSON.stringify({
          paciente_id:  paciente.id,
          estudios_ids: carrito.map(e => e.id),
          pago_cliente: Number(pago),
          metodo_pago:  'efectivo',
          cajero:       'Recepción',
        }),
      });
      setVenta(v);
      notify(`Venta ${v.folio_venta} registrada ✓ — Inventario actualizado`, 'success');
      setCarrito([]);
      setPago('');
      setPaciente(null);
      setQPac('');
      // Recargar estudios para reflejar stock actualizado en catálogo
      apiFetch('/estudios').then(setEstudios).catch(() => {});
    } catch (e) { notify(e.message, 'error'); }
    finally { setLoading(false); }
  };

  return (
    <div className="p-6">
      {venta && (
        <Modal title="Venta Completada" onClose={() => setVenta(null)} wide>
          <PrintView venta={venta}/>
        </Modal>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Col izquierda: paciente + estudios */}
        <div className="lg:col-span-2 space-y-5">
          {/* Buscar paciente */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2"><Users size={16} className="text-cyan-500"/> Paciente</h3>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
              <input value={qPac} onChange={e=>{setQPac(e.target.value); setPaciente(null);}}
                placeholder="Buscar paciente…"
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>
            {pacientes.length > 0 && !paciente && (
              <div className="mt-2 border border-gray-100 rounded-lg divide-y divide-gray-50 shadow-sm">
                {pacientes.slice(0,5).map(p => (
                  <button key={p.id} onClick={()=>{setPaciente(p); setPacientes([]); setQPac(p.nombre);}}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-cyan-50 transition-colors flex justify-between">
                    <span className="font-medium text-gray-800">{p.nombre}</span>
                    <span className="text-gray-400 font-mono text-xs">{p.folio}</span>
                  </button>
                ))}
              </div>
            )}
            {paciente && (
              <div className="mt-3 bg-cyan-50 border border-cyan-100 rounded-lg px-4 py-2 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-800 text-sm">{paciente.nombre}</p>
                  <p className="text-xs text-cyan-600">{paciente.folio} · {paciente.edad} años · {paciente.sexo}</p>
                </div>
                <button onClick={()=>{setPaciente(null); setQPac('');}} className="text-gray-400 hover:text-red-400"><X size={16}/></button>
              </div>
            )}
          </div>

          {/* Catálogo de estudios */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2"><FlaskConical size={16} className="text-cyan-500"/> Estudios</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
              {estudios.map(e => (
                <button key={e.id} onClick={() => agregarEstudio(e)}
                  className="flex items-center gap-3 border border-gray-100 rounded-xl px-3 py-2 hover:border-cyan-300 hover:bg-cyan-50 transition-all text-left">
                  <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: e.hex_tubo }}/>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{e.nombre}</p>
                    <p className="text-xs text-gray-400">{e.color_tubo} · {e.tiempo_entrega}</p>
                  </div>
                  <span className="text-sm font-bold text-cyan-600 flex-shrink-0">{fmt(e.precio)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Col derecha: carrito + cobro */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2"><ShoppingCart size={16} className="text-cyan-500"/> Carrito</h3>
            {carrito.length === 0
              ? <p className="text-gray-400 text-sm text-center py-6">Sin estudios agregados</p>
              : <div className="space-y-2">
                  {carrito.map(e => (
                    <div key={e.id} className="flex items-center gap-2 text-sm">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: e.hex_tubo }}/>
                      <span className="flex-1 text-gray-700 text-xs truncate">{e.nombre}</span>
                      <span className="font-medium text-gray-800">{fmt(e.precio)}</span>
                      <button onClick={()=>quitarEstudio(e.id)} className="text-gray-300 hover:text-red-400"><X size={13}/></button>
                    </div>
                  ))}
                  <div className="border-t border-gray-100 pt-2 flex justify-between font-bold text-gray-800">
                    <span>Total</span><span className="text-cyan-600">{fmt(total)}</span>
                  </div>
                </div>
            }
          </div>

          {/* Cobro */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-3">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2"><DollarSign size={16} className="text-green-500"/> Cobro</h3>
            <Input label="Efectivo recibido ($)" type="number" value={pago} onChange={v=>setPago(v)} placeholder="0.00"/>
            {pago && (
              <div className={`flex justify-between text-sm font-semibold rounded-lg px-3 py-2
                ${cambio >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                <span>Cambio</span><span>{fmt(cambio)}</span>
              </div>
            )}
            <button onClick={cobrar} disabled={loading || carrito.length === 0}
              className="w-full bg-cyan-500 hover:bg-cyan-600 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40">
              {loading ? <Loader2 size={16} className="animate-spin"/> : <CheckCircle size={16}/>}
              Registrar Venta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
//  INVENTARIO
// ============================================================
function Inventario({ notify }) {
  const [items,   setItems]   = useState([]);
  const [editing, setEditing] = useState(null);
  const [entrada, setEntrada] = useState({ id: null, cantidad: '', ref: '' });
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    try { setItems(await apiFetch('/inventario')); }
    catch (e) { notify(e.message, 'error'); }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  const saveEntrada = async () => {
    if (!entrada.cantidad || Number(entrada.cantidad) <= 0) return notify('Cantidad inválida', 'warn');
    setLoading(true);
    try {
      await apiFetch(`/inventario/${entrada.id}/entrada`, {
        method: 'POST',
        body: JSON.stringify({ cantidad: Number(entrada.cantidad), referencia: entrada.ref }),
      });
      notify('Stock actualizado', 'success');
      setEntrada({ id: null, cantidad: '', ref: '' });
      load();
    } catch (e) { notify(e.message, 'error'); }
    finally { setLoading(false); }
  };

  return (
    <div className="p-6 space-y-5">
      {entrada.id && (
        <Modal title="Entrada de Insumo" onClose={() => setEntrada({ id:null, cantidad:'', ref:'' })}>
          <div className="space-y-3">
            <Input label="Cantidad a ingresar" type="number" value={entrada.cantidad} onChange={v=>setEntrada(e=>({...e,cantidad:v}))} required/>
            <Input label="Referencia (opcional)" value={entrada.ref} onChange={v=>setEntrada(e=>({...e,ref:v}))} placeholder="Número de orden, proveedor…"/>
          </div>
          <div className="flex gap-3 mt-5">
            <button onClick={()=>setEntrada({id:null,cantidad:'',ref:''})} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm">Cancelar</button>
            <button onClick={saveEntrada} disabled={loading}
              className="flex-1 bg-cyan-500 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-cyan-600 disabled:opacity-50 flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin"/>} Registrar Entrada
            </button>
          </div>
        </Modal>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>{['Insumo','Unidad','Stock Actual','Stock Mínimo','Estado','Acción'].map(h=>(
              <th key={h} className="text-left px-4 py-3 text-xs text-gray-500 font-semibold uppercase tracking-wide">{h}</th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {items.map(item => {
              const bajo = item.stock_actual <= item.stock_minimo;
              return (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-800">{item.nombre}</td>
                  <td className="px-4 py-3 text-gray-500">{item.unidad}</td>
                  <td className="px-4 py-3">
                    <span className={`font-bold ${bajo ? 'text-red-500' : 'text-gray-800'}`}>{item.stock_actual}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{item.stock_minimo}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${bajo ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                      {bajo ? '⚠ Bajo' : '✓ OK'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={()=>setEntrada({id:item.id, cantidad:'', ref:''})}
                      className="text-xs bg-cyan-50 text-cyan-600 border border-cyan-100 px-3 py-1 rounded-lg hover:bg-cyan-100 transition-colors">
                      + Entrada
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {items.length === 0 && <p className="text-gray-400 text-sm text-center py-10">Sin insumos registrados</p>}
      </div>
    </div>
  );
}

// ============================================================
//  REPORTES
// ============================================================
function Reportes({ notify }) {
  const [desde, setDesde]   = useState(monthStart());
  const [hasta, setHasta]   = useState(today());
  const [data,  setData]    = useState(null);
  const [ventas,setVentas]  = useState([]);
  const [loading,setLoading]= useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, vlist] = await Promise.all([
        apiFetch(`/reportes/resumen?desde=${desde}&hasta=${hasta}`),
        apiFetch(`/reportes/ventas?desde=${desde}&hasta=${hasta}`),
      ]);
      setData(res);
      setVentas(vlist);
    } catch (e) { notify(e.message, 'error'); }
    finally { setLoading(false); }
  }, [desde, hasta, notify]);

  useEffect(() => { load(); }, [load]);

  const setRango = (r) => {
    const h = today();
    if (r === 'hoy')   { setDesde(h);          setHasta(h);          }
    if (r === 'semana'){ setDesde(weekAgo());   setHasta(h);          }
    if (r === 'mes')   { setDesde(monthStart());setHasta(h);          }
  };

  const t = data?.totales || {};

  return (
    <div className="p-6 space-y-5">
      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex flex-wrap items-center gap-3">
        <Calendar size={16} className="text-cyan-500"/>
        <div className="flex gap-2">
          {['hoy','semana','mes'].map(r => (
            <button key={r} onClick={()=>setRango(r)}
              className="text-xs border border-gray-200 px-3 py-1.5 rounded-lg hover:border-cyan-400 hover:bg-cyan-50 hover:text-cyan-600 transition-colors capitalize">
              {r === 'hoy' ? 'Hoy' : r === 'semana' ? 'Esta Semana' : 'Este Mes'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <label className="text-xs text-gray-500">Desde</label>
          <input type="date" value={desde} onChange={e=>setDesde(e.target.value)}
            className="border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"/>
          <label className="text-xs text-gray-500">Hasta</label>
          <input type="date" value={hasta} onChange={e=>setHasta(e.target.value)}
            className="border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"/>
        </div>
        <button onClick={load} className="bg-cyan-500 text-white px-4 py-1.5 rounded-lg text-sm flex items-center gap-2 hover:bg-cyan-600">
          {loading ? <Loader2 size={14} className="animate-spin"/> : <RefreshCw size={14}/>} Consultar
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Ventas"    value={t.total_ventas || 0}        icon={ShoppingCart} color="cyan"/>
        <StatCard label="Ingresos"        value={fmt(t.ingresos_totales)}     icon={DollarSign}   color="green"/>
        <StatCard label="Cambio Total"    value={fmt(t.cambio_total)}         icon={ArrowUpDown}  color="gray"/>
        <StatCard label="Ticket Prom."    value={fmt(t.ticket_promedio)}      icon={TrendingUp}   color="amber"/>
      </div>

      {/* Top estudios */}
      {(data?.topEstudios || []).length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <FlaskConical size={16} className="text-cyan-500"/> Estudios más solicitados
          </h3>
          <div className="space-y-2">
            {data.topEstudios.map((e,i) => {
              const pct = data.topEstudios[0]?.veces > 0 ? (e.veces / data.topEstudios[0].veces) * 100 : 0;
              return (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-gray-400 w-5">{i+1}</span>
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700">{e.nombre}</span>
                      <span className="font-semibold text-gray-800">{e.veces}x · {fmt(e.total_generado)}</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full">
                      <div className="h-1.5 bg-cyan-400 rounded-full" style={{ width: `${pct}%` }}/>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tabla de ventas */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800 flex items-center gap-2">
            <ClipboardList size={16} className="text-cyan-500"/> Detalle de Ventas
            <span className="ml-2 text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{ventas.length}</span>
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Folio','Paciente','Total','Pagó','Cambio','Método','Fecha'].map(h=>(
                <th key={h} className="text-left px-4 py-3 text-xs text-gray-500 font-semibold uppercase tracking-wide">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {ventas.map(v => (
                <tr key={v.id} className="hover:bg-cyan-50/30 transition-colors">
                  <td className="px-4 py-3"><span className="font-mono text-xs bg-cyan-50 text-cyan-700 px-2 py-1 rounded">{v.folio_venta}</span></td>
                  <td className="px-4 py-3 text-gray-800">{v.paciente}</td>
                  <td className="px-4 py-3 font-bold text-gray-800">{fmt(v.total_venta)}</td>
                  <td className="px-4 py-3 text-gray-600">{fmt(v.pago_cliente)}</td>
                  <td className="px-4 py-3 text-green-600 font-medium">{fmt(v.cambio)}</td>
                  <td className="px-4 py-3"><span className="capitalize text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">{v.metodo_pago}</span></td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{fmtDate(v.created_at)} {fmtTime(v.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {ventas.length === 0 && <p className="text-gray-400 text-sm text-center py-10">Sin ventas en el período seleccionado</p>}
        </div>
      </div>
    </div>
  );
}

// ============================================================
//  IMPRESIÓN — TICKET (80mm, termal)
// ============================================================
function imprimirTicket(venta) {
  const win = window.open('', '_blank', 'width=340,height=600');
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8">
  <title>Ticket ${venta.folio_venta}</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family: 'Courier New', monospace; font-size:11px; width:72mm; padding:4mm; }
    .center { text-align:center; }
    .bold { font-weight:bold; }
    .sep { border-top:1px dashed #000; margin:4px 0; }
    .row { display:flex; justify-content:space-between; margin:2px 0; }
    .logo { font-size:16px; font-weight:bold; }
    .sub { font-size:10px; }
    .total-row { font-size:13px; font-weight:bold; }
  </style>
  </head><body>
  <div class="center" style="margin-bottom:6px">
    <div class="logo">VittaCare</div>
    <div class="sub">Laboratorio Clínico</div>
    <div class="sub">─────────────────────</div>
  </div>
  <div class="row"><span>Folio:</span><span class="bold">${venta.folio_venta}</span></div>
  <div class="row"><span>Paciente:</span><span>${venta.paciente}</span></div>
  <div class="row"><span>Edad:</span><span>${venta.edad ?? '—'} años</span></div>
  <div class="row"><span>Cajero:</span><span>${venta.cajero || 'Recepción'}</span></div>
  <div class="row"><span>Fecha:</span><span>${new Date(venta.created_at).toLocaleDateString('es-MX')}</span></div>
  <div class="row"><span>Hora:</span><span>${new Date(venta.created_at).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}</span></div>
  <div class="sep"></div>
  ${(venta.detalle||[]).map(d=>`
    <div class="row">
      <span>${d.estudio}</span>
      <span>$${Number(d.precio_unit).toFixed(2)}</span>
    </div>
    <div style="font-size:9px;color:#555;margin-left:4px">Tubo ${d.color_tubo} · Entrega: ${d.tiempo_entrega||'—'}</div>
  `).join('')}
  <div class="sep"></div>
  <div class="row total-row"><span>TOTAL</span><span>$${Number(venta.total_venta).toFixed(2)}</span></div>
  <div class="row"><span>Pagó</span><span>$${Number(venta.pago_cliente).toFixed(2)}</span></div>
  <div class="row bold"><span>Cambio</span><span>$${Number(venta.cambio||0).toFixed(2)}</span></div>
  <div class="row"><span>Método:</span><span>${venta.metodo_pago||'efectivo'}</span></div>
  <div class="sep"></div>
  <div class="center sub" style="margin-top:6px">Gracias por su preferencia</div>
  <div class="center sub">Conserve este ticket</div>
  </body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); win.close(); }, 400);
}

// ============================================================
//  IMPRESIÓN — ETIQUETAS DE TUBO (62×29mm aprox.)
// ============================================================
function imprimirEtiquetas(venta) {
  const win = window.open('', '_blank', 'width=500,height=700');
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8">
  <title>Etiquetas ${venta.folio_venta}</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family: Arial, sans-serif; background:#fff; }
    .etiqueta {
      width:62mm; min-height:28mm;
      border:1px solid #ccc;
      border-radius:4px;
      padding:3mm 4mm;
      margin:4mm auto;
      page-break-inside: avoid;
      display:flex; flex-direction:column; gap:2px;
    }
    .color-bar { width:100%; height:5px; border-radius:2px; margin-bottom:3px; }
    .folio { font-size:10px; font-weight:bold; color:#333; letter-spacing:1px; }
    .paciente { font-size:12px; font-weight:bold; color:#111; }
    .meta { font-size:9px; color:#555; }
    .estudio { font-size:11px; font-weight:bold; margin-top:2px; }
    .tubo-badge {
      display:inline-block;
      font-size:9px; font-weight:bold;
      color:#fff; border-radius:3px;
      padding:1px 5px; margin-top:2px;
    }
    @media print {
      @page { margin:4mm; size: 70mm auto; }
      body { padding:0; }
    }
  </style>
  </head><body>
  ${(venta.detalle||[]).map(d=>`
    <div class="etiqueta" style="border-left:5px solid ${d.hex_tubo||'#ccc'}">
      <div class="color-bar" style="background:${d.hex_tubo||'#ccc'}"></div>
      <div class="folio">${venta.folio_venta}</div>
      <div class="paciente">${venta.paciente}</div>
      <div class="meta">${venta.edad??'—'} años &nbsp;·&nbsp; ${venta.folio_paciente||''}</div>
      <div class="meta">${new Date(venta.created_at).toLocaleDateString('es-MX')} ${new Date(venta.created_at).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}</div>
      <div class="estudio">${d.estudio}</div>
      <span class="tubo-badge" style="background:${d.hex_tubo||'#888'}">TUBO ${d.color_tubo?.toUpperCase()||'—'}</span>
      <div class="meta" style="margin-top:2px">Entrega: ${d.tiempo_entrega||'—'}</div>
    </div>
  `).join('')}
  </body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); win.close(); }, 400);
}

// ============================================================
//  COMPONENTE DE IMPRESIÓN — Vista modal post-venta
// ============================================================
function PrintView({ venta }) {
  return (
    <>
      {/* Vista previa — Ticket */}
      <div className="space-y-4 text-sm">
        <div className="border border-dashed border-gray-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <img src={vittalcareLogo} alt="VittaCare" className="h-7 object-contain"
              onError={e=>e.target.style.display='none'}/>
            <div>
              <p className="font-bold text-gray-800">VittaCare Laboratorio</p>
              <p className="text-xs text-gray-400">Ticket de Venta · {venta.folio_venta}</p>
            </div>
          </div>
          <div className="space-y-1 text-xs text-gray-600">
            <div className="flex justify-between"><span>Paciente:</span><span className="font-semibold text-gray-800">{venta.paciente}</span></div>
            <div className="flex justify-between"><span>Edad:</span><span>{venta.edad ?? '—'} años</span></div>
            <div className="flex justify-between"><span>Fecha:</span><span>{fmtDate(venta.created_at)} {fmtTime(venta.created_at)}</span></div>
          </div>
          <div className="border-t border-dashed border-gray-200 my-2"/>
          {venta.detalle?.map(d => (
            <div key={d.estudio_id} className="flex justify-between text-xs py-0.5">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: d.hex_tubo }}/>
                <span>{d.estudio}</span>
              </div>
              <span className="font-medium">{fmt(d.precio_unit)}</span>
            </div>
          ))}
          <div className="border-t border-dashed border-gray-200 my-2"/>
          <div className="flex justify-between font-bold text-gray-800"><span>Total</span><span>{fmt(venta.total_venta)}</span></div>
          <div className="flex justify-between text-xs text-gray-500"><span>Pagó</span><span>{fmt(venta.pago_cliente)}</span></div>
          <div className="flex justify-between text-xs text-green-600 font-semibold"><span>Cambio</span><span>{fmt(venta.cambio||0)}</span></div>
        </div>

        {/* Vista previa — Etiquetas */}
        <div>
          <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide flex items-center gap-1">
            <Droplets size={12}/> Etiquetas de Muestra ({venta.detalle?.length || 0})
          </p>
          <div className="space-y-2">
            {venta.detalle?.map(d => (
              <div key={d.estudio_id}
                className="border border-gray-200 rounded-lg px-3 py-2.5 bg-gray-50"
                style={{ borderLeftColor: d.hex_tubo, borderLeftWidth: 5 }}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-gray-500">{venta.folio_venta}</span>
                      <span className="text-xs font-bold text-white px-2 py-0.5 rounded" style={{ backgroundColor: d.hex_tubo }}>
                        TUBO {d.color_tubo?.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-gray-800 mt-0.5">{venta.paciente}</p>
                    <p className="text-xs text-gray-500">{venta.edad ?? '—'} años &nbsp;·&nbsp; {fmtDate(venta.created_at)}</p>
                    <p className="text-xs font-semibold text-gray-700 mt-1">{d.estudio}</p>
                    {d.tiempo_entrega && <p className="text-xs text-gray-400">Entrega: {d.tiempo_entrega}</p>}
                  </div>
                  <Droplets size={20} style={{ color: d.hex_tubo }} className="flex-shrink-0 mt-1"/>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Botones de impresión separados */}
      <div className="flex gap-3 mt-5">
        <button onClick={() => imprimirTicket(venta)}
          className="flex-1 bg-gray-800 hover:bg-gray-900 text-white py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors">
          <Printer size={15}/> Imprimir Ticket
        </button>
        <button onClick={() => imprimirEtiquetas(venta)}
          className="flex-1 border-2 text-sm font-medium py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
          style={{ borderColor: '#06B6D4', color: '#06B6D4' }}
          onMouseEnter={e=>{e.currentTarget.style.background='#06B6D4';e.currentTarget.style.color='#fff';}}
          onMouseLeave={e=>{e.currentTarget.style.background='';e.currentTarget.style.color='#06B6D4';}}>
          <Droplets size={15}/> Imprimir Etiquetas
        </button>
      </div>
    </>
  );
}

// ============================================================
//  COMPONENTES REUTILIZABLES
// ============================================================
function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type='text', required, placeholder }) {
  return (
    <div>
      <label className="block text-xs text-gray-500 mb-1">{label}{required && ' *'}</label>
      <input
        type={type} value={value} placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
      />
    </div>
  );
}

function Loader() {
  return <div className="flex items-center justify-center gap-2 text-cyan-500 mt-24"><Loader2 size={24} className="animate-spin"/> Cargando…</div>;
}

// ============================================================
//  MAIN APP
// ============================================================
const PAGE_TITLES = {
  dashboard: 'Dashboard', pacientes: 'Pacientes', pos: 'Punto de Venta',
  inventario: 'Inventario', reportes: 'Reportes Financieros',
};

export default function App() {
  const [active,    setActive]    = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [toasts,    setToasts]    = useState([]);
  const [alertas,   setAlertas]   = useState(0);

  useEffect(() => {
    apiFetch('/inventario/alertas').then(a => setAlertas(a.length)).catch(() => {});
  }, []);

  const notify = useCallback((msg, type = 'success') => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
  }, []);
  const removeToast = useCallback((id) => setToasts(t => t.filter(x => x.id !== id)), []);

  const pages = { dashboard: Dashboard, pacientes: Pacientes, pos: POS, inventario: Inventario, reportes: Reportes };
  const Page = pages[active];

  return (
    <div className="flex h-screen bg-gray-50 font-sans overflow-hidden">
      <Sidebar active={active} setActive={setActive} collapsed={collapsed} setCollapsed={setCollapsed}/>

      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar title={PAGE_TITLES[active]} alertas={alertas}/>
        <main className="flex-1 overflow-y-auto">
          <Page notify={notify}/>
        </main>
      </div>

      {toasts.map(t => <Toast key={t.id} {...t} onClose={() => removeToast(t.id)}/>)}
    </div>
  );
}
