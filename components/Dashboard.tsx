import React, { useState, useMemo } from 'react';
import { Activity, ChevronLeft, ChevronRight, RotateCcw, Quote, CheckCircle, Target, Clock, Smile, Frown, Meh, Angry, Laugh } from 'lucide-react';
import { format, endOfWeek, isSameDay, isSameMonth, isWithinInterval, addDays, addWeeks, addMonths, eachDayOfInterval } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Workout, Meal, Task, Goal, MoodEntry } from '../types';

// Polyfills for missing date-fns exports
const subDays = (date: Date, amount: number) => addDays(date, -amount);
const subWeeks = (date: Date, amount: number) => addWeeks(date, -amount);
const subMonths = (date: Date, amount: number) => addMonths(date, -amount);

const startOfWeek = (date: Date) => {
  const d = new Date(date);
  const day = d.getDay();
  // Logic for weekStartsOn: 1 (Monday)
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

interface DashboardProps {
  workouts: Workout[];
  meals: Meal[];
  tasks: Task[];
  goals: Goal[];
  moods: MoodEntry[];
  onUpdateTasks: (tasks: Task[]) => void;
  onUpdateMood: (moods: MoodEntry[]) => void;
  lang: 'en' | 'de';
}

const Dashboard: React.FC<DashboardProps> = ({ workouts, meals, tasks, goals, moods, onUpdateTasks, onUpdateMood, lang }) => {
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day');
  const [currentDate, setCurrentDate] = useState(new Date());

  const locale = lang === 'de' ? de : enUS;

  // Quotes Database
  const quotes = [
    { en: "The only bad workout is the one that didn't happen.", de: "Das einzige schlechte Workout ist das, das nicht stattgefunden hat." },
    { en: "Action is the foundational key to all success.", de: "Handeln ist der grundlegende Schlüssel zu allem Erfolg." },
    { en: "Don't stop when you're tired. Stop when you're done.", de: "Hör nicht auf, wenn du müde bist. Hör auf, wenn du fertig bist." },
    { en: "Consistency is key.", de: "Konsistenz ist der Schlüssel." },
    { en: "Your future is created by what you do today, not tomorrow.", de: "Deine Zukunft wird durch das geschaffen, was du heute tust, nicht morgen." },
    { en: "Sweat is just fat crying.", de: "Schweiß ist nur weinendes Fett." },
    { en: "Believe you can and you're halfway there.", de: "Glaube daran, dass du es kannst, und du bist schon halb dort." },
    { en: "Don't count the days, make the days count.", de: "Zähle nicht die Tage, mach dass die Tage zählen." },
    { en: "Pain is temporary. Quitting lasts forever.", de: "Schmerz ist vorübergehend. Aufgeben hält für immer." },
    { en: "It always seems impossible until it's done.", de: "Es scheint immer unmöglich, bis es getan ist." }
  ];
  
  // Pick quote based on day of month to rotate daily
  const quoteIndex = new Date().getDate() % quotes.length;
  const currentQuote = quotes[quoteIndex][lang];

  const texts = {
    en: {
      title: "Overview",
      streak: "Day Streak",
      workouts: "Workouts",
      tasks: "Tasks Done",
      todos: "Tasks",
      goals: "Active Goals",
      tabs: { day: "Day", week: "Week", month: "Month" },
      jumpToToday: "Go to Today",
      noTasks: "No tasks for this period.",
      completed: "Completed",
      noGoals: "No active goals set.",
      mood: "Daily Mood",
      moodHistory: "Mood Trends",
      howFeeling: "How are you feeling today?",
      moodDistribution: "Mood Distribution"
    },
    de: {
      title: "Übersicht",
      streak: "Tage in Folge",
      workouts: "Workouts",
      tasks: "Erledigt",
      todos: "Aufgaben",
      goals: "Aktive Ziele",
      tabs: { day: "Tag", week: "Woche", month: "Monat" },
      jumpToToday: "Zu Heute",
      noTasks: "Keine Aufgaben für diesen Zeitraum.",
      completed: "Erledigt",
      noGoals: "Keine aktiven Ziele.",
      mood: "Stimmung",
      moodHistory: "Stimmungsverlauf",
      howFeeling: "Wie fühlst du dich heute?",
      moodDistribution: "Verteilung"
    }
  };

  const t = texts[lang];

  // --- Navigation ---
  const handleNext = () => {
    if (viewMode === 'day') setCurrentDate(d => addDays(d, 1));
    if (viewMode === 'week') setCurrentDate(d => addWeeks(d, 1));
    if (viewMode === 'month') setCurrentDate(d => addMonths(d, 1));
  };

  const handlePrev = () => {
    if (viewMode === 'day') setCurrentDate(d => subDays(d, 1));
    if (viewMode === 'week') setCurrentDate(d => subWeeks(d, 1));
    if (viewMode === 'month') setCurrentDate(d => subMonths(d, 1));
  };

  const getDateTitle = () => {
    if (viewMode === 'day') return format(currentDate, 'EEEE, d. MMM', { locale });
    if (viewMode === 'week') {
      const start = startOfWeek(currentDate);
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return `${format(start, 'd. MMM')} - ${format(end, 'd. MMM')}`;
    }
    return format(currentDate, 'MMMM yyyy', { locale });
  };

  // --- Mood Logic ---
  const handleLogMood = (rating: 1 | 2 | 3 | 4 | 5) => {
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    const existingMoodIndex = moods.findIndex(m => m.date === dateStr);
    
    let updatedMoods;
    if (existingMoodIndex >= 0) {
        updatedMoods = [...moods];
        updatedMoods[existingMoodIndex] = { date: dateStr, rating };
    } else {
        updatedMoods = [...moods, { date: dateStr, rating }];
    }
    onUpdateMood(updatedMoods);
  };

  const currentDayMood = moods.find(m => m.date === format(currentDate, 'yyyy-MM-dd'))?.rating;

  const moodIcons = [
      { rating: 1, icon: Angry, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20' },
      { rating: 2, icon: Frown, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20' },
      { rating: 3, icon: Meh, color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
      { rating: 4, icon: Smile, color: 'text-lime-500', bg: 'bg-lime-50 dark:bg-lime-900/20' },
      { rating: 5, icon: Laugh, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20' },
  ];

  // --- Data Aggregation ---
  
  const filteredData = useMemo(() => {
    // Helper to check date against current view
    const isInRange = (date: Date) => {
        const d = new Date(date);
        if (viewMode === 'day') return isSameDay(d, currentDate);
        if (viewMode === 'week') {
            return isWithinInterval(d, {
                start: startOfWeek(currentDate),
                end: endOfWeek(currentDate, { weekStartsOn: 1 })
            });
        }
        return isSameMonth(d, currentDate);
    };

    // Helper for task recurrence visibility
    const isTaskVisible = (task: Task) => {
        // For Day view, use precise recurrence check
        if (viewMode === 'day') {
             const current = new Date(currentDate);
             current.setHours(0,0,0,0);
             const start = new Date(task.date);
             start.setHours(0,0,0,0);
             
             if (current.getTime() < start.getTime()) return false;

             if (!task.repeat || task.repeat === 'none') {
                 if (task.endDate) {
                    const end = new Date(task.endDate);
                    end.setHours(0,0,0,0);
                    return current.getTime() >= start.getTime() && current.getTime() <= end.getTime();
                 }
                 return isSameDay(current, start);
             }

             if (task.repeat === 'daily') return true;
             if (task.repeat === 'weekly') return current.getDay() === start.getDay();
             if (task.repeat === 'monthly') return current.getDate() === start.getDate();
             if (task.repeat === 'yearly') return current.getMonth() === start.getMonth() && current.getDate() === start.getDate();
             return false;
        }
        
        // For Week/Month views, check if the task occurs AT ALL in the range
        // This is a simplified check: if it repeats, we assume it occurs.
        // A more precise check would iterate days, but for overview this is acceptable.
        if (task.repeat && task.repeat !== 'none') {
            const start = new Date(task.date);
            const intervalEnd = viewMode === 'week' ? endOfWeek(currentDate, {weekStartsOn:1}) : endOfWeek(currentDate); // rough end
            // If task starts before the end of the interval, it likely occurs
            return start <= intervalEnd; 
        }
        
        return isInRange(task.date);
    };

    return {
        workouts: workouts.filter(w => isInRange(w.date)),
        meals: meals.filter(m => isInRange(m.date)),
        tasks: tasks.filter(t => isTaskVisible(t)).sort((a, b) => {
             // Basic sort, completion check logic is handled in render because it depends on view date for recurring items
             if (a.time && b.time) return a.time.localeCompare(b.time);
             return 0;
        })
    };
  }, [viewMode, currentDate, workouts, meals, tasks]);

  // Helper to determine if a task is "done" relative to the current view
  const getTaskCompletionStatus = (task: Task) => {
      if (task.repeat && task.repeat !== 'none') {
          // If viewing a specific day, check that specific day
          if (viewMode === 'day') {
              const dateStr = format(currentDate, 'yyyy-MM-dd');
              return task.completedDates?.includes(dateStr) ?? false;
          }
          // If viewing week/month, "completed" is ambiguous for recurring tasks.
          // We default to false or checking if it was done "today" if today is in range, 
          // but for list view it's cleaner to show unchecked or disabled.
          // Let's return false to allow checking it for "Today" if today is the anchor, or just hide check.
          // Strategy: In week/month view, we don't show checkbox state for recurring tasks to avoid confusion,
          // OR we check if it is completed for the `currentDate` (which acts as cursor).
          const dateStr = format(currentDate, 'yyyy-MM-dd');
          return task.completedDates?.includes(dateStr) ?? false;
      }
      return task.completed;
  };

  // KPI Calculation
  const kpis = useMemo(() => {
      const totalWorkouts = filteredData.workouts.length;
      const completedTasks = filteredData.tasks.filter(t => getTaskCompletionStatus(t)).length;
      return { totalWorkouts, completedTasks };
  }, [filteredData, currentDate, viewMode]); // Depend on currentDate/viewMode for recurring completion check

  const handleToggleTask = (id: string) => {
    // When toggling from Dashboard, we toggle for the `currentDate` being viewed.
    const dateStr = format(currentDate, 'yyyy-MM-dd');

    const updatedTasks = tasks.map(t => {
        if (t.id !== id) return t;

        if (t.repeat && t.repeat !== 'none') {
            const completedDates = t.completedDates || [];
            const isCompleted = completedDates.includes(dateStr);
            return {
                ...t,
                completedDates: isCompleted 
                    ? completedDates.filter(d => d !== dateStr) 
                    : [...completedDates, dateStr]
            };
        }
        
        return { ...t, completed: !t.completed };
    });
    
    onUpdateTasks(updatedTasks);
  };

  // Active goals (not 100% completed)
  const activeGoals = goals.filter(g => g.progress < 100);

  return (
    <div className="space-y-6 pb-20">
      
      {/* Header & Tabs */}
      <div className="flex flex-col space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-boss-dark dark:text-white">{t.title}</h2>
            <div className="flex bg-boss-secondary/20 dark:bg-zinc-800 p-1 rounded-lg">
                {(['day', 'week', 'month'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${viewMode === mode ? 'bg-white dark:bg-zinc-700 shadow-sm text-boss-primary' : 'text-boss-muted hover:text-boss-dark'}`}
                  >
                    {t.tabs[mode]}
                  </button>
                ))}
            </div>
          </div>

          {/* Date Nav */}
          <div className="flex items-center justify-between bg-white dark:bg-boss-darkcard p-2 rounded-xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800">
                <button onClick={handlePrev} className="p-2 hover:bg-boss-secondary/20 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                    <ChevronLeft className="w-5 h-5 text-boss-muted dark:text-zinc-400" />
                </button>
                <div className="flex flex-col items-center cursor-pointer" onClick={() => setCurrentDate(new Date())}>
                    <span className="font-bold text-boss-dark dark:text-white text-lg">{getDateTitle()}</span>
                    {!isSameDay(currentDate, new Date()) && viewMode === 'day' && (
                        <button 
                            className="flex items-center text-[10px] text-boss-primary uppercase font-bold mt-0.5 hover:underline animate-in fade-in"
                        >
                            <RotateCcw size={10} className="mr-1"/>
                            {t.jumpToToday}
                        </button>
                    )}
                </div>
                <button onClick={handleNext} className="p-2 hover:bg-boss-secondary/20 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                    <ChevronRight className="w-5 h-5 text-boss-muted dark:text-zinc-400" />
                </button>
          </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4">
          <div className="bg-white dark:bg-boss-darkcard p-4 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 flex items-center space-x-4">
             <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-full text-blue-500">
                 <Activity size={24} />
             </div>
             <div>
                 <span className="block text-2xl font-black text-boss-dark dark:text-white">{kpis.totalWorkouts}</span>
                 <span className="text-xs font-bold text-boss-muted uppercase">{t.workouts}</span>
             </div>
          </div>
          <div className="bg-white dark:bg-boss-darkcard p-4 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 flex items-center space-x-4">
             <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-full text-green-500">
                 <CheckCircle size={24} />
             </div>
             <div>
                 <span className="block text-2xl font-black text-boss-dark dark:text-white">{kpis.completedTasks}</span>
                 <span className="text-xs font-bold text-boss-muted uppercase">{t.tasks}</span>
             </div>
          </div>
      </div>

      {/* MOOD TRACKER */}
      <div className="bg-white dark:bg-boss-darkcard p-5 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800">
          {viewMode === 'day' ? (
              <div className="text-center">
                  <h3 className="font-bold text-boss-dark dark:text-white mb-4">{t.howFeeling}</h3>
                  <div className="flex justify-between items-center px-2">
                      {moodIcons.map((item) => {
                          const Icon = item.icon;
                          const isSelected = currentDayMood === item.rating;
                          return (
                              <button
                                  key={item.rating}
                                  onClick={() => handleLogMood(item.rating as any)}
                                  className={`flex flex-col items-center transition-all duration-300 ${isSelected ? 'scale-125' : 'opacity-60 hover:opacity-100 hover:scale-110'}`}
                              >
                                  <div className={`p-3 rounded-full ${isSelected ? item.bg + ' ring-2 ring-offset-2 ring-offset-white dark:ring-offset-boss-darkcard ring-' + item.color.split('-')[1] : 'bg-zinc-100 dark:bg-zinc-800'}`}>
                                      <Icon size={28} className={item.color} />
                                  </div>
                              </button>
                          );
                      })}
                  </div>
              </div>
          ) : (
              <div>
                  <h3 className="font-bold text-boss-dark dark:text-white mb-3">{t.moodHistory}</h3>
                  
                  {viewMode === 'week' ? (
                      /* Week View: Horizontal Bubbles */
                      <div className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-900 p-3 rounded-xl">
                          {eachDayOfInterval({
                              start: startOfWeek(currentDate),
                              end: endOfWeek(currentDate, { weekStartsOn: 1 })
                          }).map((day) => {
                              const dateStr = format(day, 'yyyy-MM-dd');
                              const dayMood = moods.find(m => m.date === dateStr)?.rating;
                              const moodConfig = dayMood ? moodIcons.find(i => i.rating === dayMood) : null;
                              
                              return (
                                  <div key={dateStr} className="flex flex-col items-center gap-1">
                                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${moodConfig ? moodConfig.bg : 'bg-zinc-200 dark:bg-zinc-800'}`}>
                                          {moodConfig ? (
                                              <moodConfig.icon size={16} className={moodConfig.color} />
                                          ) : (
                                              <div className="w-1.5 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700"></div>
                                          )}
                                      </div>
                                      <span className="text-[10px] font-bold text-boss-muted uppercase">{format(day, 'EE', { locale }).charAt(0)}</span>
                                  </div>
                              );
                          })}
                      </div>
                  ) : (
                      /* Month View: Bar Distribution */
                      <div className="space-y-3">
                         <div className="flex h-8 rounded-lg overflow-hidden w-full bg-zinc-100 dark:bg-zinc-900">
                             {moodIcons.map((item) => {
                                 // Count moods for this month with this rating
                                 const count = moods.filter(m => isSameMonth(new Date(m.date), currentDate) && m.rating === item.rating).length;
                                 if (count === 0) return null;
                                 return (
                                     <div 
                                        key={item.rating} 
                                        style={{ flex: count }} 
                                        className={`${item.bg.split(' ')[0]} relative group`} // use only the light bg color for solid bar effect, simplified logic
                                     >
                                        {/* Simple colored block */}
                                        <div className={`absolute inset-0 opacity-50 ${item.color.replace('text', 'bg')}`}></div>
                                     </div>
                                 )
                             })}
                         </div>
                         <div className="flex justify-between text-xs text-boss-muted">
                             {moodIcons.map((item) => {
                                 const count = moods.filter(m => isSameMonth(new Date(m.date), currentDate) && m.rating === item.rating).length;
                                 if (count === 0) return null;
                                 const Icon = item.icon;
                                 return (
                                     <div key={item.rating} className="flex items-center gap-1">
                                         <Icon size={12} className={item.color}/>
                                         <span className="font-bold">{count}</span>
                                     </div>
                                 )
                             })}
                         </div>
                      </div>
                  )}
              </div>
          )}
      </div>

      {/* Quote */}
      <div className="bg-white dark:bg-boss-darkcard p-5 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 relative overflow-hidden">
          <Quote className="absolute top-2 right-2 opacity-10 text-boss-primary w-12 h-12" />
          <p className="font-bold text-lg relative z-10 italic text-boss-dark dark:text-white">"{currentQuote}"</p>
      </div>

      {/* Tasks Section */}
      <div>
          <div className="flex justify-between items-end mb-3 px-1">
              <h3 className="font-bold text-lg text-boss-dark dark:text-white">{t.todos}</h3>
              <span className="text-xs font-bold bg-boss-secondary/10 text-boss-secondary px-2 py-1 rounded-lg">
                  {filteredData.tasks.filter(t => !getTaskCompletionStatus(t)).length} Remaining
              </span>
          </div>
          
          <div className="space-y-3">
              {filteredData.tasks.length === 0 && (
                  <div className="text-center py-8 text-boss-muted text-sm bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
                      {t.noTasks}
                  </div>
              )}
              {filteredData.tasks.map(task => {
                  const isCompleted = getTaskCompletionStatus(task);
                  return (
                      <div 
                        key={task.id} 
                        onClick={() => handleToggleTask(task.id)}
                        className={`flex items-center p-3 rounded-xl border transition-all cursor-pointer ${
                            isCompleted 
                            ? 'bg-zinc-50 dark:bg-zinc-900 border-transparent opacity-60' 
                            : 'bg-white dark:bg-boss-darkcard border-zinc-100 dark:border-zinc-800 shadow-sm hover:border-boss-primary/50'
                        }`}
                      >
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-3 transition-colors ${isCompleted ? 'bg-green-500 border-green-500' : 'border-zinc-300 dark:border-zinc-600'}`}>
                              {isCompleted && <CheckCircle size={14} className="text-white" />}
                          </div>
                          <div className="flex-1">
                              <p className={`font-medium text-sm ${isCompleted ? 'line-through text-zinc-400' : 'text-boss-dark dark:text-white'}`}>
                                {(lang === 'de' && task.translations?.de) ? task.translations.de : 
                                 (lang === 'en' && task.translations?.en) ? task.translations.en : 
                                 task.title}
                              </p>
                              {task.time && (
                                  <div className={`flex items-center text-[10px] font-bold mt-0.5 ${isCompleted ? 'text-zinc-400' : 'text-boss-primary'}`}>
                                      <Clock size={10} className="mr-1" />
                                      {task.time}
                                  </div>
                              )}
                          </div>
                      </div>
                  );
              })}
          </div>
      </div>

      {/* Goals Section */}
      <div>
          <h3 className="font-bold text-lg text-boss-dark dark:text-white mb-3 px-1">{t.goals}</h3>
          <div className="space-y-3">
              {activeGoals.length === 0 && (
                  <div className="text-center py-8 text-boss-muted text-sm bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
                      {t.noGoals}
                  </div>
              )}
              {activeGoals.map(goal => {
                  const completedSteps = goal.steps.filter(s => s.completed).length;
                  const totalSteps = goal.steps.length;
                  return (
                      <div key={goal.id} className="bg-white dark:bg-boss-darkcard p-4 rounded-xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800">
                          <div className="flex justify-between items-center mb-2">
                              <div className="flex items-center gap-2">
                                  <Target size={16} className="text-boss-primary" />
                                  <span className="font-bold text-boss-dark dark:text-white">{goal.title}</span>
                              </div>
                              <span className="text-xs font-bold text-boss-muted">{completedSteps}/{totalSteps}</span>
                          </div>
                          <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                              <div className="bg-boss-primary h-full transition-all" style={{ width: `${goal.progress}%` }}></div>
                          </div>
                      </div>
                  );
              })}
          </div>
      </div>

    </div>
  );
};

export default Dashboard;