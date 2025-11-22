import React, { useRef, useState } from 'react';
import { X, LogOut, Mail, Calendar, User as UserIcon, Camera, Moon, Sun, Globe, Download, Upload, Trash2, Settings, AlertTriangle, Check } from 'lucide-react';
import { User, Theme, Language } from '../types';
import { format } from 'date-fns';

interface ProfileProps {
  user: User;
  theme: Theme;
  toggleTheme: () => void;
  lang: Language;
  setLang: (lang: Language) => void;
  onLogout: () => void;
  onClose: () => void;
  onUpdateUser: (user: User) => void;
  onExportData: () => void;
  onImportData: (file: File) => Promise<void>;
  onResetData: () => void;
}

const Profile: React.FC<ProfileProps> = ({ 
  user, 
  theme, 
  toggleTheme, 
  lang, 
  setLang, 
  onLogout, 
  onClose, 
  onUpdateUser,
  onExportData,
  onImportData,
  onResetData
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [showDangerZone, setShowDangerZone] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        // Limit file size to 2MB
        if (file.size > 2 * 1024 * 1024) {
            alert("File size too large. Please upload an image smaller than 2MB.");
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            const base64String = reader.result as string;
            onUpdateUser({ ...user, avatar: base64String });
        };
        reader.readAsDataURL(file);
    }
  };

  const handleImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      
      setIsImporting(true);
      try {
          await onImportData(file);
          onClose(); // Close modal on successful import to show new data
      } catch (error) {
          alert("Failed to import data. Invalid file format.");
      } finally {
          setIsImporting(false);
      }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="w-full max-w-sm bg-white dark:bg-boss-darkcard rounded-3xl shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-8 duration-300 relative overflow-hidden max-h-[90vh] overflow-y-auto no-scrollbar">
            
            {/* Decorative Background */}
            <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-br from-boss-primary to-boss-secondary opacity-90"></div>
            
            <button 
                onClick={onClose}
                className="absolute top-4 right-4 p-2 bg-black/20 text-white rounded-full hover:bg-black/30 transition-colors z-10"
            >
                <X size={18} />
            </button>

            <div className="relative flex flex-col items-center mt-10 px-6">
                {/* Avatar */}
                <div className="relative w-28 h-28 mb-4 group">
                    <div className="w-full h-full rounded-full border-4 border-white dark:border-boss-darkcard shadow-xl overflow-hidden bg-zinc-100">
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    </div>
                    
                    {/* Upload Button Overlay */}
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute bottom-1 right-1 bg-boss-primary text-white p-2.5 rounded-full shadow-md hover:scale-110 transition-transform border-2 border-white dark:border-boss-darkcard"
                    >
                        <Camera size={16} />
                    </button>
                    
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleFileChange} 
                    />
                </div>

                <h2 className="text-2xl font-bold text-boss-dark dark:text-white">{user.name}</h2>
                <div className="flex items-center gap-1.5 text-boss-muted text-sm font-medium mt-1 bg-white/50 dark:bg-black/20 px-3 py-1 rounded-full backdrop-blur-sm">
                    <Mail size={12} />
                    <span>{user.email}</span>
                </div>
            </div>

            <div className="mt-8 px-6 pb-8 space-y-6">
                
                {/* Preferences Section */}
                <div className="space-y-3">
                    <h3 className="text-xs font-bold text-boss-muted uppercase tracking-wider ml-1">Preferences</h3>
                    <div className="bg-zinc-50 dark:bg-zinc-900/50 p-2 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                        <div 
                            onClick={toggleTheme}
                            className="flex items-center justify-between p-3 rounded-xl hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer group"
                        >
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg">
                                    {theme === 'light' ? <Sun size={18} /> : <Moon size={18} />}
                                </div>
                                <span className="font-medium text-boss-dark dark:text-white">Appearance</span>
                            </div>
                            <span className="text-xs font-bold text-boss-muted bg-zinc-200 dark:bg-zinc-700 px-2 py-1 rounded">
                                {theme === 'light' ? 'Light' : 'Dark'}
                            </span>
                        </div>

                        <div className="h-px bg-zinc-200 dark:bg-zinc-800 mx-3 my-1"></div>

                        <div 
                            onClick={() => setLang(lang === 'en' ? 'de' : 'en')}
                            className="flex items-center justify-between p-3 rounded-xl hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer group"
                        >
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 rounded-lg">
                                    <Globe size={18} />
                                </div>
                                <span className="font-medium text-boss-dark dark:text-white">Language</span>
                            </div>
                            <span className="text-xs font-bold text-boss-muted bg-zinc-200 dark:bg-zinc-700 px-2 py-1 rounded">
                                {lang === 'en' ? 'English' : 'Deutsch'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Data Management Section */}
                <div className="space-y-3">
                    <h3 className="text-xs font-bold text-boss-muted uppercase tracking-wider ml-1">Data & Backup</h3>
                    <div className="grid grid-cols-2 gap-3">
                        <button 
                            onClick={onExportData}
                            className="flex flex-col items-center justify-center p-4 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800 rounded-2xl hover:bg-boss-secondary/5 hover:border-boss-secondary/30 transition-all gap-2 group"
                        >
                            <Download size={24} className="text-boss-muted group-hover:text-boss-secondary transition-colors" />
                            <span className="text-xs font-bold text-boss-dark dark:text-white">Backup</span>
                        </button>
                        
                        <button 
                            onClick={() => importInputRef.current?.click()}
                            disabled={isImporting}
                            className="flex flex-col items-center justify-center p-4 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800 rounded-2xl hover:bg-boss-primary/5 hover:border-boss-primary/30 transition-all gap-2 group"
                        >
                            {isImporting ? <Settings size={24} className="animate-spin text-boss-primary"/> : <Upload size={24} className="text-boss-muted group-hover:text-boss-primary transition-colors" />}
                            <span className="text-xs font-bold text-boss-dark dark:text-white">{isImporting ? 'Restoring...' : 'Restore'}</span>
                        </button>
                        <input type="file" ref={importInputRef} onChange={handleImportChange} accept=".json" className="hidden" />
                    </div>
                </div>

                {/* Danger Zone */}
                <div className="pt-2">
                    {!showDangerZone ? (
                        <button 
                            onClick={() => setShowDangerZone(true)}
                            className="w-full py-3 text-xs font-bold text-boss-muted hover:text-red-500 transition-colors flex items-center justify-center gap-2"
                        >
                            <AlertTriangle size={14} />
                            Reset Application Data
                        </button>
                    ) : (
                        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl border border-red-100 dark:border-red-900/30 animate-in fade-in slide-in-from-bottom-2">
                            <p className="text-xs text-red-600 dark:text-red-400 font-semibold text-center mb-3">
                                Are you sure? This deletes ALL data permanently.
                            </p>
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => setShowDangerZone(false)}
                                    className="flex-1 py-2 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={() => { onResetData(); onClose(); }}
                                    className="flex-1 py-2 bg-red-500 text-white text-xs font-bold rounded-xl shadow-sm"
                                >
                                    Confirm Reset
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <button 
                    onClick={onLogout}
                    className="w-full py-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg hover:scale-[1.02] transition-transform"
                >
                    <LogOut size={18} />
                    <span>Sign Out</span>
                </button>
            </div>
            
        </div>
    </div>
  );
};

export default Profile;