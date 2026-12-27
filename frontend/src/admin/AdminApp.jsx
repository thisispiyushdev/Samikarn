import React, { useEffect, useState, useRef } from 'react';
import { Routes, Route, Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { compressAndConvertToBase64 } from '../utils/imageCompression';
import { clearCachedFetch } from '../utils/cachedFetch';
import { 
  LayoutDashboard, 
  FolderHeart, 
  Settings as SettingsIcon, 
  LogOut, 
  Plus, 
  Trash2, 
  Users, 
  Mail, 
  Phone, 
  MapPin, 
  ShieldCheck, 
  ChevronRight,
  Bell,
  Search,
  UserPlus,
  RefreshCcw,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MoreVertical,
  Calendar,
  Image as ImageIcon,
  Activity,
  Cpu,
  Layers,
  Sparkles,
  Newspaper,
  TrendingUp,
  X,
  Menu,
  UserCheck,
  Send,
  Eye,
  Edit3,
  FileText,
  Megaphone,
  LayoutTemplate,
  Heart,
  Mailbox
} from 'lucide-react';
import { convertDriveLinkToDirect } from '../utils/googleDriveParser';
import EventManager from './EventManager';
import logo from '../assets/media/logo.webp';

const apiBase = import.meta.env.VITE_API_BASE_URL || '';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// --- DECORATIVE & UI COMPONENTS ---
const GridBackground = () => {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0)_0%,rgba(249,250,251,0.9)_100%)]" />
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.2] stroke-gray-300"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="grid-pattern"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
            x="50%"
            y="-1"
          >
            <path d="M.5 32V.5H32" fill="none" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid-pattern)" />
      </svg>
    </div>
  );
};

const SpotlightCard = ({ children, className, title, subtitle }) => {
  return (
    <div
      className={cn(
        "rounded-2xl border border-gray-100 bg-white p-8 shadow-[0_4px_24px_rgb(0,0,0,0.02)]",
        className
      )}
    >
      {title && (
        <div className="mb-6">
          <h3 className="text-xl font-bold text-gray-900 tracking-tight">{title}</h3>
          {subtitle && <p className="text-sm font-medium text-gray-500 mt-1">{subtitle}</p>}
        </div>
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
};

const PremiumInput = ({ label, icon: Icon, type = 'text', ...props }) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <div className="space-y-1.5 w-full">
      <label className="text-sm font-medium text-gray-700 transition-colors duration-200">
        {label}
      </label>
      <div
        className={cn(
          "relative flex items-center rounded-xl bg-gray-50/50 border transition-all duration-200",
          isFocused 
            ? "border-gray-900 bg-white shadow-[0_0_0_4px_rgba(0,0,0,0.05)]" 
            : "border-gray-200 hover:border-gray-300"
        )}
      >
        {Icon && (
          <div className="pl-4 flex items-center justify-center text-gray-400">
            <Icon size={18} className={cn("transition-colors duration-200", isFocused && "text-gray-900")} />
          </div>
        )}
        <input
          type={type}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className={cn(
            "w-full bg-transparent px-4 py-3 text-sm font-medium text-gray-900 outline-none placeholder:text-gray-400",
            Icon && "pl-3"
          )}
          {...props}
        />
      </div>
    </div>
  );
};

const ShinyButton = ({ 
  children, 
  className, 
  loading, 
  icon: Icon, 
  variant = 'primary', 
  ...props 
}) => {
  const baseStyles = "relative flex items-center justify-center gap-2 rounded-xl font-medium text-sm transition-all duration-200 select-none px-6 py-3 active:scale-[0.98]";
  
  const variants = {
    primary: "bg-gray-900 hover:bg-gray-800 text-white shadow-sm border border-gray-900",
    secondary: "bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 shadow-sm",
    danger: "bg-red-50 hover:bg-red-100 text-red-600 border border-red-100",
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], className)}
      disabled={loading}
      {...props}
    >
      {loading ? (
        <RefreshCcw className="animate-spin" size={16} />
      ) : (
        <>
          {Icon && <Icon size={16} />}
          <span>{children}</span>
        </>
      )}
    </button>
  );
};

const useAuth = () => {
  const [token, setToken] = useState(localStorage.getItem('admin_token') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('admin_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = (t, userData) => { 
    localStorage.setItem('admin_token', t); 
    if (userData) {
      localStorage.setItem('admin_user', JSON.stringify(userData));
      setUser(userData);
    }
    setToken(t); 
  };

  const logout = () => { 
    localStorage.removeItem('admin_token'); 
    localStorage.removeItem('admin_user'); 
    setToken(''); 
    setUser(null);
  };
  
  return { token, user, login, logout };
};

// --- TOAST SYSTEM ---
const Toast = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <CheckCircle2 className="text-emerald-400" size={20} />,
    error: <AlertCircle className="text-red-400" size={20} />,
    info: <Bell className="text-blue-400" size={20} />
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      className="fixed bottom-10 right-10 z-[100] flex items-center gap-4 bg-gray-900 border border-gray-800 p-4 rounded-2xl shadow-2xl min-w-[320px] max-w-[400px] backdrop-blur-xl bg-opacity-95"
    >
      <div className={cn(
        "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
        type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20' : 
        type === 'error' ? 'bg-red-500/10 border border-red-500/20' : 
        'bg-blue-500/10 border border-blue-500/20'
      )}>
        {icons[type]}
      </div>
      <div className="flex-1 pr-4">
        <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">{type === 'error' ? 'System Alert' : 'System Notice'}</h4>
        <p className="text-sm font-medium text-gray-100 tracking-wide leading-snug">{message}</p>
      </div>
      <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-700 transition-colors shrink-0">
        <X size={16} />
      </button>
    </motion.div>
  );
};

const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel, loading }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-y-0 right-0 left-0 md:left-[280px] z-[110] flex items-center justify-center p-6 h-[100dvh]">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
          className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-md bg-white rounded-2xl p-8 shadow-2xl border border-gray-100"
        >
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center text-red-500 mb-6 mx-auto">
            <AlertCircle size={32} />
          </div>
          <h3 className="text-xl font-bold text-gray-900 text-center leading-tight">{title}</h3>
          <p className="text-gray-500 text-sm text-center mt-3 leading-relaxed">{message}</p>
          <div className="grid grid-cols-2 gap-3 mt-8">
            <button 
              onClick={onCancel}
              className="py-3 rounded-xl bg-gray-50 text-gray-700 font-medium text-sm hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={onConfirm}
              disabled={loading}
              className="py-3 rounded-xl bg-red-500 text-white font-medium text-sm hover:bg-red-600 transition-colors shadow-sm flex items-center justify-center"
            >
              {loading ? <RefreshCcw className="animate-spin" size={18} /> : "Delete"}
            </button>
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

const FormModal = ({ isOpen, title, onClose, children }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-y-0 right-0 left-0 md:left-[280px] z-[110] flex items-center justify-center p-4 md:p-6 h-[100dvh]">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-3xl bg-white rounded-2xl p-4 md:p-8 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto custom-scrollbar"
        >
          <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
            <h3 className="text-xl font-bold text-gray-900">{title}</h3>
            <button type="button" onClick={onClose} className="p-2 text-gray-400 hover:text-gray-900 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={20} />
            </button>
          </div>
          {children}
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

// --- PAGE COMPONENTS ---

const Login = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    if (email && password) {
      try {
        const res = await fetch(`${apiBase}/api/admin/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (data.success) {
          onLogin(data.token, data.user);
          navigate('/admin');
        } else {
          setError(data.message || 'Authentication failed');
        }
      } catch (err) {
        setError('Connection refused by server');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Legacy check block removed to favor main try catch above
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden">
      <GridBackground />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg z-10"
      >
        <div className="flex flex-col items-center mb-8">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.3 }}
            className="mb-0"
          >
            <img src={logo} alt="Samikaran Logo" className="h-48 w-auto object-contain drop-shadow-sm" />
          </motion.div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Login</h1>
          <p className="text-gray-500 font-medium mt-2 text-sm">Sign in to manage Samikaran</p>
        </div>
        
        <SpotlightCard className="p-12">
          <form onSubmit={submit} className="space-y-8">
            <PremiumInput 
              label="Email Address"
              icon={Mail}
              value={email} 
              onChange={e=>setEmail(e.target.value)} 
              type="email" 
              placeholder="admin@samikaran.org" 
              required 
            />
            <PremiumInput 
              label="Password"
              icon={ShieldCheck}
              value={password} 
              onChange={e=>setPassword(e.target.value)} 
              type="password" 
              placeholder="••••••••" 
              required 
            />
            
            <AnimatePresence>
              {error && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className="flex items-center gap-3 text-red-600 font-bold text-sm bg-red-50/50 p-5 rounded-xl border border-red-100"
                >
                  <AlertCircle size={20} />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>
            
            <ShinyButton className="w-full py-5 text-lg font-bold" loading={loading}>
              Sign In
            </ShinyButton>
          </form>
          
          <div className="mt-10 pt-10 border-t border-gray-50 text-center">
            <Link to="/admin/bootstrap" className="text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors">
              First time setup? Initialize Database
            </Link>
          </div>
        </SpotlightCard>
      </motion.div>
    </div>
  );
};

const Bootstrap = () => {
  const [form, setForm] = useState({ name:'', email:'', password:'' });
  const [status, setStatus] = useState({ type: '', msg: '' });
  const navigate = useNavigate();
  
  const submit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', msg: '' });
    try {
      const res = await fetch(`${apiBase}/api/admin/bootstrap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (data.success) {
        setStatus({ type: 'success', msg: 'Core initialized successfully' });
        setTimeout(()=>navigate('/admin'), 1500);
      } else {
        setStatus({ type: 'error', msg: data.message || 'Core setup failed' });
      }
    } catch (err) {
      setStatus({ type: 'error', msg: 'Server connectivity issue' });
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden">
      <GridBackground />
      <SpotlightCard className="w-full max-w-lg p-12" title="System Initialization" subtitle="Create primary administrator account">
        <form onSubmit={submit} className="space-y-6 mt-8">
          <PremiumInput label="Operator Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Master Admin" required />
          <PremiumInput label="Access Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} type="email" placeholder="admin@samikaran.org" required />
          <PremiumInput label="Secure Key" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} type="password" placeholder="••••••••" required />
          
          <AnimatePresence>
            {status.msg && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex items-center gap-3 p-5 rounded-xl text-sm font-semibold uppercase tracking-wider",
                  status.type === 'success' ? 'bg-green-50 text-green-600 border border-green-100' : 'bg-red-50 text-red-600 border border-red-100'
                )}
              >
                {status.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                <span>{status.msg}</span>
              </motion.div>
            )}
          </AnimatePresence>
          
          <ShinyButton className="w-full mt-4">Initialize Core</ShinyButton>
        </form>
      </SpotlightCard>
    </div>
  );
};

