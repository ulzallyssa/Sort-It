import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Dumbbell, UtensilsCrossed, Calendar as CalIcon, Users } from 'lucide-react';
import { format } from 'date-fns';
import { Workout, Meal, Task, Goal, Language, Theme, WorkoutPlan, NutritionGoals, MoodEntry, User, ShoppingItem, DailyStats, MealPrep } from './types';
import Dashboard from './components/Dashboard';
import Fitness from './components/Fitness';
import Nutrition from './components/Nutrition';
import Calendar from './components/Calendar';
import Goals from './components/Goals';
import Auth from './components/Auth';
import Profile from './components/Profile';
import Logo from './components/Logo';

const App: React.FC = () => {
  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [showProfile, setShowProfile] = useState(false);

  // Global State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlan[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>([]);
  const [nutritionGoals, setNutritionGoals] = useState<NutritionGoals>({
    calories: 2000,
    protein: 140,
    carbs: 220,
    fats: 65
  });
  
  // New Nutrition State
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([]);
  const [mealPreps, setMealPreps] = useState<MealPrep[]>([]);
  
  // Settings
  const [theme, setTheme] = useState<Theme>('light');
  const [lang, setLang] = useState<Language>('en');

  // Load Data from LocalStorage on mount
  useEffect(() => {
    const load = (key: string, setter: any) => {
      const data = localStorage.getItem(key);
      if (data) setter(JSON.parse(data));
    };
    
    // Load Session
    const savedSession = localStorage.getItem('user_session');
    if (savedSession) setUser(JSON.parse(savedSession));

    load('workouts', setWorkouts);
    load('workoutPlans', setWorkoutPlans);
    load('meals', setMeals);
    load('tasks', setTasks);
    load('goals', setGoals);
    load('moods', setMoods);
    load('nutritionGoals', setNutritionGoals);
    load('shoppingList', setShoppingList);
    load('dailyStats', setDailyStats);
    load('mealPreps', setMealPreps);
    
    // Load Settings
    const savedTheme = localStorage.getItem('theme_pref');
    if (savedTheme) setTheme(savedTheme as Theme);
    const savedLang = localStorage.getItem('lang_pref');
    if (savedLang) setLang(savedLang as Language);
    
    // System Theme init if no pref
    if (!savedTheme && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

  // Persist Data
  useEffect(() => { localStorage.setItem('workouts', JSON.stringify(workouts)); }, [workouts]);
  useEffect(() => { localStorage.setItem('workoutPlans', JSON.stringify(workoutPlans)); }, [workoutPlans]);
  useEffect(() => { localStorage.setItem('meals', JSON.stringify(meals)); }, [meals]);
  useEffect(() => { localStorage.setItem('tasks', JSON.stringify(tasks)); }, [tasks]);
  useEffect(() => { localStorage.setItem('goals', JSON.stringify(goals)); }, [goals]);
  useEffect(() => { localStorage.setItem('moods', JSON.stringify(moods)); }, [moods]);
  useEffect(() => { localStorage.setItem('nutritionGoals', JSON.stringify(nutritionGoals)); }, [nutritionGoals]);
  useEffect(() => { localStorage.setItem('shoppingList', JSON.stringify(shoppingList)); }, [shoppingList]);
  useEffect(() => { localStorage.setItem('dailyStats', JSON.stringify(dailyStats)); }, [dailyStats]);
  useEffect(() => { localStorage.setItem('mealPreps', JSON.stringify(mealPreps)); }, [mealPreps]);
  
  // Persist Settings
  useEffect(() => { localStorage.setItem('theme_pref', theme); }, [theme]);
  useEffect(() => { localStorage.setItem('lang_pref', lang); }, [lang]);

  // Handle Theme Change
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Update PWA status bar color
    const metaTags = document.querySelectorAll('meta[name="theme-color"]');
    const color = theme === 'dark' ? '#0F172A' : '#F8FAFC';
    
    metaTags.forEach(tag => {
      tag.setAttribute('content', color);
      tag.removeAttribute('media');
    });
    
    if (metaTags.length === 0) {
       const tag = document.createElement('meta');
       tag.name = 'theme-color';
       tag.content = color;
       document.head.appendChild(tag);
    }
  }, [theme]);

  // Notification Poller
  useEffect(() => {
    if (!('Notification' in window)) return;

    const interval = setInterval(() => {
      const now = new Date();
      tasks.forEach(task => {
        if (!task.reminder || task.reminder === 'none' || task.completed) return;
        if (!task.date) return;

        // Determine event time
        const eventTime = new Date(task.date);
        if (task.time) {
            const [h, m] = task.time.split(':');
            eventTime.setHours(Number(h), Number(m), 0, 0);
        } else if (task.allDay) {
            // All day reminders usually at 9AM
            eventTime.setHours(9, 0, 0, 0);
        }

        // If it's a recurring task, we need to check if it happens TODAY
        let isTodayEvent = false;
        if (task.repeat === 'daily') isTodayEvent = true;
        else if (task.repeat === 'weekly') isTodayEvent = now.getDay() === eventTime.getDay();
        else if (task.repeat === 'monthly') isTodayEvent = now.getDate() === eventTime.getDate();
        else if (task.repeat === 'yearly') isTodayEvent = now.getMonth() === eventTime.getMonth() && now.getDate() === eventTime.getDate();
        else if (!task.repeat || task.repeat === 'none') {
            // Non-recurring: must match date
            isTodayEvent = now.toDateString() === eventTime.toDateString();
        }

        if (!isTodayEvent) return;

        // Calculate trigger time based on reminder setting
        // Since we normalized eventTime to "today" conceptually for recurring, we use 'now' date components combined with eventTime hours
        const todayEventTime = new Date(now);
        todayEventTime.setHours(eventTime.getHours(), eventTime.getMinutes(), 0, 0);

        let triggerTime = new Date(todayEventTime);
        if (task.reminder === '1h_before') triggerTime.setHours(triggerTime.getHours() - 1);
        else if (task.reminder === '1d_before') triggerTime.setDate(triggerTime.getDate() - 1);

        // Check if we are within the minute of the trigger time
        const diff = Math.abs(now.getTime() - triggerTime.getTime());
        if (diff < 60000) { // Within 1 minute
             if (Notification.permission === 'granted') {
                 // Use a tag to prevent duplicate notifications for the same task in the same time window
                 new Notification(task.title, {
                     body: `Reminder: ${task.title} is coming up!`,
                     icon: '/icon.png',
                     tag: `task-${task.id}-${triggerTime.getTime()}` 
                 });
             }
        }
      });
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [tasks]);

  // Auth Handlers
  const handleLogin = (userData: User) => {
    setUser(userData);
    localStorage.setItem('user_session', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    setShowProfile(false);
    localStorage.removeItem('user_session');
  };

  const handleUpdateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('user_session', JSON.stringify(updatedUser));
    
    const existingUsersStr = localStorage.getItem('registered_users');
    if (existingUsersStr) {
        const existingUsers = JSON.parse(existingUsersStr);
        if (existingUsers[updatedUser.email]) {
            existingUsers[updatedUser.email] = {
                ...existingUsers[updatedUser.email],
                avatar: updatedUser.avatar
            };
            localStorage.setItem('registered_users', JSON.stringify(existingUsers));
        }
    }
  };

  // --- Data Management ---

  const handleExportData = () => {
    const data = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      user,
      workouts,
      workoutPlans,
      meals,
      tasks,
      goals,
      moods,
      shoppingList,
      dailyStats,
      mealPreps,
      nutritionGoals,
      settings: { theme, lang }
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sort-it-backup-${format(new Date(), 'yyyy-MM-dd')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportData = async (file: File) => {
    return new Promise<void>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const content = e.target?.result as string;
                const data = JSON.parse(content);
                
                // Basic validation
                if (!data.user || !data.timestamp) throw new Error("Invalid backup file");

                // Restore State
                setUser(data.user);
                setWorkouts(data.workouts || []);
                setWorkoutPlans(data.workoutPlans || []);
                setMeals(data.meals || []);
                setTasks(data.tasks || []);
                setGoals(data.goals || []);
                setMoods(data.moods || []);
                setShoppingList(data.shoppingList || []);
                setDailyStats(data.dailyStats || []);
                setMealPreps(data.mealPreps || []);
                setNutritionGoals(data.nutritionGoals || { calories: 2000, protein: 140, carbs: 220, fats: 65 });
                
                if (data.settings) {
                    setTheme(data.settings.theme || 'light');
                    setLang(data.settings.lang || 'en');
                }

                resolve();
            } catch (err) {
                console.error(err);
                reject(err);
            }
        };
        reader.readAsText(file);
    });
  };

  const handleResetData = () => {
      localStorage.clear();
      window.location.reload();
  };

  // --- Update Wrapper to Sync Goals ---
  const updateTasksAndSyncGoals = (newTasks: Task[]) => {
    setTasks(newTasks);
    
    // Sync Goal Progress
    setGoals(prevGoals => {
       return prevGoals.map(goal => {
           // Find matching tasks for this goal's steps
           const updatedSteps = goal.steps.map(step => {
               const matchingTask = newTasks.find(t => t.id === step.id);
               // If the task exists in the global list, use its status
               return matchingTask ? matchingTask : step;
           });
           
           // Recalculate progress based on updated steps
           const totalSteps = updatedSteps.length;
           const completedSteps = updatedSteps.filter(s => s.completed).length;
           const newProgress = totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 0;
           
           return {
               ...goal,
               steps: updatedSteps,
               progress: Math.round(newProgress)
           };
       });
    });
  };

  // Navigation config
  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Home' },
    { id: 'fitness', icon: Dumbbell, label: 'Fitness' },
    { id: 'nutrition', icon: UtensilsCrossed, label: 'Food' },
    { id: 'calendar', icon: CalIcon, label: 'Plan' },
    { id: 'goals', icon: Users, label: 'Goals' }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return (
        <Dashboard 
          workouts={workouts} 
          meals={meals} 
          tasks={tasks} 
          goals={goals} 
          moods={moods}
          onUpdateTasks={updateTasksAndSyncGoals} 
          onUpdateMood={(newMoods) => setMoods(newMoods)}
          lang={lang} 
        />
      );
      case 'fitness': return (
        <Fitness 
          workouts={workouts} 
          workoutPlans={workoutPlans}
          onUpdateWorkouts={setWorkouts}
          onUpdatePlans={setWorkoutPlans}
          lang={lang} 
        />
      );
      case 'nutrition': return (
        <Nutrition 
          meals={meals} 
          onUpdateMeals={setMeals} 
          dailyStats={dailyStats}
          onUpdateDailyStats={setDailyStats}
          mealPreps={mealPreps}
          onUpdateMealPreps={setMealPreps}
          goals={nutritionGoals}
          onUpdateGoals={setNutritionGoals}
          shoppingList={shoppingList}
          onUpdateShoppingList={setShoppingList}
          lang={lang} 
        />
      );
      case 'calendar': return <Calendar tasks={tasks} onUpdateTasks={updateTasksAndSyncGoals} lang={lang} />;
      case 'goals': return (
        <div className="space-y-12">
            <Goals 
              goals={goals} 
              onUpdateGoals={setGoals} 
              tasks={tasks}
              onUpdateTasks={updateTasksAndSyncGoals} 
              lang={lang} 
            />
        </div>
      );
      default: return <Dashboard workouts={workouts} meals={meals} tasks={tasks} goals={goals} moods={moods} onUpdateTasks={updateTasksAndSyncGoals} onUpdateMood={setMoods} lang={lang} />;
    }
  };

  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen max-w-md mx-auto bg-boss-light dark:bg-boss-darkbg relative overflow-hidden shadow-2xl transition-colors duration-300">
      
      {/* Header */}
      <header className="p-6 flex justify-between items-center sticky top-0 z-50 bg-boss-light/90 dark:bg-boss-darkbg/90 backdrop-blur-xl">
        <div className="flex items-center gap-2">
            <Logo className="w-8 h-8" />
            <h1 className="text-xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-boss-primary to-boss-dark dark:to-boss-secondary">
            SORT-IT
            </h1>
        </div>
        
        <button 
            onClick={() => setShowProfile(true)} 
            className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-800 border-2 border-white dark:border-zinc-700 shadow-md overflow-hidden hover:scale-105 transition-transform focus:outline-none focus:ring-2 focus:ring-boss-primary relative group"
        >
            <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
        </button>
      </header>

      {showProfile && (
        <Profile 
            user={user} 
            theme={theme}
            toggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            lang={lang}
            setLang={setLang}
            onLogout={handleLogout} 
            onClose={() => setShowProfile(false)} 
            onUpdateUser={handleUpdateUser}
            onExportData={handleExportData}
            onImportData={handleImportData} 
            onResetData={handleResetData}
        />
      )}

      <main className="px-6 pb-24 min-h-[80vh]">
        {renderContent()}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white dark:bg-boss-darkcard border-t border-boss-secondary/30 dark:border-zinc-800 px-6 py-4 flex justify-between items-center z-40 rounded-t-3xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] pb-6">
        {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
                <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex flex-col items-center space-y-1 transition-all duration-300 ${isActive ? 'text-boss-primary dark:text-boss-darkaccent transform -translate-y-2' : 'text-boss-muted/60'}`}
                >
                    <div className={`p-2 rounded-full transition-colors ${isActive ? 'bg-boss-secondary/30 dark:bg-zinc-800 shadow-sm' : ''}`}>
                        <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                    </div>
                    {isActive && <span className="text-[10px] font-bold tracking-wide">{item.label}</span>}
                </button>
            )
        })}
      </nav>
    </div>
  );
};

export default App;