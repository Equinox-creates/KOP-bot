import React, { useEffect, useState } from 'react';
import { Bot, QrCode, Copy, Trash2, LogIn, LogOut, KeyRound, ExternalLink, Activity, Plus, AlertCircle, LayoutDashboard, Terminal, Shield, Zap, Menu, X, CheckCircle2, MessageSquare, Briefcase, Camera, Image as ImageIcon, Upload, Info, Database, Cpu, Network, Server, Clock, Settings, AlertTriangle, Save, Power, Pen } from 'lucide-react';

interface BotInfo {
  username?: string;
  tag?: string;
  id?: string;
  avatarUrl?: string | null;
}

interface ServerData {
  status: string;
  bot: BotInfo | null;
  hasToken: boolean;
  appUrl: string;
}

interface MonitorData {
  success: boolean;
  uptime: number;
  memory: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
  };
  bot: {
    ping: number;
    guilds: number;
    users: number;
    channels: number;
  } | null;
}

export default function App() {
  const [data, setData] = useState<ServerData | null>(null);
  const [monitorData, setMonitorData] = useState<MonitorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [guilds, setGuilds] = useState<any[]>([]);
  const fetchGuilds = async () => {
    try {
      const res = await fetch('/api/guilds');
      const data = await res.json();
      if (data.success) {
        setGuilds(data.guilds);
      }
    } catch(e) {}
  };
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Profile Studio State
  const defaultProfile = {
    username: '',
    tag: '',
    avatarUrl: '',
    bannerUrl: '',
    description: 'Welcome to the control center. This dashboard provides a clean interface to manage your bot\'s core functionalities.'
  };
  const [profileData, setProfileData] = useState(defaultProfile);
  const [editForm, setEditForm] = useState(defaultProfile);
  const [isSaving, setIsSaving] = useState(false);
  const [isProfileLoaded, setIsProfileLoaded] = useState(false);

  // Modals & Navigation Guards
  const [activeModal, setActiveModal] = useState<'avatar' | 'banner' | null>(null);
  const [modulesConfig, setModulesConfig] = useState<any>(null);
  const [editModuleForm, setEditModuleForm] = useState<any>(null);
  const [activeModuleEdit, setActiveModuleEdit] = useState<string | null>(null);
  const [isSavingModule, setIsSavingModule] = useState(false);
  const [tempMediaUrl, setTempMediaUrl] = useState('');
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingTab, setPendingTab] = useState<string | null>(null);

  // Robust, exact check to prevent false positives on load
  const hasUnsavedChanges = isProfileLoaded && (
    profileData.username !== editForm.username ||
    profileData.tag !== editForm.tag ||
    profileData.avatarUrl !== editForm.avatarUrl ||
    profileData.bannerUrl !== editForm.bannerUrl ||
    profileData.description !== editForm.description
  );

  useEffect(() => {
    const fetchInitData = async () => {
      try {
        const [profileRes, modulesRes] = await Promise.all([
          fetch('/api/profile'),
          fetch('/api/modules')
        ]);
        const json = await profileRes.json();
        const modulesJson = await modulesRes.json();
        if (json.success && json.data) {
          const merged = {
            username: json.data.username || '',
            tag: json.data.tag || '',
            avatarUrl: json.data.avatarUrl || '',
            bannerUrl: json.data.bannerUrl || '',
            description: json.data.description || defaultProfile.description
          };
          setProfileData(merged);
          setEditForm(merged);
        }
        if (modulesJson.success && modulesJson.data) {
          setModulesConfig(modulesJson.data);
        }
      } catch (err) {
        console.error("Failed to load initial data", err);
      } finally {
        setIsProfileLoaded(true);
      }
    };
    fetchInitData();
  }, []);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const [resStatus, resMonitor] = await Promise.all([
          fetch('/api/status'),
          fetch('/api/monitor')
        ]);
        const json = await resStatus.json();
        const monitorJson = await resMonitor.json();
        
        setData(json);
        if (monitorJson.success) {
          setMonitorData(monitorJson);
        }
        
        // Only update profile defaults if no custom name is set
        if (json.bot) {
          setProfileData(prev => {
            if (!prev.username) {
              return {
                ...prev,
                username: json.bot.username || 'Discord Bot Console',
                tag: json.bot.tag ? `@${json.bot.tag}` : 'bot#0000',
                avatarUrl: json.bot.avatarUrl || '',
                bannerUrl: json.bot.bannerUrl || ''
              };
            }
            return prev;
          });
          setEditForm(prevEdit => {
            if (!prevEdit.username) {
              return {
                ...prevEdit,
                username: json.bot.username || 'Discord Bot Console',
                tag: json.bot.tag ? `@${json.bot.tag}` : 'bot#0000',
                avatarUrl: json.bot.avatarUrl || '',
                bannerUrl: json.bot.bannerUrl || ''
              };
            }
            return prevEdit;
          });
        }

      } catch (err: any) {
        if (err.name !== 'TypeError' || err.message !== 'Failed to fetch') {
          console.error("Failed to fetch bot status", err);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeModal || showUnsavedDialog) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [activeModal, showUnsavedDialog]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        if (navigator.vibrate) navigator.vibrate(200);
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleTabClick = (tabId: string) => {
    if (hasUnsavedChanges && tabId !== activeTab) {
      setPendingTab(tabId);
      setShowUnsavedDialog(true);
      if (navigator.vibrate) navigator.vibrate(200);
    } else {
      setActiveTab(tabId);
      setMobileMenuOpen(false);
    }
  };

  const toggleBot = async (action: 'start' | 'stop') => {
    try {
      setLoading(true);
      await fetch('/api/bot/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      // Will be refreshed by the next 5s interval, or we can fetch manually
      const res = await fetch('/api/status');
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to toggle bot:", err);
    } finally {
      setLoading(false);
    }
  };

  const openModuleEdit = (modKey: string) => {
    setActiveModuleEdit(modKey);
    setEditModuleForm({ ...modulesConfig[modKey] });
  };
  
  const saveModuleChanges = async () => {
    if (!activeModuleEdit || !editModuleForm) return;
    setIsSavingModule(true);
    try {
      const newConfig = { ...modulesConfig, [activeModuleEdit]: editModuleForm };
      const res = await fetch('/api/modules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newConfig)
      });
      if (res.ok) {
        setModulesConfig(newConfig);
        setActiveModuleEdit(null);
      }
    } catch (err) {
      alert('Failed to save module config');
    } finally {
      setIsSavingModule(false);
    }
  };

  const saveChanges = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm)
      });
      if (res.ok) {
        setProfileData(editForm);
      }
    } catch (err) {
      alert('Failed to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  const openModal = (type: 'avatar' | 'banner') => {
    setActiveModal(type);
    setTempMediaUrl(type === 'avatar' ? editForm.avatarUrl : editForm.bannerUrl);
  };

  const confirmModal = () => {
    setEditForm(prev => ({
      ...prev,
      [activeModal === 'avatar' ? 'avatarUrl' : 'bannerUrl']: tempMediaUrl
    }));
    setActiveModal(null);
  };

  const triggerApi = async (endpoint: string, method: string = 'GET') => {
    try {
      const res = await fetch(endpoint, { method });
      const resData = await res.json();
      if (resData.success) {
        alert("Success: " + resData.message);
      } else {
        alert("Response: " + (resData.error || resData.message || JSON.stringify(resData)));
      }
    } catch (err) {
      alert("Failed to trigger API.");
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'general', label: 'General Settings', icon: Settings },
    { id: 'monitor', label: 'System Monitor', icon: Activity },
    { id: 'actions', label: 'Bot Actions', icon: Terminal },
    { id: 'setup', label: 'Configuration', icon: Shield },
  ];

  const renderContent = () => {
    if (activeTab === 'dashboard') {
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden group">
              {profileData.avatarUrl ? (
                <div 
                  className="absolute top-0 right-0 w-32 h-32 opacity-20 mix-blend-screen pointer-events-none transition-transform group-hover:scale-110 duration-500"
                  style={{ 
                    backgroundImage: `url(${profileData.avatarUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    maskImage: 'radial-gradient(circle at top right, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 70%)',
                    WebkitMaskImage: 'radial-gradient(circle at top right, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 70%)'
                  }}
                />
              ) : (
                <div className="absolute top-0 right-0 p-4 opacity-10 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform">
                  <div className="w-24 h-24 rounded-full skeleton-loader" />
                </div>
              )}
              <div className="relative z-10 w-full">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-50 text-sm font-medium mb-1">Bot Status</p>
                    <div className="flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${data?.bot ? 'bg-purple-100 shadow-[0_0_10px_rgba(255,255,255,0.8)]' : 'bg-zinc-600'}`} />
                      <h3 className="text-2xl font-bold text-purple-50">{data?.status || 'Loading...'}</h3>
                    </div>
                  </div>
                  {data?.hasToken && (
                    <button 
                      onClick={() => {
                        try { if (navigator.vibrate) navigator.vibrate([200]); } catch(e){}
                        toggleBot(data.bot ? 'stop' : 'start');
                      }}
                      disabled={loading}
                      className={`p-3 rounded-full transition-all border ${data.bot ? 'bg-red-500/10 border-red-500/20 text-red-500 hover:bg-red-500/20' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/20'} disabled:opacity-50`}
                      title={data.bot ? 'Stop Bot' : 'Start Bot'}
                    >
                      <Power className="w-6 h-6" />
                    </button>
                  )}
                </div>
              </div>
            </div>
            
            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-purple-50 text-sm font-medium mb-1">Identity</p>
                <h3 className="text-2xl font-bold text-purple-50 truncate">{profileData.username || 'N/A'}</h3>
                <p className="text-purple-50 text-sm mt-1">{profileData.tag || 'Offline'}</p>
              </div>
            </div>

            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-purple-50 text-sm font-medium mb-1">Uptime Protection</p>
                <h3 className="text-2xl font-bold text-purple-50">Active</h3>
                <p className="text-purple-50 text-sm mt-1">/api/keepalive enabled</p>
              </div>
            </div>
          </div>

          <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl relative overflow-hidden group">
            <div 
              className={`absolute top-0 left-0 w-full h-32 md:h-40 pointer-events-none transition-all duration-700 ${!profileData.bannerUrl ? "skeleton-loader" : "bg-[#160a33]"}`}
              style={{
                backgroundImage: profileData.bannerUrl ? `url(${profileData.bannerUrl})` : 'linear-gradient(to bottom, rgba(32,14,74,0.4), transparent)',
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#121212]/80 to-[#121212]" />
            </div>
            
            <div className="relative p-6 md:p-10 flex flex-col md:flex-row items-center md:items-start gap-8 z-10">
              <div className="shrink-0 relative mt-4 md:mt-0">
                <div className="w-32 h-32 rounded-full border-4 border-[#121212] shadow-[0_0_40px_rgba(88,28,135,0.2)] bg-[#160a33] flex items-center justify-center overflow-hidden relative">
                  {profileData.avatarUrl ? (
                    <img 
                      src={profileData.avatarUrl} 
                      alt="Bot Avatar" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Bot className="w-12 h-12 text-purple-50" />
                  )}
                </div>
                <div className={`absolute bottom-2 right-2 w-5 h-5 rounded-full border-4 border-[#121212] ${data?.bot ? 'bg-purple-100 shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'bg-zinc-600'}`} />
              </div>
              
              <div className="flex-1 text-center md:text-left mt-0 md:mt-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#200e4a]/50 text-purple-50 border border-purple-800/50/50 text-xs font-medium mb-3 backdrop-blur-sm">
                  <Activity className="w-3.5 h-3.5 text-purple-50" /> KOP Official Bot
                </div>
                <h2 className="text-3xl font-bold text-purple-50 tracking-tight mb-2">
                  {profileData.username || 'Discord Bot Console'}
                </h2>
                <p className="text-purple-50 max-w-xl leading-relaxed mb-8 whitespace-pre-wrap">
                  {profileData.description}
                </p>
                
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                  {data?.bot ? (
                    <button 
                      onClick={() => { fetchGuilds(); setShowInviteModal(true); }}
                      className="inline-flex items-center gap-2 bg-[#200e4a] hover:bg-[#2b1366] text-purple-50 px-6 py-2.5 rounded-2xl font-medium transition-colors shadow-lg cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-purple-50" />
                      Add to Server
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 bg-[#160a33] text-purple-50 px-6 py-2.5 rounded-2xl font-medium cursor-not-allowed">
                      <Plus className="w-4 h-4 text-purple-50" />
                      Add to Server
                    </div>
                  )}
                  
                  {data && !data.hasToken && (
                    <div className="inline-flex items-center gap-2 bg-[#200e4a]/50 text-purple-50 border border-purple-800/50 px-6 py-2.5 rounded-2xl font-medium">
                      <KeyRound className="w-4 h-4 text-purple-50" />
                      Token Required
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-8">
            <h3 className="text-lg font-bold text-purple-50 mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-purple-50" /> Quick Shortcuts
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { id: 'general', title: 'General Settings', icon: Settings, desc: 'Manage identity and presence' },
                { id: 'monitor', title: 'System Monitor', icon: Activity, desc: 'View live memory and ping stats' },
                { id: 'actions', title: 'Bot Actions', icon: Terminal, desc: 'Trigger manual events & embeds' },
              ].map(shortcut => (
                <button
                  key={shortcut.id}
                  onClick={() => handleTabClick(shortcut.id)}
                  className="bg-[#0e071f] hover:bg-[#1a1a1a] border border-purple-900/30 hover:border-purple-800/50 rounded-3xl p-5 text-left transition-all group flex flex-col gap-3 cursor-pointer"
                >
                  <div className="w-10 h-10 bg-[#160a33] border border-purple-900/40 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:bg-[#200e4a] transition-all shadow-lg">
                    <shortcut.icon className="w-5 h-5 text-purple-50" />
                  </div>
                  <div>
                    <h4 className="text-purple-50 font-bold tracking-wide">{shortcut.title}</h4>
                    <p className="text-purple-300/70 text-sm mt-1 leading-relaxed">{shortcut.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'general') {
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-purple-50 mb-2">General Settings</h2>
            <p className="text-purple-300/70 text-sm md:text-base">Manage your bot's core identity and presence.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div 
              onClick={() => openModal('avatar')}
              className="bg-[#0e071f] border border-purple-900/30 hover:border-purple-800/50 rounded-3xl p-6 flex flex-col items-center justify-center gap-4 cursor-pointer group transition-all text-center"
            >
              <div className="relative inline-block">
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 border-purple-900/40 overflow-hidden bg-[#160a33] shrink-0 shadow-xl flex items-center justify-center">
                  {editForm.avatarUrl ? (
                    <img src={editForm.avatarUrl} className="w-full h-full object-cover" />
                  ) : (
                    <Bot className="w-12 h-12 text-purple-50" />
                  )}
                </div>
                <div className="absolute top-0 right-0 w-8 h-8 md:w-10 md:h-10 bg-zinc-700 group-hover:bg-zinc-600 border-2 border-[#121212] rounded-full flex items-center justify-center shadow-lg transition-colors">
                  <Camera className="w-4 h-4 md:w-5 md:h-5 text-purple-50" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-bold text-purple-50 mb-1">Bot Avatar</h3>
                <p className="text-purple-300/70 text-sm">Click to update profile picture</p>
              </div>
            </div>

            <div 
              onClick={() => openModal('banner')}
              className="bg-[#0e071f] border border-purple-900/30 hover:border-purple-800/50 rounded-3xl p-6 flex flex-col items-center justify-center gap-4 cursor-pointer group transition-all text-center"
            >
              <div className="relative inline-block w-full max-w-[200px] md:max-w-[240px]">
                <div className="w-full h-24 md:h-32 rounded-2xl border-4 border-purple-900/40 overflow-hidden bg-[#160a33] shrink-0 shadow-xl flex items-center justify-center">
                  {editForm.bannerUrl ? (
                    <img src={editForm.bannerUrl} className="w-full h-full object-cover" />
                  ) : (
                     <ImageIcon className="w-10 h-10 text-purple-50" />
                  )}
                </div>
                <div className="absolute -top-3 -right-3 w-8 h-8 md:w-10 md:h-10 bg-zinc-700 group-hover:bg-zinc-600 border-2 border-[#121212] rounded-full flex items-center justify-center shadow-lg transition-colors z-10">
                  <Camera className="w-4 h-4 md:w-5 md:h-5 text-purple-50" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-bold text-purple-50 mb-1">Bot Banner</h3>
                <p className="text-purple-300/70 text-sm">Click to update background</p>
              </div>
            </div>
          </div>

          <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-purple-50 border-b border-purple-900/30 pb-4 mb-6">Profile Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-purple-50">Bot Name</label>
                <input 
                  type="text" 
                  value={editForm.username}
                  onChange={(e) => setEditForm({...editForm, username: e.target.value})}
                  className="w-full bg-[#070312] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:outline-none focus:border-zinc-500 transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-purple-50">Role</label>
                <input 
                  type="text" 
                  value={editForm.tag}
                  onChange={(e) => setEditForm({...editForm, tag: e.target.value})}
                  className="w-full bg-[#070312] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:outline-none focus:border-zinc-500 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-purple-50">Description / About</label>
              <textarea 
                value={editForm.description}
                onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                rows={4}
                className="w-full bg-[#070312] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:outline-none focus:border-zinc-500 transition-colors resize-none leading-relaxed"
              />
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'monitor') {
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
          <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-purple-50 mb-2">System Monitor</h2>
              <p className="text-purple-300/70 text-sm md:text-base">Live statistics and resource usage for your Discord bot.</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-[#160a33]/80 border border-purple-900/40 rounded-2xl">
              <div className="w-2 h-2 rounded-full bg-purple-100 animate-pulse" />
              <span className="text-sm font-medium text-purple-50">Live Sync Active</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                <Clock className="w-24 h-24 text-purple-50" />
              </div>
              <div className="relative z-10">
                <div className="w-10 h-10 bg-[#160a33] border border-purple-900/40 text-purple-50 rounded-2xl flex items-center justify-center mb-4">
                  <Clock className="w-5 h-5 text-purple-50" />
                </div>
                <p className="text-purple-50 text-sm font-medium mb-1">Process Uptime</p>
                <h3 className="text-2xl font-bold text-purple-50">
                  {monitorData ? `${Math.floor(monitorData.uptime / 3600)}h ${Math.floor((monitorData.uptime % 3600) / 60)}m` : '--h --m'}
                </h3>
              </div>
            </div>

            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                <Network className="w-24 h-24 text-purple-50" />
              </div>
              <div className="relative z-10">
                <div className="w-10 h-10 bg-[#160a33] border border-purple-900/40 text-purple-50 rounded-2xl flex items-center justify-center mb-4 shadow-[0_0_15px_rgba(255,255,255,0.15)]">
                  <Network className="w-5 h-5 text-purple-50" />
                </div>
                <p className="text-purple-50 text-sm font-medium mb-1">Gateway Ping</p>
                <h3 className="text-2xl font-bold text-purple-50">
                  {monitorData?.bot ? `${monitorData.bot.ping}ms` : '---'}
                </h3>
              </div>
            </div>

            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                <Server className="w-24 h-24 text-purple-50" />
              </div>
              <div className="relative z-10">
                <div className="w-10 h-10 bg-[#160a33] border border-purple-900/40 text-purple-50 rounded-2xl flex items-center justify-center mb-4">
                  <Server className="w-5 h-5 text-purple-50" />
                </div>
                <p className="text-purple-50 text-sm font-medium mb-1">Guild Count</p>
                <h3 className="text-2xl font-bold text-purple-50">
                  {monitorData?.bot ? monitorData.bot.guilds.toLocaleString() : '---'}
                </h3>
              </div>
            </div>

            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                <Database className="w-24 h-24 text-purple-50" />
              </div>
              <div className="relative z-10">
                <div className="w-10 h-10 bg-[#160a33] border border-purple-900/40 text-purple-50 rounded-2xl flex items-center justify-center mb-4">
                  <Database className="w-5 h-5 text-purple-50" />
                </div>
                <p className="text-purple-50 text-sm font-medium mb-1">Total Users</p>
                <h3 className="text-2xl font-bold text-purple-50">
                  {monitorData?.bot ? monitorData.bot.users.toLocaleString() : '---'}
                </h3>
              </div>
            </div>
          </div>

          <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-2xl bg-[#200e4a] text-purple-50 flex items-center justify-center">
                <Cpu className="w-5 h-5 text-purple-50" />
              </div>
              <h3 className="text-xl font-bold text-purple-50">Memory Usage (RSS)</h3>
            </div>
            
            <div className="relative h-4 bg-[#160a33] rounded-full overflow-hidden border border-purple-900/40 mb-6">
              <div 
                className="absolute top-0 left-0 h-full bg-purple-100 transition-all duration-1000 ease-out shadow-[0_0_20px_rgba(255,255,255,0.5)]"
                style={{ 
                  width: monitorData 
                    ? `${Math.min(100, (monitorData.memory.rss / (512 * 1024 * 1024)) * 100)}%` 
                    : '0%' 
                }}
              />
            </div>
            
            <div className="grid grid-cols-3 gap-4 text-center divide-x divide-zinc-800/50">
              <div>
                <p className="text-purple-50 text-xs font-medium uppercase tracking-wider mb-1">RSS Alloc</p>
                <p className="text-purple-50 font-bold text-lg md:text-xl">
                  {monitorData ? `${(monitorData.memory.rss / 1024 / 1024).toFixed(1)} MB` : '---'}
                </p>
              </div>
              <div>
                <p className="text-purple-50 text-xs font-medium uppercase tracking-wider mb-1">Heap Total</p>
                <p className="text-purple-50 font-bold text-lg md:text-xl">
                  {monitorData ? `${(monitorData.memory.heapTotal / 1024 / 1024).toFixed(1)} MB` : '---'}
                </p>
              </div>
              <div>
                <p className="text-purple-50 text-xs font-medium uppercase tracking-wider mb-1">Heap Used</p>
                <p className="text-purple-50 font-bold text-lg md:text-xl">
                  {monitorData ? `${(monitorData.memory.heapUsed / 1024 / 1024).toFixed(1)} MB` : '---'}
                </p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'actions') {
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-purple-50 mb-2">Bot Actions</h2>
            <p className="text-purple-300/70 text-sm md:text-base">Trigger manual events and embeds in your Discord server.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-[#200e4a] text-purple-50 rounded-2xl flex items-center justify-center group-hover:bg-[#2b1366] transition-colors">
                  <Shield className="w-6 h-6 text-purple-50" />
                </div>
                <button onClick={() => openModuleEdit('verification')} className="text-purple-300/70 hover:text-purple-50 transition-colors p-2 bg-[#160a33] rounded-xl border border-purple-900/40">
                  <Pen className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-purple-50 mb-2">Verification Setup</h3>
              <p className="text-purple-50 text-sm mb-6">
                Send the "{modulesConfig?.verification?.title || 'Are You a Human?'}" verification embed.
              </p>
              <button
                onClick={() => triggerApi('/api/send_verification', 'POST')}
                disabled={!data?.bot}
                className="w-full py-3 md:py-2.5 bg-[#200e4a] hover:bg-[#2b1366] text-purple-50 font-bold rounded-2xl transition-colors disabled:opacity-50"
              >
                Trigger Verification
              </button>
            </div>
            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-[#200e4a] text-purple-50 rounded-2xl flex items-center justify-center group-hover:bg-[#2b1366] transition-colors">
                  <MessageSquare className="w-6 h-6 text-purple-50" />
                </div>
                <button onClick={() => openModuleEdit('help')} className="text-purple-300/70 hover:text-purple-50 transition-colors p-2 bg-[#160a33] rounded-xl border border-purple-900/40">
                  <Pen className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-purple-50 mb-2">Help System</h3>
              <p className="text-purple-50 text-sm mb-6">
                Send the Help/Ticket creation embed.
              </p>
              <button
                onClick={() => triggerApi('/api/trigger-help', 'GET')}
                disabled={!data?.bot}
                className="w-full py-3 md:py-2.5 bg-[#200e4a] hover:bg-[#2b1366] text-purple-50 font-bold rounded-2xl transition-colors disabled:opacity-50"
              >
                Trigger Help Menu
              </button>
            </div>
            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-[#200e4a] text-purple-50 rounded-2xl flex items-center justify-center group-hover:bg-[#2b1366] transition-colors">
                  <Briefcase className="w-6 h-6 text-purple-50" />
                </div>
                <button onClick={() => openModuleEdit('production')} className="text-purple-300/70 hover:text-purple-50 transition-colors p-2 bg-[#160a33] rounded-xl border border-purple-900/40">
                  <Pen className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-purple-50 mb-2">Production Team</h3>
              <p className="text-purple-50 text-sm mb-6">
                Send the Production Team recruitment embed.
              </p>
              <button
                onClick={() => triggerApi('/api/trigger-production', 'GET')}
                disabled={!data?.bot}
                className="w-full py-3 md:py-2.5 bg-[#200e4a] hover:bg-[#2b1366] text-purple-50 font-bold rounded-2xl transition-colors disabled:opacity-50"
              >
                Trigger Recruitment
              </button>
            </div>
            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-[#200e4a] text-purple-50 rounded-2xl flex items-center justify-center group-hover:bg-[#2b1366] transition-colors">
                  <span className="text-xl">👋</span>
                </div>
                <button onClick={() => openModuleEdit('welcome')} className="text-purple-300/70 hover:text-purple-50 transition-colors p-2 bg-[#160a33] rounded-xl border border-purple-900/40">
                  <Pen className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-purple-50 mb-2">Welcome Module</h3>
              <p className="text-purple-50 text-sm mb-6">
                Send the "{modulesConfig?.welcome?.title || 'Welcome Message'}" embed.
              </p>
              <button
                onClick={() => triggerApi('/api/trigger-welcome', 'GET')}
                disabled={!data?.bot}
                className="w-full py-3 md:py-2.5 bg-[#200e4a] hover:bg-[#2b1366] text-purple-50 font-bold rounded-2xl transition-colors disabled:opacity-50"
              >
                Test Welcome Embed
              </button>
            </div>
            <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-[#200e4a] text-purple-50 rounded-2xl flex items-center justify-center group-hover:bg-[#2b1366] transition-colors">
                  <AlertCircle className="w-6 h-6 text-purple-50" />
                </div>
                <button onClick={() => openModuleEdit('honeypot')} className="text-purple-300/70 hover:text-purple-50 transition-colors p-2 bg-[#160a33] rounded-xl border border-purple-900/40">
                  <Pen className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-purple-50 mb-2">Honeypot Logs</h3>
              <p className="text-purple-50 text-sm mb-6">
                Edit the Honeypot trigger alert format.
              </p>
              <button
                disabled={true}
                className="w-full py-3 md:py-2.5 bg-[#160a33] text-purple-400/50 font-bold rounded-2xl border border-purple-900/40 cursor-not-allowed"
              >
                Auto-Triggered on Ban
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (activeTab === 'setup') {
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-purple-50 mb-2">System Configuration</h2>
            <p className="text-purple-300/70 text-sm md:text-base">Important instructions for maintaining your Discord bot.</p>
          </div>

          {data && !data.bot && (
            <div className="bg-[#0e071f] border border-purple-900/40 rounded-3xl p-6 md:p-8 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-purple-100" />
              <h3 className="text-xl font-bold text-purple-50 mb-4 flex items-center gap-2">
                <AlertCircle className="w-6 h-6 text-purple-50" />
                Action Required: Missing Intents or Token
              </h3>
              <div className="text-purple-50 space-y-4">
                <p className="text-sm md:text-base">Your bot is currently offline. You <strong>must</strong> enable Privileged Intents on the Discord Developer Portal:</p>
                <ol className="list-decimal list-inside space-y-3 ml-2 md:ml-4 text-purple-50 bg-[#160a33]/50 p-4 md:p-6 rounded-2xl border border-purple-900/30 text-sm md:text-base">
                  <li>Go to the <a href="https://discord.com/developers/applications" target="_blank" rel="noreferrer" className="text-purple-50 hover:underline font-bold">Discord Developer Portal</a>.</li>
                  <li>Select your application and go to the <strong>Bot</strong> tab.</li>
                  <li>Scroll down to <strong>Privileged Gateway Intents</strong>.</li>
                  <li>Enable <strong>SERVER MEMBERS INTENT</strong>, <strong>PRESENCE INTENT</strong>, and <strong>MESSAGE CONTENT INTENT</strong>.</li>
                  <li>Ensure your bot token is pasted securely in the secrets panel.</li>
                </ol>
              </div>
            </div>
          )}

          <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-[#200e4a] flex items-center justify-center">
                <Zap className="w-5 h-5 text-purple-50" />
              </div>
              <h3 className="text-xl font-bold text-purple-50">24/7 Hosting Active</h3>
            </div>
            
            <div className="space-y-4 text-purple-50">
              <p className="text-sm md:text-base">
                You have successfully set up cron-job.org. Your app will stay online continuously.
              </p>
              
              <div className="bg-[#160a33]/50 rounded-2xl p-4 border border-purple-900/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="w-full md:w-auto overflow-hidden">
                  <p className="text-xs font-bold text-purple-50 uppercase tracking-wider mb-1">Monitored URL</p>
                  <code className="text-purple-50 text-xs md:text-sm truncate block w-full">
                    {data?.appUrl ? `${data.appUrl}/api/keepalive` : 'https://your-url.com/api/keepalive'}
                  </code>
                </div>
                <CheckCircle2 className="w-6 h-6 text-purple-50 shrink-0 hidden md:block" />
              </div>
              
              <p className="text-sm text-purple-300/70">
                As long as cron-job pings this URL every 5 minutes, Google Cloud Run will keep the instance running.
              </p>
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#030108] text-purple-50 font-sans flex flex-col md:flex-row selection:bg-purple-100 selection:text-purple-950">
      
      {/* Mobile Header */}
      <div className="md:hidden bg-[#070312] border-b border-purple-900/30 p-4 flex items-center justify-between sticky top-0 z-[50]">
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
            {profileData.avatarUrl ? (
              <img src={profileData.avatarUrl} className="w-full h-full object-cover" alt="Logo" />
            ) : (
              <div className="w-full h-full skeleton-loader" />
            )}
          </div>
          <span className="font-bold text-purple-50 tracking-wide text-lg">KOP Console</span>
        </div>
        <button 
          onClick={() => setMobileMenuOpen(true)} 
          className="p-2 text-purple-50 bg-[#160a33]/80 hover:bg-[#200e4a] rounded-xl border border-purple-800/50 cursor-pointer relative z-10 transition-colors"
        >
          <Menu className="w-6 h-6 text-purple-50" />
        </button>
      </div>

      {/* Sidebar Navigation */}
      <div className={`
        fixed md:static inset-y-0 left-0 z-[60] w-64 bg-[#070312] border-r border-purple-900/30 transform transition-transform duration-300 ease-in-out flex flex-col shadow-[0_0_40px_rgba(88,28,135,0.2)] md:shadow-none
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-6 flex items-center justify-between border-b border-purple-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-2xl flex items-center justify-center shadow-[0_0_25px_rgba(168,85,247,0.15)] overflow-hidden shrink-0">
              {profileData.avatarUrl ? (
                <img src={profileData.avatarUrl} className="w-full h-full object-cover" alt="Logo" />
              ) : (
                <div className="w-full h-full skeleton-loader" />
              )}
            </div>
            <div>
              <h1 className="font-bold text-purple-50 tracking-wide text-lg leading-tight">KOP Bot</h1>
              <p className="text-xs text-purple-50 font-medium opacity-70">Control Center</p>
            </div>
          </div>
          <button 
            onClick={() => setMobileMenuOpen(false)} 
            className="md:hidden p-2 text-purple-50 bg-[#160a33] hover:bg-[#200e4a] rounded-2xl border border-purple-800/50 cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5 text-purple-50" />
          </button>
        </div>
        
        <div className="flex-1 py-6 px-4 space-y-2 overflow-y-auto">
          <p className="px-4 text-xs font-bold text-purple-50 uppercase tracking-wider mb-4 opacity-70">Menu</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`
                  w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold transition-all duration-200 cursor-pointer text-sm md:text-base
                  ${isActive 
                    ? 'bg-purple-100 text-purple-950 shadow-[0_4px_20px_rgba(255,255,255,0.15)]' 
                    : 'text-purple-50 hover:bg-[#0e071f]'}
                `}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-purple-950' : 'text-purple-50'} ${isActive ? 'opacity-100' : 'opacity-70'}`} />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-purple-900/30">
          <div className="bg-[#0e071f] rounded-2xl p-4 border border-purple-900/30 flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full shrink-0 ${data?.bot ? 'bg-purple-100 animate-pulse' : 'bg-purple-100 opacity-50'}`} />
            <span className="text-sm font-bold text-purple-50">System {data?.bot ? 'Online' : 'Offline'}</span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto bg-[#030108] relative">
        <div className="hidden md:flex h-20 items-center justify-end px-10 border-b border-purple-900/30 bg-[#030108]/80 backdrop-blur-md sticky top-0 z-[30]">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => { fetchGuilds(); setShowInviteModal(true); }}
              className="flex items-center gap-2 px-4 py-2 bg-fuchsia-500/10 hover:bg-gradient-to-r from-purple-600 to-fuchsia-600/20 text-fuchsia-400 border border-fuchsia-500/20 rounded-2xl transition-all font-medium"
            >
              <Plus className="w-4 h-4" />
              <span>Invite Bot</span>
            </button>
            <a href="https://discord.com" target="_blank" rel="noreferrer" className="text-sm font-bold text-purple-50 hover:opacity-80 transition-opacity flex items-center gap-2">
              Open Discord <ExternalLink className="w-4 h-4 text-purple-50" />
            </a>
            <div className="w-px h-6 bg-[#200e4a]" />
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-bold text-purple-50 leading-tight">{profileData.username || 'Guest'}</p>
                <p className="text-xs text-purple-50 opacity-70 font-medium">Administrator</p>
              </div>
              <div className="w-10 h-10 rounded-full border border-purple-800/50 bg-[#200e4a] overflow-hidden flex items-center justify-center shrink-0">
                {profileData.avatarUrl ? (
                  <img src={profileData.avatarUrl} className="w-full h-full object-cover" alt="Avatar" />
                ) : (
                  <div className="w-full h-full skeleton-loader" />
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 md:p-10 max-w-7xl mx-auto">
          {renderContent()}
        </div>
      </div>

      {/* Fixed Bottom Save Drawer */}
      <div className={`fixed bottom-0 left-0 md:pl-64 right-0 z-[60] transform transition-transform duration-500 ease-in-out ${hasUnsavedChanges && !activeModal ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="bg-[#070312]/95 backdrop-blur-xl border-t border-purple-900/40 p-4 md:p-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-[0_-10px_40px_rgba(15,7,36,0.8)]">
          <div className="flex items-center gap-3 w-full md:w-auto justify-center md:justify-start">
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
              <Save className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="text-center md:text-left">
              <p className="text-purple-50 font-bold text-sm md:text-base">Unsaved Changes</p>
              <p className="text-purple-300/70 text-xs md:text-sm">Please save your profile updates.</p>
            </div>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <button onClick={() => setEditForm(profileData)} className="flex-1 md:flex-none px-6 py-2.5 text-purple-50 bg-[#200e4a] hover:bg-[#2b1366] rounded-2xl font-bold transition-colors text-sm">
              Reset
            </button>
            <button onClick={saveChanges} disabled={isSaving} className="flex-1 md:flex-none bg-purple-100 hover:bg-purple-50 text-purple-950 px-8 py-2.5 rounded-2xl font-bold transition-all shadow-[0_0_30px_rgba(168,85,247,0.2)] disabled:opacity-50 flex items-center justify-center gap-2 text-sm">
              {isSaving ? <Activity className="w-4 h-4 text-purple-950 animate-spin" /> : <Save className="w-4 h-4 text-purple-950" />} 
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>

      {/* Unsaved Changes Navigation Modal */}
      {showUnsavedDialog && (
        <div className="fixed inset-0 bg-[#030108]/90 backdrop-blur-sm z-[80] flex items-center justify-center p-4">
          <div className="bg-[#160a33] border border-purple-900/40 rounded-3xl p-6 md:p-8 max-w-sm w-full animate-in zoom-in-95 duration-200 shadow-[0_0_40px_rgba(88,28,135,0.2)]">
            <div className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center mb-4 border border-red-500/20">
               <AlertTriangle className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-purple-50 mb-2">Discard changes?</h3>
            <p className="text-purple-300/70 mb-8 text-sm md:text-base leading-relaxed">You have unsaved changes. Are you sure you want to discard them and leave this page?</p>
            <div className="flex gap-3 justify-end w-full">
              <button onClick={() => setShowUnsavedDialog(false)} className="flex-1 px-4 py-2.5 text-purple-50 bg-[#200e4a] hover:bg-[#2b1366] rounded-2xl font-bold transition-colors text-sm md:text-base">
                Cancel
              </button>
              <button 
                onClick={() => {
                  setEditForm(profileData);
                  setShowUnsavedDialog(false);
                  if (pendingTab) {
                    setActiveTab(pendingTab);
                    setPendingTab(null);
                    setMobileMenuOpen(false);
                  }
                }} 
                className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-purple-50 font-bold rounded-2xl transition-colors text-sm md:text-base"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Edit Modal (Avatar/Banner) */}
      <div className={`fixed inset-0 z-[70] flex items-end justify-center pointer-events-none ${activeModal ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500`}>
        <div className={`absolute inset-0 bg-[#030108]/90 backdrop-blur-sm transition-opacity duration-500 ${activeModal ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} onClick={() => setActiveModal(null)} />
        
        <div className={`w-full max-w-4xl bg-[#070312] border border-purple-900/40 rounded-t-3xl shadow-[0_0_40px_rgba(88,28,135,0.2)] transform transition-transform duration-500 flex flex-col h-[85vh] md:h-[75vh] ${activeModal ? 'translate-y-0 pointer-events-auto' : 'translate-y-full pointer-events-none'}`}>
          <div className="flex items-center justify-between p-6 border-b border-purple-900/30 shrink-0">
            <h2 className="text-xl md:text-2xl font-bold text-purple-50 flex items-center gap-2">
              {activeModal === 'avatar' ? <Bot className="w-6 h-6 text-purple-50" /> : <ImageIcon className="w-6 h-6 text-purple-50" />}
              {activeModal === 'avatar' ? 'Edit Bot Avatar' : 'Edit Bot Banner'}
            </h2>
            <button onClick={() => setActiveModal(null)} className="p-2 text-purple-50 bg-[#160a33] rounded-full border border-purple-900/40 cursor-pointer hover:bg-[#200e4a] transition-colors">
              <X className="w-5 h-5 text-purple-50" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 md:space-y-8">
             <div className="flex items-start md:items-center gap-3 bg-[#160a33] border border-purple-900/40 p-4 rounded-2xl">
               <Info className="w-5 h-5 text-purple-50 shrink-0 mt-0.5 md:mt-0" />
               <p className="text-purple-50 text-sm font-medium leading-relaxed">
                 {activeModal === 'avatar' 
                   ? 'Recommended: 512x512 pixels or higher. Aspect ratio 1:1.' 
                   : 'Recommended: 600x240 pixels. Aspect ratio 5:2.'}
               </p>
             </div>

             <div className="flex flex-col sm:flex-row gap-3">
                <input 
                  type="text" 
                  placeholder="Paste Image URL..." 
                  value={tempMediaUrl}
                  onChange={(e) => setTempMediaUrl(e.target.value)}
                  className="flex-1 bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3.5 text-purple-50 focus:outline-none focus:border-zinc-500 text-sm md:text-base"
                />
                <label className="cursor-pointer bg-[#200e4a] hover:bg-[#2b1366] text-purple-50 px-6 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg transition-colors border border-purple-800/50 shrink-0 text-sm md:text-base">
                  <Upload className="w-4 h-4 text-purple-50" /> Upload File
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => setTempMediaUrl(reader.result as string);
                      reader.readAsDataURL(file);
                    }
                  }} />
                </label>
             </div>

             <div className="bg-[#0e071f] border border-purple-900/30 rounded-3xl p-4 md:p-8 flex flex-col items-center justify-center relative min-h-[250px] md:min-h-[300px]">
                <span className="absolute top-4 left-4 md:left-6 text-[10px] md:text-xs font-bold text-purple-50 uppercase tracking-wider">Live Preview</span>
                {activeModal === 'avatar' ? (
                   <div className="w-32 h-32 md:w-48 md:h-48 mt-4 rounded-full border-4 border-purple-900/40 overflow-hidden bg-[#160a33] flex items-center justify-center shadow-[0_0_40px_rgba(88,28,135,0.2)] shrink-0">
                      {tempMediaUrl ? <img src={tempMediaUrl} className="w-full h-full object-cover" /> : <Bot className="w-12 h-12 md:w-16 md:h-16 text-purple-50" />}
                   </div>
                ) : (
                   <div className="w-full max-w-sm md:max-w-lg mt-4 h-32 md:h-48 rounded-2xl border-4 border-purple-900/40 overflow-hidden bg-[#160a33] flex items-center justify-center shadow-[0_0_40px_rgba(88,28,135,0.2)] shrink-0">
                      {tempMediaUrl ? <img src={tempMediaUrl} className="w-full h-full object-cover" /> : <ImageIcon className="w-12 h-12 md:w-16 md:h-16 text-purple-50" />}
                   </div>
                )}
             </div>
          </div>

          <div className="p-4 md:p-5 border-t border-purple-900/30 shrink-0 bg-[#070312] rounded-b-3xl flex justify-end gap-3 z-10">
            <button onClick={() => setActiveModal(null)} className="px-5 md:px-6 py-2.5 rounded-2xl text-purple-50 bg-[#160a33] hover:bg-[#200e4a] font-bold transition-colors text-sm md:text-base border border-purple-900/40">
              Cancel
            </button>
            <button onClick={confirmModal} className="px-6 md:px-8 py-2.5 bg-purple-100 hover:bg-purple-50 text-purple-950 rounded-2xl font-bold transition-all flex items-center gap-2 shadow-[0_0_25px_rgba(168,85,247,0.15)] text-sm md:text-base">
              <CheckCircle2 className="w-5 h-5 text-purple-950" /> Done
            </button>
          </div>
        </div>
      </div>

      {/* Module Edit Modal */}
      <div className={`fixed inset-0 z-[75] flex items-end justify-center pointer-events-none ${activeModuleEdit ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500`}>
        <div className={`absolute inset-0 bg-[#030108]/90 backdrop-blur-sm transition-opacity duration-500 ${activeModuleEdit ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} onClick={() => setActiveModuleEdit(null)} />
        
        <div className={`w-full max-w-2xl bg-[#070312] border border-purple-900/40 rounded-t-3xl shadow-[0_0_40px_rgba(88,28,135,0.2)] transform transition-transform duration-500 flex flex-col h-[85vh] md:h-[75vh] ${activeModuleEdit ? 'translate-y-0 pointer-events-auto' : 'translate-y-full pointer-events-none'}`}>
          <div className="flex items-center justify-between p-6 border-b border-purple-900/30 shrink-0">
            <h2 className="text-xl md:text-2xl font-bold text-purple-50 flex items-center gap-2">
              <Pen className="w-6 h-6 text-purple-50" />
              Edit Module Configuration
            </h2>
            <button onClick={() => setActiveModuleEdit(null)} className="p-2 text-purple-50 bg-[#160a33] rounded-full border border-purple-900/40 cursor-pointer hover:bg-[#200e4a] transition-colors">
              <X className="w-5 h-5 text-purple-50" />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
             {editModuleForm && (
               <>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-purple-50">Target Channel ID</label>
                   <input type="text" value={editModuleForm.channelId || ''} onChange={e => setEditModuleForm({...editModuleForm, channelId: e.target.value})} className="w-full bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:border-zinc-500 focus:outline-none transition-colors" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-purple-50">Embed Title / Main Text</label>
                   <input type="text" value={editModuleForm.title || ''} onChange={e => setEditModuleForm({...editModuleForm, title: e.target.value})} className="w-full bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:border-zinc-500 focus:outline-none transition-colors" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-purple-50">Embed Description</label>
                   <textarea rows={4} value={editModuleForm.description || ''} onChange={e => setEditModuleForm({...editModuleForm, description: e.target.value})} className="w-full bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:border-zinc-500 focus:outline-none transition-colors resize-none" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-purple-50">Embed Color (Hex)</label>
                   <div className="flex items-center gap-3">
                     <input type="color" value={editModuleForm.color || '#000000'} onChange={e => setEditModuleForm({...editModuleForm, color: e.target.value})} className="w-12 h-12 rounded-2xl bg-transparent border-0 cursor-pointer p-0 color-swatch" />
                     <input type="text" value={editModuleForm.color || ''} onChange={e => setEditModuleForm({...editModuleForm, color: e.target.value})} className="flex-1 bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:border-zinc-500 focus:outline-none transition-colors" />
                   </div>
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-purple-50">Message Content (Outside Embed)</label>
                   <textarea rows={2} value={editModuleForm.content || ''} onChange={e => setEditModuleForm({...editModuleForm, content: e.target.value})} className="w-full bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:border-zinc-500 focus:outline-none transition-colors resize-none" placeholder="Optional text above the embed" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-purple-50">Embed Image URL</label>
                   <input type="text" value={editModuleForm.imageUrl || ''} onChange={e => setEditModuleForm({...editModuleForm, imageUrl: e.target.value})} className="w-full bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:border-zinc-500 focus:outline-none transition-colors" placeholder="e.g., https://example.com/image.png (or 'banner' for bot banner)" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-purple-50">Embed Thumbnail URL</label>
                   <input type="text" value={editModuleForm.thumbnailUrl || ''} onChange={e => setEditModuleForm({...editModuleForm, thumbnailUrl: e.target.value})} className="w-full bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:border-zinc-500 focus:outline-none transition-colors" placeholder="e.g., https://example.com/thumb.png" />
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <div className="space-y-2">
                     <label className="text-sm font-medium text-purple-50">Footer Text</label>
                     <input type="text" value={editModuleForm.footerText || ''} onChange={e => setEditModuleForm({...editModuleForm, footerText: e.target.value})} className="w-full bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:border-zinc-500 focus:outline-none transition-colors" />
                   </div>
                   <div className="space-y-2">
                     <label className="text-sm font-medium text-purple-50">Footer Icon URL</label>
                     <input type="text" value={editModuleForm.footerIcon || ''} onChange={e => setEditModuleForm({...editModuleForm, footerIcon: e.target.value})} className="w-full bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:border-zinc-500 focus:outline-none transition-colors" />
                   </div>
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-purple-50">Button Label</label>
                   <input type="text" value={editModuleForm.buttonLabel || ''} onChange={e => setEditModuleForm({...editModuleForm, buttonLabel: e.target.value})} className="w-full bg-[#0e071f] border border-purple-900/40 rounded-2xl px-4 py-3 text-purple-50 focus:border-zinc-500 focus:outline-none transition-colors" />
                 </div>
               </>
             )}
          </div>
          
          <div className="p-6 border-t border-purple-900/30 flex gap-3 bg-[#070312] shrink-0">
            <button onClick={() => setActiveModuleEdit(null)} className="flex-1 px-4 py-3 text-purple-50 bg-[#200e4a] hover:bg-[#2b1366] rounded-2xl font-bold transition-colors">
              Cancel
            </button>
            <button onClick={saveModuleChanges} disabled={isSavingModule} className="flex-1 px-4 py-3 text-purple-950 bg-purple-100 hover:bg-purple-50 rounded-2xl font-bold transition-colors flex items-center justify-center gap-2">
              {isSavingModule ? <Activity className="w-5 h-5 text-purple-950 animate-spin" /> : <Save className="w-5 h-5 text-purple-950" />} 
              {isSavingModule ? 'Saving...' : 'Save Config'}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-[#030108]/90 backdrop-blur-sm z-[55] md:hidden cursor-pointer"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

                              {/* Invite Bot Modal */}
      <div className={`fixed inset-0 z-[100] flex items-center justify-center pointer-events-none ${showInviteModal ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500 p-4`}>
        <div className={`absolute inset-0 bg-[#030108]/90 backdrop-blur-sm transition-opacity duration-500 ${showInviteModal ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} onClick={() => setShowInviteModal(false)} />
        
        <div className={`relative w-full max-w-md bg-[#0e071f] border border-purple-900/40 rounded-3xl shadow-[0_0_40px_rgba(88,28,135,0.2)] transform transition-transform duration-500 flex flex-col max-h-[90vh] ${showInviteModal ? 'scale-100 pointer-events-auto' : 'scale-95 pointer-events-none'}`}>
          <div className="flex items-center justify-between p-5 border-b border-purple-900/30 shrink-0">
            <h2 className="text-xl font-bold text-purple-50 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-fuchsia-400" />
              Invite Bot
            </h2>
            <button onClick={() => setShowInviteModal(false)} className="p-2 text-purple-50 bg-[#160a33] rounded-xl border border-purple-900/40 cursor-pointer hover:bg-[#200e4a] transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-6">
            <div className="flex flex-col items-center justify-center space-y-4">
               <div className="bg-purple-100 p-3 rounded-2xl border border-purple-900/40 shadow-md">
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent("https://discord.com/api/oauth2/authorize?client_id=" + (data?.bot?.id || "123456789") + "&permissions=8&scope=bot%20applications.commands")}`} alt="QR Code" className="w-32 h-32 object-contain" />
               </div>
               <p className="text-purple-300/70 text-xs uppercase tracking-wider font-bold">Scan to Invite</p>
            </div>

            <div className="space-y-2">
               <label className="text-xs font-bold text-purple-300/70 uppercase tracking-wider">Invite Link</label>
               <div className="flex gap-2">
                 <input type="text" readOnly value={`https://discord.com/api/oauth2/authorize?client_id=${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands`} className="flex-1 bg-[#070312] border border-purple-900/40 rounded-xl px-3 py-2 text-purple-50 focus:outline-none text-sm" />
                 <button onClick={() => {
                     navigator.clipboard.writeText(`https://discord.com/api/oauth2/authorize?client_id=${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands`);
                     alert("Copied!");
                   }} className="bg-[#200e4a] hover:bg-[#2b1366] text-purple-50 p-2 rounded-xl transition-colors border border-purple-800/50">
                   <Copy className="w-4 h-4" />
                 </button>
               </div>
               <button onClick={() => window.open(`https://discord.com/api/oauth2/authorize?client_id=${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands`, "_blank")} className="w-full mt-3 py-2.5 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-purple-50 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 text-sm">
                 <LogIn className="w-4 h-4" /> Invite Manually
               </button>
            </div>

            <div className="space-y-3 pt-4 border-t border-purple-900/30">
               <h3 className="text-xs font-bold text-purple-300/70 flex items-center gap-2 uppercase tracking-wider">
                  <Server className="w-3 h-3" /> Active Servers ({guilds.length})
               </h3>
               <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                 {guilds.map(g => (
                   <div key={g.id} className="flex items-center justify-between bg-[#070312] border border-purple-900/40 p-2.5 rounded-xl">
                      <div className="flex items-center gap-3 truncate">
                        {g.icon ? (
                           <img src={g.icon} className="w-8 h-8 rounded-md" />
                        ) : (
                           <div className="w-8 h-8 rounded-md bg-[#200e4a] flex items-center justify-center text-xs font-bold text-purple-50">{g.name.charAt(0)}</div>
                        )}
                        <span className="text-purple-50 text-sm font-medium truncate">{g.name}</span>
                      </div>
                      <button onClick={async () => {
                         if(confirm("Kick bot from " + g.name + "?")) {
                           await fetch(`/api/guilds/${g.id}/leave`, { method: "POST" });
                           fetchGuilds();
                         }
                      }} className="text-red-400 hover:bg-red-950 p-2 rounded-md transition-colors">
                        <LogOut className="w-4 h-4" />
                      </button>
                   </div>
                 ))}
                 {guilds.length === 0 && <p className="text-purple-400/50 text-xs text-center py-4">Not in any servers</p>}
               </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
