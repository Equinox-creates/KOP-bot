const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  "  const [activeModal, setActiveModal] = useState<'avatar' | 'banner' | null>(null);",
  "  const [activeModal, setActiveModal] = useState<'avatar' | 'banner' | null>(null);\n  const [modulesConfig, setModulesConfig] = useState<any>(null);\n  const [editModuleForm, setEditModuleForm] = useState<any>(null);\n  const [activeModuleEdit, setActiveModuleEdit] = useState<string | null>(null);\n  const [isSavingModule, setIsSavingModule] = useState(false);"
);

code = code.replace(
  "    const fetchProfile = async () => {\n      try {\n        const res = await fetch('/api/profile');\n        const json = await res.json();\n        if (json.success && json.data) {\n          const merged = {\n            username: json.data.username || '',\n            tag: json.data.tag || '',\n            avatarUrl: json.data.avatarUrl || '',\n            bannerUrl: json.data.bannerUrl || '',\n            description: json.data.description || defaultProfile.description\n          };\n          setProfileData(merged);\n          setEditForm(merged);\n        }\n      } catch (err) {\n        console.error(\"Failed to load profile\", err);\n      } finally {\n        setIsProfileLoaded(true);\n      }\n    };\n    fetchProfile();",
  `    const fetchInitData = async () => {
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
    fetchInitData();`
);

// We need a saveModule function
code = code.replace(
  "  const saveChanges = async () => {",
  `  const openModuleEdit = (modKey: string) => {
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

  const saveChanges = async () => {`
);

// We also need to add "Edit Config" buttons in the Bot Actions UI
// Let's replace the buttons in the Bot Actions section.

fs.writeFileSync('src/App.tsx', code);
