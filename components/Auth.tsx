import React, { useState } from 'react';
import { Mail, Lock, User as UserIcon, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { User } from '../types';
import Logo from './Logo';

interface AuthProps {
  onLogin: (user: User) => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));

    try {
      const existingUsersStr = localStorage.getItem('registered_users');
      const existingUsers = existingUsersStr ? JSON.parse(existingUsersStr) : {};

      if (isLogin) {
        // LOGIN LOGIC
        const userRecord = existingUsers[formData.email];
        
        if (!userRecord || userRecord.password !== formData.password) {
          throw new Error("Invalid email or password");
        }

        const user: User = {
          id: userRecord.id,
          name: userRecord.name,
          email: userRecord.email,
          joinedAt: userRecord.joinedAt,
          avatar: userRecord.avatar
        };

        onLogin(user);

      } else {
        // SIGNUP LOGIC
        if (existingUsers[formData.email]) {
          throw new Error("User already exists");
        }
        
        if (formData.password.length < 4) {
          throw new Error("Password must be at least 4 characters");
        }

        const newUser = {
          id: Date.now().toString(),
          name: formData.name,
          email: formData.email,
          password: formData.password,
          joinedAt: new Date().toISOString(),
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${formData.name}`
        };

        // Save to simulated DB
        localStorage.setItem('registered_users', JSON.stringify({
          ...existingUsers,
          [formData.email]: newUser
        }));

        const user: User = {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          joinedAt: newUser.joinedAt,
          avatar: newUser.avatar
        };

        onLogin(user);
      }
    } catch (err: any) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-boss-light dark:bg-boss-darkbg p-6">
      <div className="w-full max-w-sm bg-white dark:bg-boss-darkcard p-8 rounded-3xl shadow-xl border border-boss-secondary/20 dark:border-zinc-800 animate-in fade-in slide-in-from-bottom-8 duration-500">
        
        {/* Header */}
        <div className="text-center mb-8 flex flex-col items-center">
           <Logo className="w-16 h-16 mb-4" />
           <h1 className="text-3xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-boss-primary to-boss-dark dark:to-boss-secondary mb-2">
             SORT-IT
           </h1>
           <p className="text-boss-muted text-sm">
             {isLogin ? 'Welcome back! Ready to crush goals?' : 'Join us to sort out your life.'}
           </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 text-red-500 p-3 rounded-xl text-xs font-bold mb-6 flex items-center gap-2 animate-in shake">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {!isLogin && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-boss-muted uppercase ml-1">Name</label>
              <div className="relative group">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 group-focus-within:text-boss-primary transition-colors" />
                <input 
                  type="text" 
                  placeholder="Your Name"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full p-3 pl-10 rounded-xl bg-zinc-50 dark:bg-zinc-900 dark:text-white border-2 border-transparent focus:border-boss-primary focus:outline-none transition-all"
                  required={!isLogin}
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
             <label className="text-xs font-bold text-boss-muted uppercase ml-1">Email</label>
             <div className="relative group">
               <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 group-focus-within:text-boss-primary transition-colors" />
               <input 
                 type="email" 
                 placeholder="hello@example.com"
                 value={formData.email}
                 onChange={e => setFormData({...formData, email: e.target.value})}
                 className="w-full p-3 pl-10 rounded-xl bg-zinc-50 dark:bg-zinc-900 dark:text-white border-2 border-transparent focus:border-boss-primary focus:outline-none transition-all"
                 required
               />
             </div>
          </div>

          <div className="space-y-1">
             <label className="text-xs font-bold text-boss-muted uppercase ml-1">Password</label>
             <div className="relative group">
               <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 group-focus-within:text-boss-primary transition-colors" />
               <input 
                 type="password" 
                 placeholder="••••••••"
                 value={formData.password}
                 onChange={e => setFormData({...formData, password: e.target.value})}
                 className="w-full p-3 pl-10 rounded-xl bg-zinc-50 dark:bg-zinc-900 dark:text-white border-2 border-transparent focus:border-boss-primary focus:outline-none transition-all"
                 required
               />
             </div>
          </div>

          <button 
            type="submit"
            disabled={isLoading}
            className="w-full py-4 bg-boss-primary text-white rounded-xl font-bold text-lg shadow-lg shadow-boss-primary/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 mt-4"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                {isLogin ? 'Login' : 'Create Account'}
                <ArrowRight size={20} />
              </>
            )}
          </button>
        </form>

        {/* Toggle */}
        <div className="mt-6 text-center">
          <button 
             onClick={() => { setIsLogin(!isLogin); setError(null); }}
             className="text-sm text-boss-muted hover:text-boss-primary font-medium transition-colors"
          >
            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Login"}
          </button>
        </div>

      </div>
    </div>
  );
};

export default Auth;