const Donations = ({ showToast }) => {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, ids: [] });
  const [deleting, setDeleting] = useState(false);

  const handleDeleteDonations = async () => {
    const ids = confirmDelete.ids;
    if (!ids || ids.length === 0) return;
    setDeleting(true);
    try {
      const isBulk = ids.length > 1;
      const res = await fetch(
        isBulk ? `${apiBase}/api/payment/donations/bulk-delete` : `${apiBase}/api/payment/donations/${ids[0]}`,
        {
          method: isBulk ? 'POST' : 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('admin_token')}`
          },
          body: isBulk ? JSON.stringify({ ids }) : undefined
        }
      );
      const data = await res.json();
      if (data.success) {
        const idSet = new Set(ids);
        setDonations(prev => prev.filter(d => !idSet.has(d.id)));
        setSelectedIds(prev => prev.filter(id => !idSet.has(id)));
        showToast(isBulk ? `${ids.length} donation record(s) deleted` : 'Donation record deleted', 'success');
        setConfirmDelete({ open: false, ids: [] });
      } else {
        showToast(data.message || 'Failed to delete donation record(s)', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to delete donation record(s)', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const fetchDonations = async () => {
    try {
      const res = await fetch(`${apiBase}/api/payment/donations`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      const data = await res.json();
      if (data.success) {
        setDonations(data.donations);
        setSelectedIds([]);
      } else {
        showToast(data.message || 'Failed to fetch donations', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to load donations', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  const filtered = donations.filter(d => 
    (d.name || '').toLowerCase().includes(search.toLowerCase()) || 
    (d.email || '').toLowerCase().includes(search.toLowerCase()) ||
    (d.pan_number || '').toLowerCase().includes(search.toLowerCase())
  );

  const allFilteredSelected = filtered.length > 0 && filtered.every(d => selectedIds.includes(d.id));
  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filtered.map(d => d.id));
      setSelectedIds(prev => prev.filter(id => !filteredSet.has(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...filtered.map(d => d.id)])));
    }
  };
  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  return (
    <div className="space-y-8">
      <ConfirmModal
        isOpen={confirmDelete.open}
        title={confirmDelete.ids.length > 1 ? `Delete ${confirmDelete.ids.length} Donation Records?` : "Delete Donation Record?"}
        message={confirmDelete.ids.length > 1
          ? `This will permanently remove ${confirmDelete.ids.length} selected donation records from the database.`
          : "This will permanently remove this donation record from the database."}
        onConfirm={handleDeleteDonations}
        onCancel={() => setConfirmDelete({ open: false, ids: [] })}
        loading={deleting}
      />
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto flex-1">
          <button onClick={() => { setLoading(true); fetchDonations(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
          <div className="relative group flex-1 w-full md:max-w-md">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              placeholder="Search Donations..." 
              className="pl-12 pr-6 py-3 rounded-xl bg-white border border-gray-200 shadow-sm outline-none transition-all w-full font-medium text-gray-900" 
            />
          </div>
        </div>
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 text-sm font-semibold transition-colors"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete({ open: true, ids: selectedIds })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold shadow-sm transition-colors"
            >
              <Trash2 size={16} />
              <span>Delete Selected ({selectedIds.length})</span>
            </button>
          </div>
        )}
      </div>

      <SpotlightCard title="Donation Records" subtitle="Overview of all transactions">
        {loading ? (
          <div className="flex justify-center p-12"><RefreshCcw className="animate-spin text-gray-400" size={32} /></div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-sm text-gray-500 whitespace-nowrap">
              <thead className="text-xs uppercase bg-gray-50 text-gray-700">
                <tr>
                  <th className="pl-6 pr-2 py-4 rounded-tl-xl w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all donations"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-gray-300 cursor-pointer accent-gray-900"
                    />
                  </th>
                  <th className="px-6 py-4 font-bold">Donor</th>
                  <th className="px-6 py-4 font-bold">Contact</th>
                  <th className="px-6 py-4 font-bold">PAN Number</th>
                  <th className="px-6 py-4 font-bold">Amount</th>
                  <th className="px-6 py-4 font-bold">Status</th>
                  <th className="px-6 py-4 font-bold">Date</th>
                  <th className="px-6 py-4 font-bold rounded-tr-xl text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(d => {
                  const isSelected = selectedIds.includes(d.id);
                  return (
                  <tr key={d.id} className={cn("transition-colors", isSelected ? "bg-red-50/50" : "hover:bg-gray-50/50")}>
                    <td className="pl-6 pr-2 py-4">
                      <input
                        type="checkbox"
                        aria-label={`Select donation from ${d.name}`}
                        checked={isSelected}
                        onChange={() => toggleSelect(d.id)}
                        className="w-4 h-4 rounded border-gray-300 cursor-pointer accent-gray-900"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">{d.name}</div>
                      <div className="text-xs">{d.email}</div>
                    </td>
                    <td className="px-6 py-4 font-medium">{d.contact}</td>
                    <td className="px-6 py-4 font-mono font-bold text-gray-900">{d.pan_number || 'N/A'}</td>
                    <td className="px-6 py-4 font-bold text-emerald-600">₹{d.amount}</td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        d.status === 'Successful' ? 'bg-emerald-100 text-emerald-700' :
                        d.status === 'Failed' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                      )}>
                        {d.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-gray-400">
                      {new Date(d.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        aria-label={`Delete donation from ${d.name}`}
                        onClick={() => setConfirmDelete({ open: true, ids: [d.id] })}
                        className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SpotlightCard>
    </div>
  );
};

const Messages = ({ showToast }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, ids: [] });
  const [deleting, setDeleting] = useState(false);

  const handleDeleteMessages = async () => {
    const ids = confirmDelete.ids;
    if (!ids || ids.length === 0) return;
    setDeleting(true);
    try {
      const isBulk = ids.length > 1;
      const res = await fetch(
        isBulk ? `${apiBase}/api/contact/bulk-delete` : `${apiBase}/api/contact/${ids[0]}`,
        {
          method: isBulk ? 'POST' : 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('admin_token')}`
          },
          body: isBulk ? JSON.stringify({ ids }) : undefined
        }
      );
      const data = await res.json();
      if (data.success) {
        const idSet = new Set(ids);
        setMessages(prev => prev.filter(m => !idSet.has(m.id)));
        setSelectedIds(prev => prev.filter(id => !idSet.has(id)));
        showToast(isBulk ? `${ids.length} message(s) deleted` : 'Message deleted', 'success');
        setConfirmDelete({ open: false, ids: [] });
      } else {
        showToast(data.message || 'Failed to delete message(s)', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to delete message(s)', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const fetchMessages = async () => {
    try {
      const res = await fetch(`${apiBase}/api/contact`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      const data = await res.json();
      if (data.success) {
        setMessages(data.contacts);
        setSelectedIds([]);
      } else {
        showToast(data.message || 'Failed to fetch messages', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to load messages', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const filtered = messages.filter(m => 
    (m.name || '').toLowerCase().includes(search.toLowerCase()) || 
    (m.email || '').toLowerCase().includes(search.toLowerCase())
  );

  const allFilteredSelected = filtered.length > 0 && filtered.every(m => selectedIds.includes(m.id));
  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filtered.map(m => m.id));
      setSelectedIds(prev => prev.filter(id => !filteredSet.has(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...filtered.map(m => m.id)])));
    }
  };
  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  return (
    <div className="space-y-8">
      <ConfirmModal
        isOpen={confirmDelete.open}
        title={confirmDelete.ids.length > 1 ? `Delete ${confirmDelete.ids.length} Contact Messages?` : "Delete Contact Message?"}
        message={confirmDelete.ids.length > 1
          ? `This will permanently remove ${confirmDelete.ids.length} selected messages from the database.`
          : "This will permanently remove this message from the database."}
        onConfirm={handleDeleteMessages}
        onCancel={() => setConfirmDelete({ open: false, ids: [] })}
        loading={deleting}
      />
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto flex-1">
          <button onClick={() => { setLoading(true); fetchMessages(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
          <div className="relative group flex-1 w-full md:max-w-md">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              placeholder="Search Messages..." 
              className="pl-12 pr-6 py-3 rounded-xl bg-white border border-gray-200 shadow-sm outline-none transition-all w-full font-medium text-gray-900" 
            />
          </div>
        </div>
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 text-sm font-semibold transition-colors"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete({ open: true, ids: selectedIds })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold shadow-sm transition-colors"
            >
              <Trash2 size={16} />
              <span>Delete Selected ({selectedIds.length})</span>
            </button>
          </div>
        )}
      </div>

      <SpotlightCard title="Contact Messages" subtitle="Messages received from the contact form">
        {loading ? (
          <div className="flex justify-center p-12"><RefreshCcw className="animate-spin text-gray-400" size={32} /></div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-sm text-gray-500 whitespace-nowrap">
              <thead className="text-xs uppercase bg-gray-50 text-gray-700">
                <tr>
                  <th className="pl-6 pr-2 py-4 rounded-tl-xl w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all messages"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-gray-300 cursor-pointer accent-gray-900"
                    />
                  </th>
                  <th className="px-6 py-4 font-bold">Sender</th>
                  <th className="px-6 py-4 font-bold">Subject</th>
                  <th className="px-6 py-4 font-bold">Message</th>
                  <th className="px-6 py-4 font-bold">Date</th>
                  <th className="px-6 py-4 font-bold rounded-tr-xl text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(m => {
                  const isSelected = selectedIds.includes(m.id);
                  return (
                  <tr key={m.id} className={cn("transition-colors", isSelected ? "bg-red-50/50" : "hover:bg-gray-50/50")}>
                    <td className="pl-6 pr-2 py-4">
                      <input
                        type="checkbox"
                        aria-label={`Select message from ${m.name}`}
                        checked={isSelected}
                        onChange={() => toggleSelect(m.id)}
                        className="w-4 h-4 rounded border-gray-300 cursor-pointer accent-gray-900"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-semibold text-gray-900">{m.name}</div>
                      <div className="text-xs">{m.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{m.subject}</td>
                    <td className="px-6 py-4 whitespace-pre-wrap min-w-[300px] text-gray-600">{m.message}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs font-medium text-gray-400">
                      {new Date(m.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <button
                        type="button"
                        aria-label={`Delete message from ${m.name}`}
                        onClick={() => setConfirmDelete({ open: true, ids: [m.id] })}
                        className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SpotlightCard>
    </div>
  );
};

const AdminLayout = ({ onLogout, showToast, user }) => {
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Close sidebar on path change for mobile
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const menuItems = [
    { path: '/admin', name: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/donations', name: 'Donations', icon: Heart },
    { path: '/admin/messages', name: 'Messages', icon: Mailbox },
    { path: '/admin/projects', name: 'Projects', icon: FolderHeart },
    { path: '/admin/reports', name: 'Reporting', icon: FileText },
    { path: '/admin/announcements', name: 'Announcements', icon: Megaphone },
    { path: '/admin/event', name: 'Featured Event', icon: Calendar },
    { path: '/admin/gallery', name: 'Gallery', icon: ImageIcon },
    { path: '/admin/site-content', name: 'Site Content', icon: LayoutTemplate },
    { path: '/admin/subscribers', name: 'Audience', icon: UserCheck },
    { path: '/admin/settings', name: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row relative w-full">
      <GridBackground />
      
      {/* Mobile Header */}
      <div className="md:hidden shrink-0 bg-white border-b border-gray-200 z-40 px-6 py-3 flex items-center justify-between shadow-sm">
        <Link to="/admin" className="flex items-center h-10 overflow-hidden">
          <img src={logo} alt="Samikaran Logo" className="h-48 mt-2 w-auto object-contain -my-2" />
        </Link>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
          {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Sidebar Overlay */}
      <div 
        className={cn(
          "fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-40 transition-opacity duration-300 md:hidden",
          isSidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setIsSidebarOpen(false)}
      />

      {/* Premium Sidebar */}
      <aside className={cn(
        "w-[280px] bg-white border-r border-gray-200 px-4 py-6 z-50 flex flex-col fixed md:sticky top-0 h-screen transition-transform duration-300 ease-in-out shrink-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        <Link to="/admin" className="px-2 mb-6 block flex items-center h-20 overflow-hidden">
          <img src={logo} alt="Samikaran Logo" className="h-78 w-auto object-contain -my-20 drop-shadow-sm transition-transform duration-300 hover:scale-105" />
        </Link>
        
        <div className="relative mb-6 px-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input 
            placeholder="Search" 
            className="w-full pl-10 pr-12 py-2 rounded-lg bg-white border border-gray-300 shadow-sm focus:ring-2 focus:ring-purple-100 focus:border-purple-400 outline-none transition-all text-sm text-gray-900 placeholder-gray-500" 
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center px-1.5 h-5 rounded border border-gray-200 bg-gray-50 text-[10px] font-medium text-gray-500">
             ⌘K
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden -mx-1 px-1 custom-scrollbar">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.path} 
                to={item.path} 
                className={cn(
                  "group flex items-center justify-between px-3 py-2 rounded-md transition-all duration-200",
                  isActive ? "bg-gray-50 text-gray-900" : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                )}
              >
                <div className="flex items-center gap-3">
                    <item.icon size={20} className={cn("transition-colors", isActive ? "text-gray-900" : "text-gray-500 group-hover:text-gray-700")} strokeWidth={isActive ? 2.5 : 2} />
                    <span className={cn("text-[15px]", isActive ? "font-medium" : "font-medium")}>{item.name}</span>
                </div>
              </Link>
            );
          })}
        </nav>
        
        <div className="mt-auto space-y-1 pt-4">
           <Link to="/" target="_blank" className="group flex items-center justify-between px-3 py-2 rounded-md transition-all duration-200 text-gray-700 hover:bg-gray-50 hover:text-gray-900">
               <div className="flex items-center gap-3">
                   <ExternalLink size={20} className="text-gray-500 group-hover:text-gray-700" strokeWidth={2} />
                   <span className="text-[15px] font-medium">Open in browser</span>
               </div>
               <ExternalLink size={14} className="text-gray-400 group-hover:text-gray-500" />
           </Link>
        </div>

          <div className="mt-6 pt-5 border-t border-gray-200">
           <div className="flex items-center justify-between group cursor-pointer hover:bg-gray-50 p-2 -mx-2 rounded-lg transition-colors" onClick={onLogout} title="Click to logout">
              <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden border border-gray-200 shrink-0 flex items-center justify-center font-bold text-gray-500 uppercase">
                      {user?.name ? user.name.charAt(0) : 'A'}
                  </div>
                  <div className="flex flex-col overflow-hidden text-left">
                      <span className="text-[14px] font-semibold text-gray-900 truncate">{user?.name || 'Administrator'}</span>
                      <span className="text-[13px] text-gray-500 truncate">{user?.email || 'admin@samikaran.org'}</span>
                  </div>
              </div>
              <LogOut size={16} className="text-gray-400 group-hover:text-red-500 shrink-0 ml-2 transition-colors" />
           </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-10 relative z-10 w-full min-w-0">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="sticky top-0 z-30 bg-gray-50/90 backdrop-blur-md pt-4 md:pt-6 pb-2 -mt-6 md:-mt-10 -mx-6 md:-mx-10 px-6 md:px-10 flex flex-col md:flex-row justify-between items-start md:items-end mb-4 gap-2 md:gap-0 border-b border-gray-200"
          >
            <div>
              <p className="text-gray-400 font-semibold uppercase tracking-[0.3em] text-[10px] mb-2 md:mb-3">Management Engine v4.0</p>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                {menuItems.find(i => i.path === location.pathname)?.name || 'DASHBOARD'}
              </h1>
            </div>
            
            <div className="flex flex-row items-center gap-4 hidden md:flex">
              <div className="relative group">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-gray-900 transition-colors" size={20} />
                <input 
                  placeholder="Universal Search..." 
                  className="pl-14 pr-8 py-[18px] rounded-full bg-white border border-gray-100 shadow-sm focus:shadow-md focus:border-gray-200 outline-none transition-all w-full md:w-80 font-bold text-gray-900 placeholder-gray-400" 
                />
              </div>
              <button className="relative w-14 h-14 rounded-full bg-white border border-gray-100 shadow-sm flex items-center justify-center text-gray-400 hover:text-gray-900 transition-all hover:scale-105 hover:shadow-md shrink-0">
                <Bell size={22} />
                <span className="absolute top-3 right-3 w-3 h-3 bg-red-500 rounded-full border-[3px] border-white"></span>
              </button>
            </div>
          </motion.div>
          
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<Dashboard showToast={showToast} />} />
              <Route path="/donations" element={<Donations showToast={showToast} />} />
              <Route path="/messages" element={<Messages showToast={showToast} />} />
              <Route path="/projects" element={<Projects showToast={showToast} />} />
              <Route path="/reports" element={<Reports showToast={showToast} />} />
              <Route path="/announcements" element={<Announcements showToast={showToast} />} />
              <Route path="/event" element={<EventManager showToast={showToast} />} />
              <Route path="/gallery" element={<GalleryAdmin showToast={showToast} />} />
              <Route path="/site-content" element={<SiteContentManager showToast={showToast} />} />
              <Route path="/subscribers" element={<Subscribers showToast={showToast} />} />
              <Route path="/settings" element={<Settings showToast={showToast} user={user} />} />
            </Routes>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

const Dashboard = ({ showToast }) => {
  const [stats, setStats] = useState({ projects: 0, media: 0, admins: 0, subscribers: 0 });
  const [recentActivity, setRecentActivity] = useState([]);
  const [impact, setImpact] = useState({ studentsReached: '0', target: 85 });
  const token = localStorage.getItem('admin_token') || '';

  const fetchDashboardData = async () => {
    try {
      const [p, m, a, s, settings] = await Promise.all([
        fetch(`${apiBase}/api/projects`).then(r=>r.json()),
        fetch(`${apiBase}/api/media`).then(r=>r.json()),
        fetch(`${apiBase}/api/admin/users`, { headers: { Authorization: `Bearer ${token}` } }).then(r=>r.json()),
        fetch(`${apiBase}/api/subscribers`, { headers: { Authorization: `Bearer ${token}` } }).then(r=>r.json()),
        fetch(`${apiBase}/api/settings`).then(r=>r.json()),
      ]);

      if ((a && a.message === 'Invalid or expired token') || (s && s.message === 'Invalid or expired token')) {
        showToast('Invalid or expired token', 'error');
        return;
      }

      setStats({
        projects: p.success ? p.projects.length : 0,
        media: m.success ? m.media.length : 0,
        admins: a.success ? a.admins.length : 0,
        subscribers: s.success ? s.subscribers.length : 0,
      });

      if (settings.success && settings.settings.impactStats) {
        setImpact({
          studentsReached: settings.settings.impactStats.studentsReached,
          target: 85 // Static target for now
        });
      }

      // Aggregate recent activity
      const activities = [];
      if (p.success) p.projects.slice(0, 3).forEach(item => activities.push({ type: 'PROJECT', name: item.title, time: item.createdAt, icon: FolderHeart, color: 'text-emerald-500' }));
      if (m.success) m.media.slice(0, 3).forEach(item => activities.push({ type: 'MEDIA', name: item.title, time: item.createdAt, icon: Newspaper, color: 'text-blue-500' }));
      if (s.success) s.subscribers.slice(0, 3).forEach(item => activities.push({ type: 'SUBSCRIBER', name: item.email, time: item.createdAt, icon: Mail, color: 'text-purple-500' }));
      
      setRecentActivity(activities.sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 5));
    } catch (err) {
      showToast('Failed to load dashboard data', 'error');
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token, showToast]);

  const metrics = [
    { label: 'Live Projects', value: stats.projects, icon: FolderHeart, trend: 'Operational', color: 'bg-emerald-500/10 text-emerald-600' },
    { label: 'Broadcasts', value: stats.media, icon: Newspaper, trend: 'Published', color: 'bg-blue-500/10 text-blue-600' },
    { label: 'Subscribers', value: stats.subscribers, icon: UserCheck, trend: 'Newsletter', color: 'bg-purple-500/10 text-purple-600' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between mb-4">
        
        <button onClick={() => { fetchDashboardData(); }} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-200 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95">
          <RefreshCcw size={16} /> Refresh
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {metrics.map((m, i) => (
          <SpotlightCard key={i} delay={i * 0.1}>
            <div className="flex items-center justify-between mb-4">
              <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", m.color)}>
                <m.icon size={24} />
              </div>
              <span className="px-3 py-1 bg-gray-50 rounded-lg text-xs font-medium text-gray-500 border border-gray-200">
                {m.trend}
              </span>
            </div>
            <p className="text-sm font-medium text-gray-500 mb-1">{m.label}</p>
            <h3 className="text-3xl font-bold text-gray-900">{m.value}</h3>
          </SpotlightCard>
        ))}
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SpotlightCard title="Recent Activity" subtitle="Latest additions" delay={0.3}>
          <div className="space-y-8">
            {recentActivity.length > 0 ? recentActivity.map((act, i) => (
              <div key={i} className="flex items-center justify-between group cursor-default">
                <div className="flex items-center gap-6">
                  <div className={cn("w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center group-hover:bg-gray-900 group-hover:text-white transition-all", act.color)}>
                    <act.icon size={20} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 text-sm tracking-tight uppercase truncate max-w-[200px]">{act.name}</h4>
                    <p className="text-gray-500 font-medium text-xs mt-1">{act.type}</p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-gray-300 uppercase tracking-widest">
                  {new Date(act.time).toLocaleDateString()}
                </span>
              </div>
            )) : (
              <div className="py-10 text-center text-gray-300 font-semibold uppercase tracking-widest text-xs">No recent activity</div>
            )}
            
            <Link to="/admin/projects" className="flex items-center justify-center gap-2 py-4 mt-4 rounded-xl border border-dashed border-gray-200 text-gray-500 font-medium text-sm hover:border-gray-900 hover:text-gray-900 transition-all">
              Access Full Archives <ChevronRight size={14} />
            </Link>
          </div>
        </SpotlightCard>
        
        <SpotlightCard title="Impact Telemetry" subtitle="Real-time mission metrics" delay={0.4}>
          <div className="flex flex-col items-center justify-center h-full pb-10 space-y-8">
            <div className="relative w-48 h-48">
              <motion.div 
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="absolute inset-0"
              >
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="96" cy="96" r="80" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-gray-50" />
                  <motion.circle 
                    cx="96" 
                    cy="96" 
                    r="80" 
                    stroke="currentColor" 
                    strokeWidth="12" 
                    fill="transparent" 
                    strokeDasharray="502" 
                    initial={{ strokeDashoffset: 502 }}
                    animate={{ strokeDashoffset: 502 - (502 * impact.target / 100) }}
                    transition={{ duration: 2, ease: "easeInOut" }}
                    className="text-gray-900" 
                  />
                </svg>
              </motion.div>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold text-gray-900">{impact.target}%</span>
                <span className="text-gray-500 font-medium text-xs mt-1">Goal Reached</span>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-6 w-full pt-6">
              <div className="flex items-center justify-between p-6 rounded-xl bg-gray-50/50 border border-gray-100">
                <div>
                  <div className="text-2xl font-bold text-gray-900">{impact.studentsReached}</div>
                  <div className="text-gray-500 font-medium text-xs mt-1">Students Reached</div>
                </div>
                <Sparkles className="text-yellow-500" size={24} />
              </div>
            </div>
          </div>
        </SpotlightCard>
      </div>

      <div className="grid lg:grid-cols-3 gap-10">
        {[
          { label: 'System Engine', status: 'v4.0.2-Stable', icon: Cpu, color: 'text-emerald-500' },
          { label: 'Storage Node', status: 'Memory Hybrid', icon: Layers, color: 'text-blue-500' },
          { label: 'Security Layer', status: 'JWT-Bcrypt Encrypted', icon: ShieldCheck, color: 'text-purple-500' },
        ].map((s, i) => (
          <SpotlightCard key={i} className="p-6" delay={0.5 + i * 0.1}>
            <div className="flex items-center gap-5">
              <div className={cn("w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center", s.color)}>
                <s.icon size={20} />
              </div>
              <div>
                <h4 className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">{s.label}</h4>
                <p className="font-semibold text-gray-900 text-sm tracking-tight mt-1">{s.status}</p>
              </div>
            </div>
          </SpotlightCard>
        ))}
      </div>
    </div>
  );
};

const Projects = ({ showToast }) => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title:'', description:'', image:'', status:'Active', gallery: [] });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const token = localStorage.getItem('admin_token') || '';

  const load = async () => {
    try {
      const res = await fetch(`${apiBase}/api/projects`);
      const data = await res.json();
      if (data.success) setItems(data.projects);
    } catch (err) {
      showToast('Failed to load projects', 'error');
    }
  };
  useEffect(()=>{ load(); },[]);

  const filteredItems = items.filter(p => 
    p.title.toLowerCase().includes(search.toLowerCase()) || 
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = editingId ? `${apiBase}/api/projects/${editingId}` : `${apiBase}/api/projects`;
      const method = editingId ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers:{ 'Content-Type':'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (data.success) { 
        showToast(editingId ? 'Project updated successfully' : 'New project added');
        setForm({ title:'', description:'', image:'', status:'Active', gallery: [] }); 
        setEditingId(null);
        load(); 
      } else {
        showToast(data.message || 'Operation failed', 'error');
      }
    } catch (err) {
      showToast('Connection error', 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (p) => {
    setEditingId(p._id || p.id);
    setForm({
      title: p.title,
      description: p.description,
      image: p.image || '',
      status: p.status || 'Active',
      gallery: p.gallery || []
    });
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ title:'', description:'', image:'', status:'Active', gallery: [] });
    setIsFormOpen(false);
  };

  const remove = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/projects/${confirmDelete.id}`, { 
        method:'DELETE', 
        headers:{ Authorization: `Bearer ${token}` } 
      });
      const data = await res.json();
      if (data.success) {
        showToast('Project deleted');
        setConfirmDelete({ open: false, id: null });
        load();
      }
    } catch (err) {
      showToast('Failed to delete', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-12">
      <ConfirmModal 
        isOpen={confirmDelete.open} 
        title="Delete Item?" 
        message="This will permanently delete the project record and all associated data. This action is irreversible." 
        onConfirm={remove} 
        onCancel={() => setConfirmDelete({ open: false, id: null })} 
        loading={loading}
      />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <button onClick={() => { setLoading(true); load(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
          <div className="relative group flex-1 md:flex-none">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-gray-900 transition-colors" size={18} />
            <input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search Repository..." 
              className="pl-12 pr-6 py-[18px] rounded-full bg-white border border-gray-100 shadow-sm focus:shadow-md focus:border-gray-200 outline-none transition-all w-full md:w-72 font-bold text-gray-900 placeholder-gray-400" 
            />
          </div>
          <ShinyButton 
            onClick={() => setIsFormOpen(!isFormOpen)} 
            variant={isFormOpen ? "danger" : "primary"}
            className={cn("transition-all rounded-full px-8 py-4", isFormOpen && "transform -rotate-[15deg] bg-red-50 text-red-500 border border-red-100 shadow-none hover:bg-red-100")}
          >
            {isFormOpen ? <X size={20} /> : "Add Project"}
          </ShinyButton>
        </div>
      </div>

      <AnimatePresence>
        {isFormOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0, y: -20 }}
            animate={{ height: "auto", opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: -20 }}
            transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}
            className="overflow-hidden"
          >
            <SpotlightCard 
              title={editingId ? "Modify Mission" : "Deploy Mission"} 
              subtitle={editingId ? "Update existing operational unit" : "Register new operational unit"}
              className="max-w-4xl mx-auto border-2 border-gray-900/5 shadow-2xl"
              action={editingId && (
                <button onClick={cancelEdit} className="text-[10px] font-semibold text-red-500 uppercase tracking-widest hover:underline">
                  Abort Editing
                </button>
              )}
            >
              <form onSubmit={handleSubmit} className="space-y-8 mt-6">
                <div className="grid md:grid-cols-2 gap-8">
                  <PremiumInput label="Mission Designation" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Project Title" required />
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Upload Cover Asset</label>
                    <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => {
                            const file = e.target.files[0];
                            if (file) {
                                
                                const tempUrl = URL.createObjectURL(file); setForm(prev => ({...prev, image: tempUrl})); setLoading(true); showToast('Compressing image...', 'info'); compressAndConvertToBase64(file).then(base64 => { setForm(prev => ({...prev, image: base64})); setLoading(false); showToast('Image ready', 'success'); }).catch(err => { console.error('Compression failed', err); setLoading(false); showToast('Image compression failed', 'error'); });
                            }
                        }}
                        className="w-full bg-gray-50/50 border border-gray-100 rounded-xl px-6 py-[13px] outline-none text-xs font-bold text-gray-800 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                    />
                    {form.image && <img src={form.image} alt="Preview" className={cn("transition-all duration-700 ease-in-out", loading && "grayscale blur-sm opacity-50", "h-20 w-32 object-cover rounded-xl mt-2 border border-gray-200")} />}
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Upload Gallery Assets (Multiple)</label>
                    <input 
                        type="file" 
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                            const files = Array.from(e.target.files);
                            if (form.gallery.length + files.length > 5) return showToast('Max 5 images allowed', 'error');
                            
                            const newGallery = [...form.gallery];
                            files.forEach(file => {
                                
                                const tempUrl = URL.createObjectURL(file); setForm(prev => ({...prev, gallery: [...prev.gallery,tempUrl]})); setLoading(true); showToast('Compressing image...', 'info'); compressAndConvertToBase64(file).then(base64 => { setForm(prev => ({...prev, gallery: [...prev.gallery,base64]})); setLoading(false); showToast('Image ready', 'success'); }).catch(err => { console.error('Compression failed', err); setLoading(false); showToast('Image compression failed', 'error'); });
                            });
                        }}
                        className="w-full bg-gray-50/50 border border-gray-100 rounded-xl px-6 py-[13px] outline-none text-xs font-bold text-gray-800 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                    />
                    {form.gallery && form.gallery.length > 0 && (
                        <div className="flex gap-2 mt-2 overflow-x-auto pb-2">
                            {form.gallery.map((img, idx) => (
                                <div key={idx} className="relative group shrink-0">
                                    <img src={img} alt={`Gallery ${idx}`} className="h-20 w-32 object-cover rounded-xl border border-gray-200" />
                                    <button 
                                        type="button"
                                        onClick={() => {
                                            const ng = [...form.gallery];
                                            ng.splice(idx, 1);
                                            setForm({...form, gallery: ng});
                                        }}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-8">
                   <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Operational Status</label>
                    <select 
                      value={form.status} 
                      onChange={e=>setForm({...form,status:e.target.value})} 
                      className="w-full bg-gray-50/50 border border-gray-100 rounded-xl px-6 py-4 outline-none focus:bg-white focus:border-gray-900/20 font-semibold text-xs tracking-widest text-gray-800 transition-all uppercase"
                    >
                      <option value="Active">Active Operation</option>
                      <option value="Pending">Deployment Pending</option>
                      <option value="Completed">Mission Success</option>
                      <option value="Archive">Archived Node</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Contextual intel</label>
                  <textarea 
                    value={form.description} 
                    onChange={e=>setForm({...form,description:e.target.value})} 
                    placeholder="Brief mission details..." 
                    className="w-full bg-gray-50/50 border border-gray-100 rounded-xl px-6 py-5 outline-none focus:bg-white focus:border-gray-900/20 focus:ring-8 focus:ring-gray-900/5 h-32 resize-none font-bold text-gray-800 transition-all" 
                    required 
                  />
                </div>
                <div className="flex gap-4">
                  <ShinyButton className="flex-1" loading={loading} icon={editingId ? Edit3 : Plus}>
                    {editingId ? "Finalize Updates" : "Initiate Deployment"}
                  </ShinyButton>
                  {isFormOpen && (
                    <ShinyButton variant="secondary" onClick={cancelEdit}>
                      Dismiss
                    </ShinyButton>
                  )}
                </div>
              </form>
            </SpotlightCard>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredItems.map((p, i)=>(
            <motion.div 
              key={p._id || p.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="group relative bg-white rounded-xl border border-gray-100 shadow-xl overflow-hidden hover:shadow-2xl transition-all duration-500"
            >
              <div className="h-60 bg-gray-50 relative overflow-hidden">
                {p.image ? (
                  <motion.img 
                    whileHover={{ scale: 1.1 }}
                    transition={{ duration: 1.5 }}
                    src={p.image} 
                    className="w-full h-full object-cover" 
                    alt={p.title} 
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-200"><ImageIcon size={48} /></div>
                )}
                <div className="absolute top-6 left-6 bg-white/90 backdrop-blur-md px-4 py-2 rounded-xl text-[10px] font-semibold text-gray-900 uppercase tracking-[0.2em] shadow-xl">
                  {p.status}
                </div>
              </div>
              <div className="p-10">
                <h3 className="text-2xl font-semibold text-gray-900 mb-4 tracking-tight line-clamp-1 uppercase">{p.title}</h3>
                <p className="text-gray-400 font-bold text-sm line-clamp-2 leading-relaxed mb-10 opacity-80">{p.description}</p>
                <div className="flex items-center justify-between pt-8 border-t border-gray-50">
                  <span className="text-[10px] font-semibold text-gray-300 uppercase tracking-[0.3em]">SECURE_ID: {String(p._id || p.id).slice(-6)}</span>
                  <div className="flex gap-3">
                    <button onClick={() => startEdit(p)} className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:text-gray-900 hover:scale-110 transition-all"><Edit3 size={20} /></button>
                    <button onClick={()=>setConfirmDelete({ open: true, id: p._id || p.id })} className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white hover:scale-110 transition-all shadow-red-100"><Trash2 size={20} /></button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {filteredItems.length === 0 && (
          <div className="col-span-1 md:col-span-2 py-40 flex flex-col items-center justify-center text-center bg-gray-50/50 rounded-xl border-4 border-dashed border-gray-100">
            <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center text-gray-200 mb-8">
              <FolderHeart size={48} />
            </div>
            <h4 className="text-2xl font-semibold text-gray-300 tracking-tight uppercase">No Missions Found</h4>
            <p className="text-xs font-semibold text-gray-300 uppercase tracking-[0.2em] mt-3">Try adjusting your search criteria</p>
          </div>
        )}
      </div>
    </div>
  );
};

const Reports = ({ showToast }) => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title:'', type:'Report', description:'', media:'', link:'', date:'', fullContent:'', stats:[] });

  const handleStatChange = (index, field, value) => {
    const newStats = [...form.stats];
    newStats[index][field] = value;
    setForm({...form, stats: newStats});
  };
  const addStat = () => setForm({...form, stats: [...(form.stats || []), { label: '', value: '' }]});
  const removeStat = (index) => setForm({...form, stats: form.stats.filter((_, i) => i !== index)});
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const token = localStorage.getItem('admin_token') || '';

  const load = async () => {
    try {
      const res = await fetch(`${apiBase}/api/reports`);
      const data = await res.json();
      if (data.success) setItems(data.reports);
    } catch (err) {
      showToast('Failed to load reports', 'error');
    }
  };
  useEffect(()=>{ load(); },[]);

  const filteredItems = items.filter(p => 
    p.title.toLowerCase().includes(search.toLowerCase()) || 
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = editingId ? `${apiBase}/api/reports/${editingId}` : `${apiBase}/api/reports`;
      const method = editingId ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers:{ 'Content-Type':'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (data.success) { 
        showToast(editingId ? 'Report updated successfully' : 'New report published');
        setForm({ title:'', type:'Report', description:'', media:'', link:'', date:'', fullContent:'', stats:[] }); 
        setEditingId(null);
        load(); 
      } else {
        showToast(data.message || 'Operation failed', 'error');
      }
    } catch (err) {
      showToast('Connection error', 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (p) => {
    setEditingId(p._id || p.id);
    setForm({
      title: p.title || '',
      type: p.type || 'Report',
      description: p.description || '',
      media: p.media || '',
      link: p.link || '',
      date: p.date || '',
      fullContent: p.fullContent || '',
      stats: p.stats || []
    });
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ title:'', type:'Report', description:'', media:'', link:'', date:'', fullContent:'', stats:[] });
    setIsFormOpen(false);
  };

  const remove = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/reports/${confirmDelete.id}`, { 
        method:'DELETE', 
        headers:{ Authorization: `Bearer ${token}` } 
      });
      const data = await res.json();
      if (data.success) {
        showToast('Report deleted');
        setConfirmDelete({ open: false, id: null });
        load();
      }
    } catch (err) {
      showToast('Failed to delete', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-12">
      <ConfirmModal 
        isOpen={confirmDelete.open} 
        title="Purge Report?" 
        message="This will permanently delete the report. This action is irreversible." 
        onConfirm={remove} 
        onCancel={() => setConfirmDelete({ open: false, id: null })} 
        loading={loading}
      />
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-8 border-b border-gray-100">
        
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <button onClick={() => { setLoading(true); load(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
          <div className="relative group flex-1 md:flex-none">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-gray-900 transition-colors" size={18} />
            <input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search Reports..." 
              className="pl-12 pr-6 py-[18px] rounded-full bg-white border border-gray-100 shadow-sm focus:shadow-md focus:border-gray-200 outline-none transition-all w-full md:w-72 font-bold text-gray-900 placeholder-gray-400" 
            />
          </div>
          <ShinyButton onClick={() => setIsFormOpen(!isFormOpen)} variant={isFormOpen ? "danger" : "primary"} className={cn("transition-all rounded-full px-8 py-4", isFormOpen && "transform -rotate-[15deg] bg-red-50 text-red-500 border border-red-100 shadow-none hover:bg-red-100")}>
            {isFormOpen ? <X size={20} /> : "Add Report"}
          </ShinyButton>
        </div>
      </div>
      <FormModal isOpen={isFormOpen} title={editingId ? "Modify Report" : "Publish Report"} onClose={cancelEdit}>
            <form onSubmit={handleSubmit} className="space-y-8 mt-6">
                <div className="grid md:grid-cols-2 gap-8">
                  <PremiumInput label="Report Title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required />
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Upload Cover Media</label>
                    <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => {
                            const file = e.target.files[0];
                            if (file) {
                                
                                const tempUrl = URL.createObjectURL(file); setForm(prev => ({...prev, media: tempUrl})); setLoading(true); showToast('Compressing image...', 'info'); compressAndConvertToBase64(file).then(base64 => { setForm(prev => ({...prev, media: base64})); setLoading(false); showToast('Image ready', 'success'); }).catch(err => { console.error('Compression failed', err); setLoading(false); showToast('Image compression failed', 'error'); });
                            }
                        }}
                        className="w-full bg-gray-50/50 border border-gray-100 rounded-xl px-6 py-[13px] outline-none text-xs font-bold text-gray-800 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                    />
                    {form.media && <img src={form.media} alt="Preview" className={cn("transition-all duration-700 ease-in-out", loading && "grayscale blur-sm opacity-50", "h-20 w-32 object-cover rounded-xl mt-2 border border-gray-200")} />}
                  </div>
                </div>
                <div className="grid md:grid-cols-3 gap-8">
                  <PremiumInput label="Type (e.g. Report)" value={form.type} onChange={e=>setForm({...form,type:e.target.value})} />
                  <PremiumInput label="Date Override" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} placeholder="e.g. March 15, 2024" />
                  <PremiumInput label="External Link" value={form.link} onChange={e=>setForm({...form,link:e.target.value})} placeholder="https..." />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Short Description (Preview)</label>
                  <textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} className="w-full bg-gray-50 border border-gray-100 rounded-xl p-4 h-24 focus:bg-white outline-none" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Full HTML Content (Detailed View)</label>
                  <textarea value={form.fullContent} onChange={e=>setForm({...form,fullContent:e.target.value})} className="w-full bg-gray-50 border border-gray-100 rounded-xl p-4 h-48 focus:bg-white outline-none font-mono text-[10px]" placeholder="<p>Detailed content here...</p>" />
                </div>
                <div className="space-y-4 border-t border-gray-100 pt-6">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Impact Statistics</label>
                    <button type="button" onClick={addStat} className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">+ Add Stat</button>
                  </div>
                  {form.stats && form.stats.map((stat, i) => (
                    <div key={i} className="flex gap-4 items-center">
                      <input placeholder="Label (e.g. Pages)" value={stat.label} onChange={e=>handleStatChange(i, 'label', e.target.value)} className="flex-1 bg-gray-50 rounded-xl px-4 py-2 outline-none text-sm font-bold" />
                      <input placeholder="Value (e.g. 45)" value={stat.value} onChange={e=>handleStatChange(i, 'value', e.target.value)} className="flex-1 bg-gray-50 rounded-xl px-4 py-2 outline-none text-sm font-bold" />
                      <button type="button" onClick={()=>removeStat(i)} className="text-red-500 hover:bg-red-50 p-2 rounded-lg"><Trash2 size={16}/></button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-4">
                  <ShinyButton className="flex-1" loading={loading}>{editingId ? "Update" : "Publish"}</ShinyButton>
                  {isFormOpen && <ShinyButton variant="secondary" onClick={cancelEdit}>Dismiss</ShinyButton>}
                </div>
              </form>
          </FormModal>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredItems.map((p, i)=>(
            <motion.div key={p._id || p.id} layout className="bg-white rounded-xl border border-gray-100 shadow-xl overflow-hidden p-8">
                {p.media && <img src={p.media} className="w-full h-40 object-cover rounded-xl mb-6" alt="Cover" />}
                <h3 className="text-2xl font-semibold text-gray-900 mb-2">{p.title}</h3>
                <p className="text-gray-400 text-sm mb-6">{p.description}</p>
                <div className="flex gap-3 justify-end">
                  <button onClick={() => startEdit(p)} className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center hover:scale-110 transition-all"><Edit3 size={16} /></button>
                  <button onClick={()=>setConfirmDelete({ open: true, id: p._id || p.id })} className="w-10 h-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center hover:scale-110 transition-all"><Trash2 size={16} /></button>
                </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

const Announcements = ({ showToast }) => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title:'', description:'', media:'' });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const token = localStorage.getItem('admin_token') || '';

  const load = async () => {
    try {
      const res = await fetch(`${apiBase}/api/announcements`);
      const data = await res.json();
      if (data.success) setItems(data.announcements);
    } catch (err) {
      showToast('Failed to load announcements', 'error');
    }
  };
  useEffect(()=>{ load(); },[]);

  const filteredItems = items.filter(p => 
    p.title.toLowerCase().includes(search.toLowerCase()) || 
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = editingId ? `${apiBase}/api/announcements/${editingId}` : `${apiBase}/api/announcements`;
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method, headers:{ 'Content-Type':'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(form)
      });
      const data = await res.json();
      if (data.success) { 
        showToast('Announcement saved');
        setForm({ title:'', description:'', media:'' }); 
        setEditingId(null);
        load(); 
      } else showToast(data.message, 'error');
    } catch (err) { showToast('Error', 'error'); } finally { setLoading(false); }
  };

  const startEdit = (p) => {
    setEditingId(p._id || p.id);
    setForm({ title: p.title, description: p.description, media: p.media || ''});
    setIsFormOpen(true);
  };
  const cancelEdit = () => { setEditingId(null); setForm({ title:'', description:'', media:'' }); setIsFormOpen(false); };
  const remove = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/announcements/${confirmDelete.id}`, { method:'DELETE', headers:{ Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) { showToast('Announcement deleted'); setConfirmDelete({ open: false, id: null }); load(); }
    } catch (err) { showToast('Failed', 'error'); } finally { setLoading(false); }
  };

  return (
    <div className="space-y-12">
      <ConfirmModal isOpen={confirmDelete.open} title="Purge Record?" message="Confirm permanent deletion." onConfirm={remove} onCancel={() => setConfirmDelete({ open: false, id: null })} loading={loading}/>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-8 border-b border-gray-100">
        
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <button onClick={() => { setLoading(true); load(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
          <div className="relative group flex-1 md:flex-none">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-gray-900 transition-colors" size={18} />
            <input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search Announcements..." 
              className="pl-12 pr-6 py-[18px] rounded-full bg-white border border-gray-100 shadow-sm focus:shadow-md focus:border-gray-200 outline-none transition-all w-full md:w-72 font-bold text-gray-900 placeholder-gray-400" 
            />
          </div>
          <ShinyButton onClick={() => setIsFormOpen(!isFormOpen)} variant={isFormOpen ? "danger" : "primary"} className={cn("transition-all rounded-full px-8 py-4", isFormOpen && "transform -rotate-[15deg] bg-red-50 text-red-500 border border-red-100 shadow-none hover:bg-red-100")}>
            {isFormOpen ? <X size={20} /> : "New Broadcast"}
          </ShinyButton>
        </div>
      </div>
      <AnimatePresence>
        {isFormOpen && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <SpotlightCard title="Create Announcement">
              <form onSubmit={handleSubmit} className="space-y-6">
                <PremiumInput label="Headline" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required />
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Upload Media Cover</label>
                  <input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                              
                              const tempUrl = URL.createObjectURL(file); setForm(prev => ({...prev, media: tempUrl})); setLoading(true); showToast('Compressing image...', 'info'); compressAndConvertToBase64(file).then(base64 => { setForm(prev => ({...prev, media: base64})); setLoading(false); showToast('Image ready', 'success'); }).catch(err => { console.error('Compression failed', err); setLoading(false); showToast('Image compression failed', 'error'); });
                          }
                      }}
                      className="w-full bg-gray-50/50 border border-gray-100 rounded-xl px-6 py-[13px] outline-none text-xs font-bold text-gray-800 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                  />
                  {form.media && <img src={form.media} alt="Preview" className={cn("transition-all duration-700 ease-in-out", loading && "grayscale blur-sm opacity-50", "h-20 w-32 object-cover rounded-xl mt-2 border border-gray-200")} />}
                </div>
                <div className="space-y-2"><textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} className="w-full bg-gray-50 border border-gray-100 rounded-xl p-6 h-32 focus:bg-white" placeholder="Content..."/></div>
                <div className="flex gap-4"><ShinyButton className="flex-1" loading={loading}>{editingId?"Update":"Post"}</ShinyButton></div>
              </form>
            </SpotlightCard>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="grid gap-6">
        {filteredItems.map(p=>(
          <div key={p._id || p.id} className="bg-white rounded-xl p-8 border border-gray-100 shadow-md flex justify-between items-center">
            <div>
              <h3 className="text-xl font-bold">{p.title}</h3>
              <p className="text-gray-500 text-sm mt-2 max-w-lg">{p.description}</p>
            </div>
            <div className="flex gap-3">
              <button onClick={()=>startEdit(p)} className="p-3 bg-gray-100 rounded-xl"><Edit3 size={16}/></button>
              <button onClick={()=>setConfirmDelete({open:true,id:p._id || p.id})} className="p-3 bg-red-50 text-red-500 rounded-xl"><Trash2 size={16}/></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const Subscribers = ({ showToast }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const token = localStorage.getItem('admin_token') || '';

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/subscribers`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setItems(data.subscribers);
    } catch (err) {
      showToast('Failed to load subscribers', 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const filteredItems = items.filter(s => 
    s.email.toLowerCase().includes(search.toLowerCase())
  );

  const remove = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/subscribers/${confirmDelete.id}`, { 
        method: 'DELETE', 
        headers: { Authorization: `Bearer ${token}` } 
      });
      const data = await res.json();
      if (data.success) {
        showToast('Subscriber deleted');
        setConfirmDelete({ open: false, id: null });
        load();
      }
    } catch (err) {
      showToast('Failed to purge entry', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-12">
      <ConfirmModal 
        isOpen={confirmDelete.open} 
        title="Revoke Subscription?" 
        message="This will remove the email from our active distribution lists. This action is irreversible." 
        onConfirm={remove} 
        onCancel={() => setConfirmDelete({ open: false, id: null })} 
        loading={loading}
      />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        
        <div className="flex flex-wrap items-center gap-6 w-full md:w-auto">
          <button onClick={() => { setLoading(true); load(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
          <div className="relative group flex-1 md:flex-none">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-gray-900 transition-colors" size={18} />
            <input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search Audience..." 
              className="pl-12 pr-6 py-[18px] rounded-full bg-white border border-gray-100 shadow-sm focus:shadow-md focus:border-gray-200 outline-none transition-all w-full md:w-72 font-bold text-gray-900 placeholder-gray-400" 
            />
          </div>
          <ShinyButton icon={Send} variant="secondary" onClick={() => showToast('Email broadcast is currently unavailable', 'info')} className="rounded-full px-8 py-4">
            Broadcast
          </ShinyButton>
        </div>
      </div>

      <SpotlightCard>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-50">
                <th className="pb-6 text-xs font-semibold text-gray-500 px-4">Email Identity</th>
                <th className="pb-6 text-xs font-semibold text-gray-500 px-4">Status</th>
                <th className="pb-6 text-xs font-semibold text-gray-500 px-4">Joined Date</th>
                <th className="pb-6 text-xs font-semibold text-gray-500 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredItems.map((s) => (
                <tr key={s._id || s.id} className="group hover:bg-gray-50/50 transition-colors">
                  <td className="py-6 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 group-hover:bg-primary/10 group-hover:text-primary transition-all">
                        <Mail size={18} />
                      </div>
                      <span className="font-bold text-gray-800">{s.email}</span>
                    </div>
                  </td>
                  <td className="py-6 px-4">
                    <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-semibold uppercase tracking-widest border border-emerald-100">
                      {s.status || 'Active'}
                    </span>
                  </td>
                  <td className="py-6 px-4">
                    <span className="text-xs font-bold text-gray-400">{new Date(s.createdAt).toLocaleDateString()}</span>
                  </td>
                  <td className="py-6 px-4 text-right">
                    <button onClick={() => setConfirmDelete({ open: true, id: s._id || s.id })} className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white transition-all ml-auto">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredItems.length === 0 && !loading && (
            <div className="py-20 text-center">
              <UserCheck size={48} className="text-gray-100 mx-auto mb-4" />
              <p className="text-gray-400 font-bold uppercase text-xs tracking-widest">No subscribers found</p>
            </div>
          )}
        </div>
      </SpotlightCard>
    </div>
  );
};

const Settings = ({ showToast, user }) => {
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState({ name:'', email:'', password:'', role:'admin' });
  const [site, setSite] = useState({ 
    address:'', 
    phone:'', 
    email:'' ,
    socials: { instagram: '', facebook: '', linkedin: '', youtube: '', twitter: '', whatsapp: '' },
    impactStats: {
      studentsReached: '1650+',
      institutions: '14+',
      workshops: '20+'
    }
  });
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const token = localStorage.getItem('admin_token') || '';

  const load = async () => {
    try {
      const resAdmins = await fetch(`${apiBase}/api/admin/users`, { headers:{ Authorization: `Bearer ${token}` } });
      const dataAdmins = await resAdmins.json();
      if (dataAdmins.success) setAdmins(dataAdmins.admins);
      
      const resSettings = await fetch(`${apiBase}/api/settings`);
      const dataSettings = await resSettings.json();
      if (dataSettings.success) setSite(dataSettings.settings);
    } catch (err) {
      showToast('Failed to load settings', 'error');
    }
  };
  useEffect(()=>{ load(); },[]);

  const createAdmin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/admin/users`, {
        method:'POST',
        headers:{ 'Content-Type':'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (data.success) { 
        showToast('Admin created successfully');
        setForm({ name:'', email:'', password:'', role:'admin' }); 
        load(); 
      } else {
        showToast(data.message || 'Authorization failed', 'error');
      }
    } catch (err) {
      showToast('Core communication error', 'error');
    } finally {
      setLoading(false);
    }
  };

  const removeAdmin = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/admin/users/${confirmDelete.id}`, { 
        method:'DELETE', 
        headers:{ Authorization: `Bearer ${token}` } 
      });
      const data = await res.json();
      if (data.success) {
        showToast('Access revoked');
        setConfirmDelete({ open: false, id: null });
        load();
      }
    } catch (err) {
      showToast('Revocation failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiBase}/api/settings`, {
        method:'PUT',
        headers:{ 'Content-Type':'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(site)
      });
      const data = await res.json();
      if (data.success) {
        showToast('Settings saved successfully');
        load();
      }
    } catch (err) {
      showToast('Synchronization failed', 'error');
    }
  };

  return (
    <div className="space-y-16">
      <ConfirmModal 
        isOpen={confirmDelete.open} 
        title="Remove Admin?" 
        message="This will immediately remove this user's admin privileges. This action is irreversible." 
        onConfirm={removeAdmin} 
        onCancel={() => setConfirmDelete({ open: false, id: null })} 
        loading={loading}
      />

      {user?.role === 'superadmin' && (
        <div className="grid lg:grid-cols-2 gap-16">
          <SpotlightCard title="Add New Admin" subtitle="Create a new admin account">
            <form onSubmit={createAdmin} className="space-y-8 mt-6">
              <PremiumInput label="Full Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g., Full Name" required />
              <PremiumInput label="Email Address" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} type="email" placeholder="user@domain.com" required />
              <PremiumInput label="Password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} type="password" placeholder="••••••••" required />
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Role</label>
                <select 
                  value={form.role} 
                  onChange={e=>setForm({...form,role:e.target.value})} 
                  className="w-full bg-gray-50/50 border border-gray-100 rounded-xl px-6 py-4 outline-none focus:bg-white focus:border-gray-900/20 font-semibold text-xs tracking-widest text-gray-800 transition-all uppercase"
                >
                  <option value="admin">Admin</option>
                  <option value="superadmin">Superadmin</option>
                </select>
              </div>
              <ShinyButton className="w-full" loading={loading} icon={UserPlus}>Create Admin</ShinyButton>
            </form>
          </SpotlightCard>

          <SpotlightCard title="Admin Users" subtitle="Active administrator accounts">
            <div className="space-y-2 max-h-[700px] overflow-auto pr-2 custom-scrollbar">
              {admins.map(a=>(
                <div key={a._id || a.id} className="flex justify-between items-center p-4 rounded-xl hover:bg-gray-50 transition-colors group border border-transparent hover:border-gray-100">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-bold text-lg">
                      {a.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{a.name}</h4>
                      <p className="text-xs font-medium text-gray-500 mt-0.5 capitalize">{a.role === 'superadmin' ? 'Superadmin' : 'Admin'} • {a.email}</p>
                    </div>
                  </div>
                  <button onClick={()=>setConfirmDelete({ open: true, id: a._id || a.id })} className="w-10 h-10 rounded-full flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"><Trash2 size={18} /></button>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </div>
      )}

      <SpotlightCard title="Website Settings" subtitle="Global configuration for the website">
        <form onSubmit={saveSettings} className="space-y-12 mt-10">
          <div className="grid md:grid-cols-3 gap-12">
            <PremiumInput label="Address" icon={MapPin} value={site.address||''} onChange={e=>setSite({...site,address:e.target.value})} placeholder="Street, Sector, City" />
            <PremiumInput label="Phone Number" icon={Phone} value={site.phone||''} onChange={e=>setSite({...site,phone:e.target.value})} placeholder="+91 00000 00000" />
            <PremiumInput label="Email" icon={Mail} value={site.email||''} onChange={e=>setSite({...site,email:e.target.value})} type="email" placeholder="contact@samikaran.org" />
          </div>

          <div className="pt-10 border-t border-gray-50">
            <div className="mb-8">
              <h4 className="text-lg font-semibold text-gray-900 tracking-tight uppercase">Public Impact Stats</h4>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Live counters shown on landing page</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              <PremiumInput label="Students Reached" value={site.impactStats.studentsReached} onChange={e=>setSite({...site, impactStats: {...site.impactStats, studentsReached: e.target.value}})} />
              <PremiumInput label="Institutions" value={site.impactStats.institutions} onChange={e=>setSite({...site, impactStats: {...site.impactStats, institutions: e.target.value}})} />
              <PremiumInput label="Workshops Conducted" value={site.impactStats.workshops} onChange={e=>setSite({...site, impactStats: {...site.impactStats, workshops: e.target.value}})} />
            </div>
          </div>

          <div className="pt-10 border-t border-gray-50">
            <div className="mb-8">
              <h4 className="text-lg font-semibold text-gray-900 tracking-tight uppercase">Social Links</h4>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Links for footer and contact pages</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              <PremiumInput label="Instagram" value={site.socials?.instagram || ''} onChange={e=>setSite({...site, socials: {...site.socials, instagram: e.target.value}})} placeholder="https://instagram.com/..." />
              <PremiumInput label="Facebook" value={site.socials?.facebook || ''} onChange={e=>setSite({...site, socials: {...site.socials, facebook: e.target.value}})} placeholder="https://facebook.com/..." />
              <PremiumInput label="LinkedIn" value={site.socials?.linkedin || ''} onChange={e=>setSite({...site, socials: {...site.socials, linkedin: e.target.value}})} placeholder="https://linkedin.com/in/..." />
              <PremiumInput label="YouTube" value={site.socials?.youtube || ''} onChange={e=>setSite({...site, socials: {...site.socials, youtube: e.target.value}})} placeholder="https://youtube.com/..." />
              <PremiumInput label="Twitter / X" value={site.socials?.twitter || ''} onChange={e=>setSite({...site, socials: {...site.socials, twitter: e.target.value}})} placeholder="https://twitter.com/..." />
              <PremiumInput label="WhatsApp" value={site.socials?.whatsapp || ''} onChange={e=>setSite({...site, socials: {...site.socials, whatsapp: e.target.value}})} placeholder="https://wa.me/..." />
            </div>
          </div>

          <div className="pt-10 border-t border-gray-50 flex justify-end">
            <ShinyButton className="w-full md:w-auto px-16" icon={CheckCircle2}>Save Settings</ShinyButton>
          </div>
        </form>
      </SpotlightCard>
    </div>
  );
};


const GalleryAdmin = ({ showToast }) => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title:'', description:'', image:'', is_active: true, sort_order: 0 });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const token = localStorage.getItem('admin_token') || '';

  const load = async () => {
    try {
      const res = await fetch(`${apiBase}/api/gallery`);
      const data = await res.json();
      if (data.success) setItems(data.gallery);
    } catch (err) {
      showToast('Failed to load gallery', 'error');
    }
  };
  useEffect(()=>{ load(); },[]);

  const filteredItems = items.filter(m => 
    (m.title || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = editingId ? `${apiBase}/api/gallery/${editingId}` : `${apiBase}/api/gallery`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers:{ 'Content-Type':'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (data.success) { 
        showToast(editingId ? 'Gallery Image updated' : 'Gallery Image added successfully');
        setForm({ title:'', description:'', image:'', is_active: true, sort_order: 0 }); 
        setEditingId(null);
        load(); 
        setIsFormOpen(false);
      } else {
        showToast(data.message || 'Operation failed', 'error');
      }
    } catch (err) {
      showToast('Connection error', 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (m) => {
    setEditingId(m.id);
    setForm({
      title: m.title || '',
      description: m.description || '',
      image: m.image || '',
      is_active: m.is_active !== undefined ? m.is_active : true,
      sort_order: m.sort_order || 0
    });
    setIsFormOpen(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ title:'', description:'', image:'', is_active: true, sort_order: 0 });
    setIsFormOpen(false);
  };

  const remove = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/gallery/${confirmDelete.id}`, { 
        method:'DELETE', 
        headers:{ Authorization: `Bearer ${token}` } 
      });
      const data = await res.json();
      if (data.success) {
        showToast('Image removed');
        setConfirmDelete({ open: false, id: null });
        load();
      }
    } catch (err) {
      showToast('Failed to remove entry', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ConfirmModal 
        isOpen={confirmDelete.open} 
        title="Remove Image?" 
        message="This will remove the image from the Moments Gallery." 
        onConfirm={remove} 
        onCancel={() => setConfirmDelete({ open: false, id: null })} 
        loading={loading}
      />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <button onClick={() => { setLoading(true); load(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
          <div className="relative group flex-1 w-full md:max-w-md">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search Gallery Images..." 
            className="pl-12 pr-6 py-3 rounded-xl bg-white border border-gray-200 shadow-sm outline-none transition-all w-full font-medium text-gray-900" 
          />
        </div>
        <ShinyButton 
          onClick={() => setIsFormOpen(!isFormOpen)} 
          variant={isFormOpen ? "danger" : "primary"}
          className="rounded-xl px-6 py-3"
        >
          {isFormOpen ? "Cancel" : "Add New Image"}
        </ShinyButton>
      </div>

      <FormModal isOpen={isFormOpen} title={editingId ? "Edit Image" : "Add Image"} onClose={cancelEdit}>
            <form onSubmit={handleSubmit} className="space-y-6">
                <PremiumInput label="Image Title (Optional)" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g., Happy Kids" />
                <PremiumInput label="Sort Order" value={form.sort_order} onChange={e=>setForm({...form,sort_order:Number(e.target.value)})} placeholder="e.g., 0" />
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 block mb-1">Upload Image</label>
                  <input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                              
                              const tempUrl = URL.createObjectURL(file); setForm(prev => ({...prev, image: tempUrl})); setLoading(true); showToast('Compressing image...', 'info'); compressAndConvertToBase64(file).then(base64 => { setForm(prev => ({...prev, image: base64})); setLoading(false); showToast('Image ready', 'success'); }).catch(err => { console.error('Compression failed', err); setLoading(false); showToast('Image compression failed', 'error'); });
                          }
                      }}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-800"
                  />
                  {form.image && <img src={form.image} alt="Preview" className={cn("transition-all duration-700 ease-in-out", loading && "grayscale blur-sm opacity-50", "h-20 w-32 object-cover rounded-xl mt-2 border border-gray-200")} />}
                </div>

                <div className="flex gap-4">
                  <ShinyButton className="flex-1" loading={loading}>
                    {editingId ? "Update Image" : "Save Image"}
                  </ShinyButton>
                </div>
              </form>
          </FormModal>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredItems.map((m)=>(
            <motion.div 
              key={m.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col"
            >
              <div className="h-48 bg-gray-50 relative overflow-hidden">
                <img 
                  src={m.image} 
                  className="w-full h-full object-cover" 
                  alt={m.title} 
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="text-lg font-bold text-gray-900 mb-4">{m.title || 'Untitled'}</h3>
                <div className="flex gap-2 mt-auto justify-end">
                  <button onClick={() => startEdit(m)} className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"><Edit3 size={16} /></button>
                  <button onClick={()=>setConfirmDelete({ open: true, id: m.id })} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"><Trash2 size={16} /></button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};


const MediaPostsManager = ({ showToast }) => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title:'', type:'News', description:'', mainImage:'', date: new Date().toISOString().split('T')[0], link:'' });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const token = localStorage.getItem('admin_token') || '';

  const load = async () => {
    try {
      const res = await fetch(`${apiBase}/api/media?compact=1&w=640&t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setItems(data.media || []);
    } catch (err) {
      showToast('Failed to load media archive', 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(()=>{ load(); },[]);

  const broadcastMediaUpdate = () => {
    clearCachedFetch('/api/media');
    clearCachedFetch('/api/bootstrap');
    try {
      localStorage.setItem('samikaran_media_version', String(Date.now()));
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event('samikaran:media-updated'));
  };

  const filteredItems = items.filter(m => 
    (m.type || '').toLowerCase() !== 'image' && (m.title || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (typeof form.mainImage === 'string' && form.mainImage.startsWith('blob:')) {
      showToast('Image is still compressing — please wait a second and try again.', 'error');
      return;
    }
    setLoading(true);
    try {
      const isProxyUrl = editingId && typeof form.mainImage === 'string' && form.mainImage.includes(`/api/media/${editingId}/image`);
      const payload = { ...form, gallery: [] };
      if (isProxyUrl) {
        delete payload.mainImage;
        delete payload.url;
      }
      const url = editingId ? `${apiBase}/api/media/${editingId}` : `${apiBase}/api/media`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers:{ 'Content-Type':'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) { 
        broadcastMediaUpdate();
        showToast(editingId ? 'Media Post updated' : 'Media Post added successfully');
        setForm({ title:'', type:'News', description:'', mainImage:'', date: new Date().toISOString().split('T')[0], link:'' }); 
        setEditingId(null);
        await load(); 
        setIsFormOpen(false);
      } else {
        showToast(data.message || 'Operation failed', 'error');
      }
    } catch (err) {
      showToast('Connection error', 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (m) => {
    setEditingId(m._id || m.id);
    setForm({
      title: m.title || '',
      type: m.type || 'News',
      description: m.description || '',
      mainImage: m.mainImage || m.url || '',
      date: (m.date || m.created_at) ? String(m.date || m.created_at).split('T')[0] : new Date().toISOString().split('T')[0],
      link: m.link || ''
    });
    setIsFormOpen(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ title:'', type:'News', description:'', mainImage:'', date: new Date().toISOString().split('T')[0], link:'' });
    setIsFormOpen(false);
  };

  const remove = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/media/${confirmDelete.id}`, { 
        method:'DELETE', 
        headers:{ Authorization: `Bearer ${token}` } 
      });
      const data = await res.json();
      if (data.success) {
        broadcastMediaUpdate();
        showToast('Media post removed');
        setConfirmDelete({ open: false, id: null });
        await load();
      }
    } catch (err) {
      showToast('Failed to remove entry', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ConfirmModal 
        isOpen={confirmDelete.open} 
        title="Remove Media Post?" 
        message="This will permanently delete this media post." 
        onConfirm={remove} 
        onCancel={() => setConfirmDelete({ open: false, id: null })} 
        loading={loading}
      />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <button onClick={() => { setLoading(true); load(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
        <div className="relative group flex-1 w-full md:max-w-md">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-gray-900 transition-colors" size={18} />
          <input 
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search Media Posts..." 
            className="pl-12 pr-6 py-3 rounded-xl bg-white border border-gray-200 shadow-sm outline-none transition-all w-full font-medium text-gray-900" 
          />
        </div>
        <ShinyButton 
          onClick={() => setIsFormOpen(!isFormOpen)} 
          variant={isFormOpen ? "danger" : "primary"}
          className="rounded-xl px-6 py-3"
        >
          {isFormOpen ? "Cancel" : "Add Media Post"}
        </ShinyButton>
      </div>

      <FormModal isOpen={isFormOpen} title={editingId ? "Edit Media Post" : "Add Media Post"} onClose={cancelEdit}>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <PremiumInput label="Title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Post title" required />
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Category</label>
              <select 
                value={form.type}
                onChange={e=>setForm({...form,type:e.target.value})}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-800"
              >
                <option value="News">News</option>
                <option value="Event">Event</option>
                <option value="Award">Award</option>
                <option value="Press Release">Press Release</option>
              </select>
            </div>
          </div>
          
          <div className="grid md:grid-cols-2 gap-6">
            <PremiumInput label="External Link (Optional)" value={form.link} onChange={e=>setForm({...form,link:e.target.value})} placeholder="https://..." />
            <PremiumInput label="Date" type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} required />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Description</label>
            <textarea 
              value={form.description} 
              onChange={e=>setForm({...form,description:e.target.value})} 
              placeholder="Short description..." 
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-800 h-24 resize-none" 
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 ml-1 mb-1 block">Upload Image</label>
            <input 
                type="file" 
                accept="image/*"
                onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                        const tempUrl = URL.createObjectURL(file); setForm(prev => ({...prev, mainImage:tempUrl})); setLoading(true); showToast('Compressing image...', 'info'); compressAndConvertToBase64(file).then(base64 => { setForm(prev => ({...prev, mainImage:base64})); setLoading(false); showToast('Image ready', 'success'); }).catch(err => { console.error('Compression failed', err); setLoading(false); showToast('Image compression failed', 'error'); });
                    }
                }}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-800"
            />
            {form.mainImage && <img src={form.mainImage} alt="Preview" className="h-32 w-48 object-cover rounded-xl mt-2 border border-gray-200" />}
          </div>

          <ShinyButton type="submit" className="w-full rounded-xl py-4" disabled={loading}>
            {loading ? 'Saving...' : (editingId ? 'Save Changes' : 'Publish Media Post')}
          </ShinyButton>
        </form>
      </FormModal>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredItems.map((m, i) => (
            <motion.div 
              key={m._id || m.id || i}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="group relative bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all"
            >
              <div className="aspect-[4/3] bg-gray-100 relative">
                {m.mainImage || m.url ? (
                  <img src={m.mainImage || m.url} alt={m.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-200"><ImageIcon size={32} /></div>
                )}
                <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-md px-2 py-0.5 rounded text-[10px] font-bold text-gray-900 uppercase shadow-sm">
                  {m.type}
                </div>
              </div>
              <div className="p-4">
                <h4 className="font-bold text-gray-900 line-clamp-1">{m.title}</h4>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{m.description}</p>
                <div className="mt-4 flex gap-2">
                  <button onClick={() => startEdit(m)} className="flex-1 py-2 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors">Edit</button>
                  <button onClick={() => setConfirmDelete({ open: true, id: m._id || m.id })} className="flex-1 py-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors">Delete</button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {filteredItems.length === 0 && (
        <div className="text-center py-20 bg-gray-50 rounded-2xl border border-gray-100 border-dashed">
          <ImageIcon className="mx-auto h-12 w-12 text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">No media posts found</p>
        </div>
      )}
    </div>
  );
};


const CarouselManager = ({ showToast }) => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title:'', type:'image', description:'', mainImage:'', gallery:[], link:'' });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const token = localStorage.getItem('admin_token') || '';

  const load = async () => {
    try {
      const res = await fetch(`${apiBase}/api/media?compact=1&w=800&t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setItems(data.media || []);
    } catch (err) {
      showToast('Failed to load media archive', 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(()=>{ load(); },[]);

  const broadcastMediaUpdate = () => {
    clearCachedFetch('/api/media');
    clearCachedFetch('/api/bootstrap');
    try {
      localStorage.setItem('samikaran_media_version', String(Date.now()));
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event('samikaran:media-updated'));
  };

  const filteredItems = items.filter(m => 
    (m.title || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (typeof form.mainImage === 'string' && form.mainImage.startsWith('blob:')) {
      showToast('Image is still compressing — please wait a second and try again.', 'error');
      return;
    }
    setLoading(true);
    try {
      const isProxyUrl = editingId && typeof form.mainImage === 'string' && form.mainImage.includes(`/api/media/${editingId}/image`);
      const payload = { ...form, gallery: [] };
      if (isProxyUrl) {
        delete payload.mainImage;
        delete payload.url;
      }
      const url = editingId ? `${apiBase}/api/media/${editingId}` : `${apiBase}/api/media`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers:{ 'Content-Type':'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) { 
        broadcastMediaUpdate();
        showToast(editingId ? 'Carousel Image updated' : 'Carousel Image added successfully');
        setForm({ title:'', type:'image', description:'', mainImage:'', gallery:[], link:'' }); 
        setEditingId(null);
        await load(); 
        setIsFormOpen(false);
      } else {
        showToast(data.message || 'Operation failed', 'error');
      }
    } catch (err) {
      showToast('Connection error', 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (m) => {
    setEditingId(m._id || m.id);
    setForm({
      title: m.title,
      type: m.type || 'image',
      description: m.description || '',
      mainImage: m.mainImage || m.url, // Fallback to url if mainImage missing
      gallery: [],
      link: m.link || ''
    });
    setIsFormOpen(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ title:'', type:'image', description:'', mainImage:'', gallery:[], link:'' });
    setIsFormOpen(false);
  };

  const remove = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/media/${confirmDelete.id}`, { 
        method:'DELETE', 
        headers:{ Authorization: `Bearer ${token}` } 
      });
      const data = await res.json();
      if (data.success) {
        broadcastMediaUpdate();
        showToast('Image removed');
        setConfirmDelete({ open: false, id: null });
        await load();
      }
    } catch (err) {
      showToast('Failed to remove entry', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ConfirmModal 
        isOpen={confirmDelete.open} 
        title="Remove Image?" 
        message="This will remove the image from the 3D Carousel." 
        onConfirm={remove} 
        onCancel={() => setConfirmDelete({ open: false, id: null })} 
        loading={loading}
      />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <button onClick={() => { setLoading(true); load(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
          <div className="relative group flex-1 w-full md:max-w-md">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search Carousel Images..." 
            className="pl-12 pr-6 py-3 rounded-xl bg-white border border-gray-200 shadow-sm outline-none transition-all w-full font-medium text-gray-900" 
          />
        </div>
        <ShinyButton 
          onClick={() => setIsFormOpen(!isFormOpen)} 
          variant={isFormOpen ? "danger" : "primary"}
          className="rounded-xl px-6 py-3"
        >
          {isFormOpen ? "Cancel" : "Add New Image"}
        </ShinyButton>
      </div>

      <FormModal isOpen={isFormOpen} title={editingId ? "Edit Image" : "Add Image"} onClose={cancelEdit}>
            <form onSubmit={handleSubmit} className="space-y-6">
                <PremiumInput label="Image Title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g., Workshop 2024" required />
                <PremiumInput label="Category" value={form.category} onChange={e=>setForm({...form,category:e.target.value})} placeholder="e.g., general, event" />
                <PremiumInput label="Description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Short description for the image" />
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 block mb-1">Media Type</label>
                  <select value={form.type} onChange={e=>setForm({...form,type:e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-800">
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 block mb-1">Upload Image</label>
                  <input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                               // 2MB limit
                              const tempUrl = URL.createObjectURL(file); setForm(prev => ({...prev, mainImage:tempUrl, url: tempUrl})); setLoading(true); showToast('Compressing image...', 'info'); compressAndConvertToBase64(file).then(base64 => { setForm(prev => ({...prev, mainImage:base64, url: base64})); setLoading(false); showToast('Image ready', 'success'); }).catch(err => { console.error('Compression failed', err); setLoading(false); showToast('Image compression failed', 'error'); });
                          }
                      }}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-800"
                  />
                  {form.mainImage && <img src={form.mainImage} alt="Preview" className={cn("transition-all duration-700 ease-in-out", loading && "grayscale blur-sm opacity-50", "h-32 w-auto object-cover rounded-xl mt-2 border border-gray-200")} />}
                </div>

                <div className="flex gap-4">
                  <ShinyButton className="flex-1" loading={loading}>
                    {editingId ? "Update Image" : "Save Image"}
                  </ShinyButton>
                </div>
              </form>
          </FormModal>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredItems.map((m)=>(
            <motion.div 
              key={m._id || m.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col"
            >
              <div className="h-48 bg-gray-50 relative overflow-hidden">
                <img 
                  src={m.mainImage || m.url} 
                  className="w-full h-full object-cover" 
                  alt={m.title} 
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="text-lg font-bold text-gray-900 mb-4">{m.title}</h3>
                <div className="flex gap-2 mt-auto justify-end">
                  <button onClick={() => startEdit(m)} className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"><Edit3 size={16} /></button>
                  <button onClick={()=>setConfirmDelete({ open: true, id: m._id || m.id })} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"><Trash2 size={16} /></button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

const TestimonialsAdmin = ({ showToast }) => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name:'', role:'', text:'', avatar:'', is_active: true });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const token = localStorage.getItem('admin_token') || '';

  const load = async () => {
    try {
      const res = await fetch(`${apiBase}/api/testimonials?compact=1&t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setItems(data.testimonials || []);
      } else {
        showToast(data.message || 'Failed to load testimonials', 'error');
      }
    } catch (err) {
      showToast('Failed to load testimonials', 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(()=>{ load(); },[]);

  const broadcastTestimonialsUpdate = () => {
    clearCachedFetch('/api/testimonials');
    clearCachedFetch('/api/bootstrap');
    try {
      localStorage.setItem('samikaran_testimonials_version', String(Date.now()));
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event('samikaran:testimonials-updated'));
  };

  const filteredItems = items.filter(t => 
    (t.name || '').toLowerCase().includes(search.toLowerCase()) || 
    (t.text || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (typeof form.avatar === 'string' && form.avatar.startsWith('blob:')) {
      showToast('Avatar image is still compressing — please wait a second and try again.', 'error');
      return;
    }
    setLoading(true);
    try {
      const isProxyUrl = editingId && typeof form.avatar === 'string' && form.avatar.includes(`/api/testimonials/${editingId}/avatar`);
      const payload = { ...form };
      if (isProxyUrl) {
        delete payload.avatar;
      }
      const url = editingId ? `${apiBase}/api/testimonials/${editingId}` : `${apiBase}/api/testimonials`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers:{ 'Content-Type':'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) { 
        broadcastTestimonialsUpdate();
        showToast(editingId ? 'Testimonial updated' : 'Testimonial added');
        setForm({ name:'', role:'', text:'', avatar:'', is_active: true }); 
        setEditingId(null);
        await load(); 
        setIsFormOpen(false);
      } else {
        showToast(data.message || 'Operation failed', 'error');
      }
    } catch (err) {
      showToast('Connection error', 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (t) => {
    setEditingId(t.id);
    setForm({
      name: t.name,
      role: t.role || '',
      text: t.text,
      avatar: t.avatar || '',
      is_active: t.is_active
    });
    setIsFormOpen(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ name:'', role:'', text:'', avatar:'', is_active: true });
    setIsFormOpen(false);
  };

  const remove = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/testimonials/${confirmDelete.id}`, { 
        method:'DELETE', 
        headers:{ Authorization: `Bearer ${token}` } 
      });
      const data = await res.json();
      if (data.success) {
        broadcastTestimonialsUpdate();
        showToast('Testimonial deleted from database');
        setConfirmDelete({ open: false, id: null });
        await load();
      } else {
        showToast(data.message || 'Failed to delete testimonial', 'error');
      }
    } catch (err) {
      showToast('Failed to remove entry', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ConfirmModal 
        isOpen={confirmDelete.open} 
        title="Remove Testimonial?" 
        message="Are you sure you want to delete this testimonial?" 
        onConfirm={remove} 
        onCancel={() => setConfirmDelete({ open: false, id: null })} 
        loading={loading}
      />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <button onClick={() => { setLoading(true); load(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
          <div className="relative group flex-1 w-full md:max-w-md">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search Testimonials..." 
            className="pl-12 pr-6 py-3 rounded-xl bg-white border border-gray-200 shadow-sm outline-none transition-all w-full font-medium text-gray-900" 
          />
        </div>
        <ShinyButton 
          onClick={() => setIsFormOpen(!isFormOpen)} 
          variant={isFormOpen ? "danger" : "primary"}
          className="rounded-xl px-6 py-3"
        >
          {isFormOpen ? "Cancel" : "Add Testimonial"}
        </ShinyButton>
      </div>

      <FormModal isOpen={isFormOpen} title={editingId ? "Edit Testimonial" : "Add Testimonial"} onClose={cancelEdit}>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <PremiumInput label="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g., Your Name" required />
                  <PremiumInput label="Role" value={form.role} onChange={e=>setForm({...form,role:e.target.value})} placeholder="e.g., Student" />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 block mb-1">Testimonial Text</label>
                  <textarea 
                    value={form.text} 
                    onChange={e=>setForm({...form,text:e.target.value})} 
                    placeholder="Their feedback..." 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-800 h-24 resize-none" 
                    required 
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 block mb-1">Avatar Image (Optional)</label>
                  <div className="flex flex-wrap items-center gap-3 mb-3">
                    {['Mia', 'Felix', 'Alex', 'Sam', 'Jordan', 'Taylor'].map(seed => (
                      <button
                        key={seed}
                        type="button"
                        onClick={() => setForm({...form, avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`})}
                        className={`w-12 h-12 rounded-full overflow-hidden border-2 transition-all hover:scale-110 ${form.avatar?.includes(seed) ? 'border-indigo-600 shadow-md ring-2 ring-indigo-100 scale-110' : 'border-gray-200 hover:border-gray-300'}`}
                      >
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`} alt={seed} className="w-full h-full bg-gray-50" />
                      </button>
                    ))}
                    <button type="button" onClick={() => setForm({...form, avatar: ''})} className="px-3 py-1.5 bg-gray-50 text-gray-600 rounded-lg text-xs font-medium border border-gray-200 hover:bg-gray-100 ml-2 active:scale-95 transition-all">Clear</button>
                  </div>
                  <input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                               // 2MB limit
                              const tempUrl = URL.createObjectURL(file); setForm(prev => ({...prev, avatar:tempUrl})); setLoading(true); showToast('Compressing image...', 'info'); compressAndConvertToBase64(file).then(base64 => { setForm(prev => ({...prev, avatar:base64})); setLoading(false); showToast('Image ready', 'success'); }).catch(err => { console.error('Compression failed', err); setLoading(false); showToast('Image compression failed', 'error'); });
                          }
                      }}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-800"
                  />
                  {form.avatar && <img src={form.avatar} alt="Preview" className={cn("transition-all duration-700 ease-in-out", loading && "grayscale blur-sm opacity-50", "h-16 w-16 object-cover rounded-full mt-2 border border-gray-200")} />}
                </div>

                <div className="flex items-center gap-2">
                  <input type="checkbox" id="isActive" checked={form.is_active} onChange={e=>setForm({...form, is_active: e.target.checked})} className="w-4 h-4 rounded border-gray-300" />
                  <label htmlFor="isActive" className="text-sm font-medium text-gray-700">Active (Visible on website)</label>
                </div>

                <div className="flex gap-4">
                  <ShinyButton className="flex-1" loading={loading}>
                    {editingId ? "Update Testimonial" : "Save Testimonial"}
                  </ShinyButton>
                </div>
              </form>
          </FormModal>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredItems.map((t)=>(
            <motion.div 
              key={t.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col"
            >
              <div className="flex items-center gap-4 mb-4">
                {t.avatar ? (
                  <img src={t.avatar} alt={t.name} className="w-12 h-12 rounded-full object-cover border border-gray-100" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-500 font-bold text-xl">{t.name.charAt(0)}</div>
                )}
                <div>
                  <h4 className="font-bold text-gray-900">{t.name}</h4>
                  <p className="text-xs text-gray-500">{t.role}</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 line-clamp-4 italic flex-1">"{t.text}"</p>
              
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${t.is_active ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
                  {t.is_active ? 'Active' : 'Hidden'}
                </span>
                <div className="flex gap-2">
                  <button onClick={() => startEdit(t)} className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"><Edit3 size={16} /></button>
                  <button onClick={()=>setConfirmDelete({ open: true, id: t.id })} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"><Trash2 size={16} /></button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

const CausesAdmin = ({ showToast }) => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title:'', description:'', amount: 0, is_active: true });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const token = localStorage.getItem('admin_token') || '';

  const load = async () => {
    try {
      const res = await fetch(`${apiBase}/api/causes`);
      const data = await res.json();
      if (data.success) setItems(data.causes);
    } catch (err) {
      showToast('Failed to load causes', 'error');
    }
  };
  useEffect(()=>{ load(); },[]);

  const filteredItems = items.filter(c => 
    c.title.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = editingId ? `${apiBase}/api/causes/${editingId}` : `${apiBase}/api/causes`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers:{ 'Content-Type':'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (data.success) { 
        showToast(editingId ? 'Cause updated' : 'Cause added successfully');
        setForm({ title:'', description:'', amount: 0, is_active: true }); 
        setEditingId(null);
        load(); 
        setIsFormOpen(false);
      } else {
        showToast(data.message || 'Operation failed', 'error');
      }
    } catch (err) {
      showToast('Connection error', 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (c) => {
    setEditingId(c.id);
    setForm({
      title: c.title,
      description: c.description,
      amount: c.amount,
      is_active: c.is_active
    });
    setIsFormOpen(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ title:'', description:'', amount: 0, is_active: true });
    setIsFormOpen(false);
  };

  const remove = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/causes/${confirmDelete.id}`, { 
        method:'DELETE', 
        headers:{ Authorization: `Bearer ${token}` } 
      });
      const data = await res.json();
      if (data.success) {
        showToast('Cause removed');
        setConfirmDelete({ open: false, id: null });
        load();
      }
    } catch (err) {
      showToast('Failed to remove entry', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ConfirmModal 
        isOpen={confirmDelete.open} 
        title="Remove Cause?" 
        message="This will remove the cause permanently." 
        onConfirm={remove} 
        onCancel={() => setConfirmDelete({ open: false, id: null })} 
        loading={loading}
      />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <button onClick={() => { setLoading(true); load(); }} className="flex-none p-3 rounded-full bg-white border border-gray-100 shadow-sm hover:bg-gray-50 text-gray-600 transition-all active:scale-95" title="Refresh"><RefreshCcw size={18} /></button>
          <div className="relative group flex-1 w-full md:max-w-md">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search Causes..." 
            className="pl-12 pr-6 py-3 rounded-xl bg-white border border-gray-200 shadow-sm outline-none transition-all w-full font-medium text-gray-900" 
          />
        </div>
        <ShinyButton 
          onClick={() => setIsFormOpen(!isFormOpen)} 
          variant={isFormOpen ? "danger" : "primary"}
          className="rounded-xl px-6 py-3"
        >
          {isFormOpen ? "Cancel" : "Add New Cause"}
        </ShinyButton>
      </div>

      <FormModal isOpen={isFormOpen} title={editingId ? "Edit Cause" : "Add Cause"} onClose={cancelEdit}>
        <form onSubmit={handleSubmit} className="space-y-6">
            <PremiumInput label="Cause Title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g., Sponsor a Child Education" required />
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 block mb-1">Description</label>
              <textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} required placeholder="Provide books, uniform, and tuition..." className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-800 min-h-[100px]"></textarea>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 block mb-1">Amount (₹)</label>
              <input type="number" value={form.amount} onChange={e=>setForm({...form,amount:Number(e.target.value)})} required className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-800" />
            </div>
            <div className="flex items-center gap-2 mt-2">
              <input type="checkbox" id="causeActive" checked={form.is_active} onChange={e=>setForm({...form, is_active: e.target.checked})} className="w-4 h-4 rounded border-gray-300" />
              <label htmlFor="causeActive" className="text-sm font-medium text-gray-700">Active (Visible on website)</label>
            </div>
            <div className="flex gap-4">
              <ShinyButton className="flex-1" loading={loading}>
                {editingId ? "Update Cause" : "Save Cause"}
              </ShinyButton>
            </div>
        </form>
      </FormModal>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredItems.map((c)=>(
            <motion.div 
              key={c.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col p-6"
            >
              <h3 className="text-lg font-bold text-gray-900 mb-2">{c.title}</h3>
              <p className="text-sm text-gray-600 line-clamp-3 mb-4">{c.description}</p>
              <p className="text-sm font-black text-emerald-600 mb-4">₹{c.amount}</p>
              
              <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100">
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${c.is_active ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
                  {c.is_active ? 'Active' : 'Hidden'}
                </span>
                <div className="flex gap-2">
                  <button onClick={() => startEdit(c)} className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"><Edit3 size={16} /></button>
                  <button onClick={()=>setConfirmDelete({ open: true, id: c.id })} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"><Trash2 size={16} /></button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

const SiteContentManager = ({ showToast }) => {
  const [activeTab, setActiveTab] = useState('hero');

  return (
    <div className="space-y-6">
      <div className="sticky top-[80px] md:top-[90px] z-20 bg-gray-50/90 backdrop-blur-md flex gap-4 border-b border-gray-200 py-2 -my-2 mb-4">
        <button 
          onClick={() => setActiveTab('hero')} 
          className={`pb-2 px-4 text-sm font-bold transition-all ${activeTab === 'hero' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-800'}`}
        >
          Home Page Hero Section
        </button>
        <button 
          onClick={() => setActiveTab('testimonials')} 
          className={`pb-2 px-4 text-sm font-bold transition-all ${activeTab === 'testimonials' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-800'}`}
        >
          Testimonials
        </button>
        <button 
            onClick={() => setActiveTab('media')} 
            className={`pb-2 px-4 text-sm font-bold transition-all ${activeTab === 'media' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-800'}`}
          >
            Media Posts
          </button>
          <button 
            onClick={() => setActiveTab('causes')} 
          className={`pb-2 px-4 text-sm font-bold transition-all ${activeTab === 'causes' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-800'}`}
        >
          Donation Causes
        </button>
      </div>
      
      {activeTab === 'hero' && <CarouselManager showToast={showToast} />}
      {activeTab === 'testimonials' && <TestimonialsAdmin showToast={showToast} />}
      {activeTab === 'causes' && <CausesAdmin showToast={showToast} />}
        {activeTab === 'media' && <MediaPostsManager showToast={showToast} />}
    </div>
  );
};

const AdminApp = () => {
  const auth = useAuth();
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    if (message === 'Invalid or expired token' || message === 'Authentication required') {
      auth.logout();
    }
  };

  if (!auth.token) {
    return (
      <div className="font-sans selection:bg-gray-900 selection:text-white">
        <AnimatePresence>
          {toast && <Toast {...toast} onClose={() => setToast(null)} />}
        </AnimatePresence>
        <Routes>
          <Route path="/bootstrap" element={<Bootstrap />} />
          <Route path="*" element={<Login onLogin={auth.login} />} />
        </Routes>
      </div>
    );
  }

  return (
    <div className="font-sans selection:bg-gray-900 selection:text-white">
      <AnimatePresence>
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}
      </AnimatePresence>
      <AdminLayout onLogout={auth.logout} showToast={showToast} user={auth.user} />
    </div>
  );
};

export default AdminApp;
