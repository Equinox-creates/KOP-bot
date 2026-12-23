const fs = require('fs');
const content = `import { useEffect, useState } from 'react';
import { Bot, KeyRound, ExternalLink, Activity, Plus, AlertCircle, LayoutDashboard, Terminal, Shield, Zap, Menu, X, CheckCircle2, MessageSquare, Briefcase, Camera, Image as ImageIcon, Upload, Info } from 'lucide-react';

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

export default function App() {
  const [data, setData] = useState<ServerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Profile Studio State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [profileData, setProfileData] = useState({
    username: '',
    tag: '',
    avatarUrl: '',
    bannerUrl: '',
    description: 'Welcome to the control center. This dashboard provides a clean interface to manage your bot\\'s core functionalities.'
  });
  const [editForm, setEditForm] = useState(profileData);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/status');
        const json = await res.json();
        setData(json);
        
        setProfileData(prev => {
          if (!prev.username && json.bot) {
            return {
              ...prev,
              username: json.bot.username || 'Discord Bot Console',
              tag: json.bot.tag ? \`@\${json.bot.tag}\` : 'bot#0000',
              avatarUrl: json.bot.avatarUrl || ''
            };
          }
          return prev;
        });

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
    if (isEditorOpen) {
      setEditForm(profileData);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isEditorOpen, profileData]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'bannerUrl' | 'avatarUrl') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditForm(prev => ({ ...prev, [field]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const inviteUrl = data?.bot?.id 
    ? \`https://discord.com/api/oauth2/authorize?client_id=\${data.bot.id}&permissions=8&scope=bot\`
    : '#';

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
    { id: 'actions', label: 'Bot Actions', icon: Terminal },
    { id: 'setup', label: 'Configuration', icon: Shield },
  ];

  const renderContent = () => {
    if (activeTab === 'dashboard') {
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden group">
              {profileData.avatarUrl ? (
                <div 
                  className="absolute top-0 right-0 w-32 h-32 opacity-20 mix-blend-screen pointer-events-none transition-transform group-hover:scale-110 duration-500"
                  style={{ 
                    backgroundImage: \`url(\${profileData.avatarUrl})\`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    maskImage: 'radial-gradient(circle at top right, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 70%)',
                    WebkitMaskImage: 'radial-gradient(circle at top right, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 70%)'
                  }}
                />
              ) : (
                <div className="absolute top-0 right-0 p-4 opacity-10 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform">
                  <Bot className="w-24 h-24" />
                </div>
              )}
              <div className="relative z-10">
                <p className="text-zinc-500 text-sm font-medium mb-1">Bot Status</p>
                <div className="flex items-center gap-2">
                  <div className={\`w-2.5 h-2.5 rounded-full \${data?.bot ? 'bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]' : 'bg-zinc-600'}\`} />
                  <h3 className="text-2xl font-bold text-white">{data?.status || 'Loading...'}</h3>
                </div>
              </div>
            </div>
            
            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-zinc-500 text-sm font-medium mb-1">Identity</p>
                <h3 className="text-2xl font-bold text-white truncate">{profileData.username || 'N/A'}</h3>
                <p className="text-zinc-500 text-sm mt-1">{profileData.tag || 'Offline'}</p>
              </div>
            </div>

            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-zinc-500 text-sm font-medium mb-1">Uptime Protection</p>
                <h3 className="text-2xl font-bold text-white">Active</h3>
                <p className="text-zinc-500 text-sm mt-1">/api/keepalive enabled</p>
              </div>
            </div>
          </div>

          <div className="bg-[#121212] border border-zinc-800/50 rounded-3xl relative overflow-hidden group">
            
            <button 
              onClick={() => setIsEditorOpen(true)}
              className="absolute top-4 right-4 z-20 w-10 h-10 bg-black/50 hover:bg-black/80 backdrop-blur-md border border-white/10 rounded-full flex items-center justify-center text-white transition-all shadow-xl opacity-0 group-hover:opacity-100 scale-95 group-hover:scale-100"
            >
              <Camera className="w-4 h-4" />
            </button>

            <div 
              className="absolute top-0 left-0 w-full h-32 md:h-40 bg-zinc-900 pointer-events-none transition-all duration-700"
              style={{
                backgroundImage: profileData.bannerUrl ? \`url(\${profileData.bannerUrl})\` : 'linear-gradient(to bottom, rgba(39,39,42,0.2), transparent)',
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#121212]/80 to-[#121212]" />
            </div>
            
            <div className="relative p-6 md:p-10 flex flex-col md:flex-row items-center md:items-start gap-8 z-10">
              <div className="shrink-0 relative group/avatar cursor-pointer mt-4 md:mt-0" onClick={() => setIsEditorOpen(true)}>
                <div className="w-32 h-32 rounded-full border-4 border-[#121212] shadow-2xl bg-zinc-900 flex items-center justify-center overflow-hidden relative">
                  {profileData.avatarUrl ? (
                    <img 
                      src={profileData.avatarUrl} 
                      alt="Bot Avatar" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Bot className="w-12 h-12 text-zinc-600" />
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/avatar:opacity-100 flex items-center justify-center transition-opacity">
                    <Camera className="w-8 h-8 text-white" />
                  </div>
                </div>
                <div className={\`absolute bottom-2 right-2 w-5 h-5 rounded-full border-4 border-[#121212] \${data?.bot ? 'bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'bg-zinc-600'}\`} />
              </div>
              
              <div className="flex-1 text-center md:text-left mt-0 md:mt-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800/50 text-zinc-300 border border-zinc-700/50 text-xs font-medium mb-3 backdrop-blur-sm">
                  <Activity className="w-3.5 h-3.5" /> KOP Official Bot
                </div>
                <h2 className="text-3xl font-bold text-white tracking-tight mb-2">
                  {profileData.username || 'Discord Bot Console'}
                </h2>
                <p className="text-zinc-400 max-w-xl leading-relaxed mb-8 whitespace-pre-wrap">
                  {profileData.description}
                </p>
                
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                  {data?.bot ? (
                    <a 
                      href={inviteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-black px-6 py-2.5 rounded-xl font-medium transition-colors shadow-lg"
                    >
                      <Plus className="w-4 h-4" />
                      Add to Server
                    </a>
                  ) : (
                    <div className="inline-flex items-center gap-2 bg-zinc-800 text-zinc-500 px-6 py-2.5 rounded-xl font-medium cursor-not-allowed">
                      <Plus className="w-4 h-4" />
                      Add to Server
                    </div>
                  )}
                  
                  {data && !data.hasToken && (
                    <div className="inline-flex items-center gap-2 bg-zinc-800/50 text-white border border-zinc-700 px-6 py-2.5 rounded-xl font-medium">
                      <KeyRound className="w-4 h-4" />
                      Token Required
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'actions') {
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">Bot Actions</h2>
            <p className="text-zinc-400">Trigger manual events and embeds in your Discord server.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="w-12 h-12 bg-white/5 text-white rounded-xl flex items-center justify-center mb-4 group-hover:bg-white group-hover:text-black transition-colors">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Verification Setup</h3>
              <p className="text-zinc-400 text-sm mb-6">
                Send the "Are You a Human?" verification embed to the locked verification channel.
              </p>
              <button
                onClick={() => triggerApi('/api/send_verification', 'POST')}
                disabled={!data?.bot}
                className="w-full py-2.5 bg-white hover:bg-zinc-200 text-black font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Trigger Verification
              </button>
            </div>

            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="w-12 h-12 bg-white/5 text-white rounded-xl flex items-center justify-center mb-4 group-hover:bg-white group-hover:text-black transition-colors">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Help System</h3>
              <p className="text-zinc-400 text-sm mb-6">
                Send the Help/Ticket creation embed to the designated help channel.
              </p>
              <button
                onClick={() => triggerApi('/api/trigger-help', 'GET')}
                disabled={!data?.bot}
                className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Trigger Help Menu
              </button>
            </div>

            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="w-12 h-12 bg-white/5 text-white rounded-xl flex items-center justify-center mb-4 group-hover:bg-white group-hover:text-black transition-colors">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Production Team</h3>
              <p className="text-zinc-400 text-sm mb-6">
                Send the Production Team recruitment embed allowing users to request to join.
              </p>
              <button
                onClick={() => triggerApi('/api/trigger-production', 'GET')}
                disabled={!data?.bot}
                className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Trigger Recruitment
              </button>
            </div>
            
            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="w-12 h-12 bg-white/5 text-white rounded-xl flex items-center justify-center mb-4 group-hover:bg-white group-hover:text-black transition-colors">
                <Activity className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Ping Keepalive</h3>
              <p className="text-zinc-400 text-sm mb-6">
                Manually hit the keepalive endpoint to ensure the instance stays awake.
              </p>
              <button
                onClick={() => triggerApi('/api/keepalive', 'GET')}
                className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-medium rounded-xl transition-colors"
              >
                Ping Server
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'setup') {
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">System Configuration</h2>
            <p className="text-zinc-400">Important instructions for maintaining your Discord bot.</p>
          </div>

          {data && !data.bot && (
            <div className="bg-[#121212] border border-red-900/50 rounded-2xl p-8 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <AlertCircle className="w-6 h-6 text-red-400" />
                Action Required: Missing Intents or Token
              </h3>
              <div className="text-zinc-300 space-y-4">
                <p>Your bot is currently offline. You <strong>must</strong> enable Privileged Intents on the Discord Developer Portal:</p>
                <ol className="list-decimal list-inside space-y-2 ml-4 text-zinc-400 bg-zinc-900/50 p-6 rounded-xl border border-zinc-800/50">
                  <li>Go to the <a href="https://discord.com/developers/applications" target="_blank" rel="noreferrer" className="text-white hover:underline font-medium">Discord Developer Portal</a>.</li>
                  <li>Select your application and go to the <strong>Bot</strong> tab.</li>
                  <li>Scroll down to <strong>Privileged Gateway Intents</strong>.</li>
                  <li>Enable <strong>SERVER MEMBERS INTENT</strong>, <strong>PRESENCE INTENT</strong>, and <strong>MESSAGE CONTENT INTENT</strong>.</li>
                  <li>Ensure your bot token is pasted securely in the secrets panel.</li>
                </ol>
              </div>
            </div>
          )}

          <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-white text-black flex items-center justify-center">
                <Zap className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold text-white">24/7 Hosting Active</h3>
            </div>
            
            <div className="space-y-4 text-zinc-400">
              <p>
                You have successfully set up cron-job.org. Your app will stay online continuously.
              </p>
              
              <div className="bg-zinc-900/50 rounded-xl p-4 border border-zinc-800/50 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">Monitored URL</p>
                  <code className="text-white text-sm">
                    {data?.appUrl ? \`\${data.appUrl}/api/keepalive\` : 'https://your-url.com/api/keepalive'}
                  </code>
                </div>
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
              
              <p className="text-sm">
                As long as cron-job pings this URL every 5 minutes, Google Cloud Run will keep the instance running.
              </p>
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-300 font-sans flex flex-col md:flex-row selection:bg-white selection:text-black">
      
      {/* Mobile Header */}
      <div className="md:hidden bg-[#0a0a0a] border-b border-zinc-800/50 p-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-white text-black rounded-lg flex items-center justify-center">
            <Zap className="w-4 h-4" />
          </div>
          <span className="font-bold text-white tracking-wide">KOP Console</span>
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-zinc-400 hover:text-white">
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <div className={\`
        fixed md:static inset-y-0 left-0 z-40 w-64 bg-[#0a0a0a] border-r border-zinc-800/50 transform transition-transform duration-300 ease-in-out flex flex-col
        \${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      \`}>
        <div className="p-6 hidden md:flex items-center gap-3 border-b border-zinc-800/50">
          <div className="w-10 h-10 bg-white text-black rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.2)]">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-white tracking-wide text-lg leading-tight">KOP Bot</h1>
            <p className="text-xs text-zinc-500 font-medium">Control Center</p>
          </div>
        </div>
        
        <div className="flex-1 py-6 px-4 space-y-2 overflow-y-auto">
          <p className="px-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4">Menu</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={\`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200
                  \${isActive 
                    ? 'bg-white text-black shadow-[0_4px_20px_rgba(255,255,255,0.15)]' 
                    : 'text-zinc-400 hover:bg-[#121212] hover:text-white'}
                \`}
              >
                <Icon className={\`w-5 h-5 \${isActive ? 'opacity-100' : 'opacity-70'}\`} />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-zinc-800/50">
          <div className="bg-[#121212] rounded-xl p-4 border border-zinc-800/50 flex items-center gap-3">
            <div className={\`w-2 h-2 rounded-full \${data?.bot ? 'bg-white animate-pulse' : 'bg-red-500'}\`} />
            <span className="text-sm font-medium text-white">System {data?.bot ? 'Online' : 'Offline'}</span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto bg-[#050505] relative">
        <div className="hidden md:flex h-20 items-center justify-end px-10 border-b border-zinc-800/50 bg-[#050505]/80 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <a href="https://discord.com" target="_blank" rel="noreferrer" className="text-sm font-medium text-zinc-400 hover:text-white transition-colors flex items-center gap-2">
              Open Discord <ExternalLink className="w-4 h-4" />
            </a>
            <div className="w-px h-6 bg-zinc-800" />
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-bold text-white leading-tight">{profileData.username || 'Guest'}</p>
                <p className="text-xs text-zinc-500 font-medium">Administrator</p>
              </div>
              {profileData.avatarUrl ? (
                <img src={profileData.avatarUrl} className="w-10 h-10 rounded-full border border-zinc-700 object-cover" alt="Avatar" />
              ) : (
                <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center border border-zinc-700">
                  <Bot className="w-5 h-5 text-zinc-400" />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 md:p-10 max-w-7xl mx-auto">
          {renderContent()}
        </div>
      </div>

      {/* Profile Studio Editor Slide-up Modal */}
      <div className={\`fixed inset-0 z-50 flex items-end justify-center pointer-events-none \${isEditorOpen ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500\`}>
        
        {/* Backdrop overlay */}
        <div 
          className={\`absolute inset-0 bg-black/80 backdrop-blur-sm pointer-events-auto transition-opacity duration-500 \${isEditorOpen ? 'opacity-100' : 'opacity-0'}\`} 
          onClick={() => setIsEditorOpen(false)} 
        />
        
        {/* Editor Sheet */}
        <div className={\`w-full max-w-6xl bg-[#0a0a0a] border border-zinc-800 rounded-t-3xl shadow-2xl pointer-events-auto transform transition-transform duration-500 flex flex-col h-[90vh] md:h-[85vh] \${isEditorOpen ? 'translate-y-0' : 'translate-y-full'}\`}>
          
          <div className="flex items-center justify-between p-6 border-b border-zinc-800/50 shrink-0">
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Camera className="w-6 h-6" /> Profile Studio
              </h2>
              <p className="text-zinc-500 text-sm mt-1">Design and manage your bot's dashboard appearance.</p>
            </div>
            <button onClick={() => setIsEditorOpen(false)} className="p-2 text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 rounded-full transition-colors border border-zinc-800">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 md:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              
              {/* Form Settings */}
              <div className="space-y-8">
                
                {/* Banner Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-zinc-400" /> Banner Image
                    </h3>
                    <div className="text-xs text-zinc-400 flex items-center gap-1.5 bg-zinc-900/80 px-3 py-1.5 rounded-md border border-zinc-800">
                      <Info className="w-3.5 h-3.5 text-zinc-500" /> Recommended: 600x240 pixels
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input 
                      type="text" 
                      placeholder="Paste Image URL..." 
                      value={editForm.bannerUrl}
                      onChange={(e) => setEditForm({...editForm, bannerUrl: e.target.value})}
                      className="flex-1 bg-[#121212] border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-zinc-500 transition-colors"
                    />
                    <label className="cursor-pointer bg-white hover:bg-zinc-200 text-black px-5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                      <Upload className="w-4 h-4" /> Upload File
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'bannerUrl')} />
                    </label>
                  </div>
                </div>

                {/* Avatar Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Bot className="w-5 h-5 text-zinc-400" /> Avatar Image
                    </h3>
                    <div className="text-xs text-zinc-400 flex items-center gap-1.5 bg-zinc-900/80 px-3 py-1.5 rounded-md border border-zinc-800">
                      <Info className="w-3.5 h-3.5 text-zinc-500" /> Recommended: 512x512 pixels
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <input 
                      type="text" 
                      placeholder="Paste Avatar URL..." 
                      value={editForm.avatarUrl}
                      onChange={(e) => setEditForm({...editForm, avatarUrl: e.target.value})}
                      className="flex-1 bg-[#121212] border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-zinc-500 transition-colors"
                    />
                    <label className="cursor-pointer bg-white hover:bg-zinc-200 text-black px-5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                      <Upload className="w-4 h-4" /> Upload File
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'avatarUrl')} />
                    </label>
                  </div>
                </div>

                {/* Text Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-400">Bot Name</label>
                    <input 
                      type="text" 
                      value={editForm.username}
                      onChange={(e) => setEditForm({...editForm, username: e.target.value})}
                      className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-zinc-500 transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-400">Tag / Identifier</label>
                    <input 
                      type="text" 
                      value={editForm.tag}
                      onChange={(e) => setEditForm({...editForm, tag: e.target.value})}
                      className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-zinc-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Description / About</label>
                  <textarea 
                    value={editForm.description}
                    onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                    rows={4}
                    className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-zinc-500 transition-colors resize-none leading-relaxed"
                  />
                </div>

              </div>

              {/* Preview Container */}
              <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 md:p-8 flex flex-col items-center justify-center relative">
                <div className="absolute top-4 left-6 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Live Preview</span>
                </div>
                
                {/* Simulated Discord Profile Card */}
                <div className="w-full max-w-sm mt-8 bg-[#111214] rounded-2xl overflow-hidden shadow-[0_15px_40px_rgba(0,0,0,0.6)] border border-white/5 relative">
                  
                  {/* Banner */}
                  <div 
                    className="h-32 w-full relative bg-zinc-800"
                    style={{ 
                      backgroundImage: editForm.bannerUrl ? \`url(\${editForm.bannerUrl})\` : 'none',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center'
                    }}
                  />
                  
                  {/* Avatar Area */}
                  <div className="px-5 relative flex justify-between items-end h-12">
                    <div className="absolute -top-12 w-[92px] h-[92px] rounded-full border-[6px] border-[#111214] bg-zinc-900 overflow-hidden shadow-lg">
                      {editForm.avatarUrl ? (
                        <img src={editForm.avatarUrl} className="w-full h-full object-cover" alt="Preview Avatar" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-zinc-800">
                          <Bot className="w-10 h-10 text-zinc-600" />
                        </div>
                      )}
                    </div>
                    <div className="ml-auto bg-zinc-800/80 backdrop-blur-md p-1.5 rounded-lg border border-white/10 flex gap-1 shadow-sm">
                      <Zap className="w-4 h-4 text-emerald-400" />
                    </div>
                  </div>

                  {/* Profile Info */}
                  <div className="p-5 bg-[#111214]">
                    <div className="bg-[#2B2D31] rounded-[16px] p-4 border border-white/5">
                      <h3 className="text-white font-bold text-xl tracking-tight leading-tight">{editForm.username || 'Bot Name'}</h3>
                      <p className="text-zinc-300 text-sm mt-0.5">{editForm.tag || 'bot#0000'}</p>
                      
                      <div className="w-full h-px bg-white/5 my-4" />
                      
                      <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">About Me</p>
                      <p className="text-[13px] text-zinc-200 whitespace-pre-wrap leading-relaxed">
                        {editForm.description || 'No description provided.'}
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>

          <div className="p-5 border-t border-zinc-800/50 shrink-0 bg-[#0a0a0a] rounded-b-3xl flex justify-end gap-3 z-10">
            <button 
              onClick={() => setIsEditorOpen(false)}
              className="px-6 py-2.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 font-medium transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={() => {
                setProfileData(editForm);
                setIsEditorOpen(false);
              }}
              className="px-8 py-2.5 bg-white hover:bg-zinc-200 text-black rounded-xl font-bold transition-all shadow-[0_0_20px_rgba(255,255,255,0.15)] hover:shadow-[0_0_25px_rgba(255,255,255,0.25)] flex items-center gap-2"
            >
              <CheckCircle2 className="w-5 h-5" /> Done
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </div>
  );
}
`;
fs.writeFileSync('src/App.tsx', content);
console.log('App.tsx patched successfully');
