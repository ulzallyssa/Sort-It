import React, { useState, useEffect, useRef, useMemo } from 'react';
import { format, addDays, addWeeks, addMonths, isSameDay, startOfWeek, endOfWeek, eachDayOfInterval, isToday, isYesterday, isTomorrow, startOfMonth, endOfMonth, isSameMonth } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Plus, Save, X, ChevronRight, Trash2, ChevronLeft, RotateCcw, GlassWater, ShoppingCart, Check, Flame, Utensils, Settings, ChevronDown, ChevronUp, Leaf, Wheat, Cookie } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts';
import { Meal, NutritionGoals, ShoppingItem, DailyStats, MealPrep } from '../types';

// --- Internal Helper Component for Auto-Resizing Textarea ---
interface AutoTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
}

const AutoTextarea: React.FC<AutoTextareaProps> = ({ value, className, ...props }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      // Reset height to auto to correctly calculate scrollHeight if text shrinks
      textareaRef.current.style.height = 'auto';
      // Set height to scrollHeight to fit content
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [value]);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      className={`${className} overflow-hidden`}
      rows={1}
      {...props}
    />
  );
};

interface NutritionProps {
  meals: Meal[]; // Retained for Water tracking
  onUpdateMeals: (meals: Meal[]) => void;
  
  dailyStats: DailyStats[];
  onUpdateDailyStats: (stats: DailyStats[]) => void;
  
  mealPreps: MealPrep[];
  onUpdateMealPreps: (preps: MealPrep[]) => void;

  goals: NutritionGoals;
  onUpdateGoals: (goals: NutritionGoals) => void;
  
  shoppingList: ShoppingItem[];
  onUpdateShoppingList: (items: ShoppingItem[]) => void;
  
  lang: 'en' | 'de';
}

type ViewMode = 'day' | 'week' | 'month';

const Nutrition: React.FC<NutritionProps> = ({ 
    meals, onUpdateMeals, 
    dailyStats, onUpdateDailyStats,
    mealPreps, onUpdateMealPreps,
    goals, onUpdateGoals, 
    shoppingList, onUpdateShoppingList, 
    lang 
}) => {
  
  // Date & View State
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('day');
  
  // Collapsible State for Week View
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  // Stats View Mode (Avg vs Total) for Week/Month
  const [statsViewMode, setStatsViewMode] = useState<'avg' | 'total'>('avg');

  // UI State
  const [showShoppingList, setShowShoppingList] = useState(false);
  const [isEditingStats, setIsEditingStats] = useState(false);
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  
  // Manual Stats Form
  const [statsForm, setStatsForm] = useState({
      caloriesIn: '',
      caloriesBurned: '',
      protein: '',
      carbs: '',
      fats: ''
  });

  // Goal Form
  const [goalForm, setGoalForm] = useState({
      calories: '',
      protein: '',
      carbs: '',
      fats: ''
  });

  // Shopping List Input
  const [newItemName, setNewItemName] = useState('');

  const locale = lang === 'de' ? de : enUS;

  // Set default expanded day when component mounts or view changes
  useEffect(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    setExpandedDays({ [todayStr]: true });
  }, []);

  const texts = {
    en: {
      title: "Nutrition",
      today: "Energy Balance",
      overview: "Overview",
      shoppingList: "Shopping List",
      hydration: "Hydration",
      mealPrep: "Meal Plan",
      tabs: { day: "Day", week: "Week", month: "Month" },
      kcalIn: "Intake",
      kcalOut: "Burned",
      net: "Net",
      remaining: "Remaining",
      goal: "Goal",
      updateStats: "Update Log",
      setGoal: "Set Goal",
      editGoal: "Edit Goals",
      save: "Save",
      addItem: "Add item",
      noItems: "Your list is empty.",
      glasses: "glasses",
      prepPlaceholder: "Plan your meal...",
      breakfast: "Breakfast",
      lunch: "Lunch",
      dinner: "Dinner",
      snack: "Snacks",
      completed: "Completed",
      dailyGoal: "Daily Goal",
      macros: "Macros",
      protein: "Protein",
      carbs: "Carbs",
      fat: "Fat",
      g: "g",
      average: "Average",
      total: "Total"
    },
    de: {
      title: "Ernährung",
      today: "Energiebilanz",
      overview: "Übersicht",
      shoppingList: "Einkaufsliste",
      hydration: "Wasser",
      mealPrep: "Speiseplan",
      tabs: { day: "Tag", week: "Woche", month: "Monat" },
      kcalIn: "Aufnahme",
      kcalOut: "Verbrannt",
      net: "Netto",
      remaining: "Verbleibend",
      goal: "Ziel",
      updateStats: "Loggen",
      setGoal: "Ziel setzen",
      editGoal: "Ziele bearbeiten",
      save: "Speichern",
      addItem: "Hinzufügen",
      noItems: "Liste ist leer.",
      glasses: "Gläser",
      prepPlaceholder: "Plan eingeben...",
      breakfast: "Frühstück",
      lunch: "Mittagessen",
      dinner: "Abendessen",
      snack: "Snacks",
      completed: "Erledigt",
      dailyGoal: "Tagesziel",
      macros: "Makros",
      protein: "Eiweiß",
      carbs: "Kohlenh.",
      fat: "Fett",
      g: "g",
      average: "Durchschnitt",
      total: "Gesamt"
    }
  };

  const t = texts[lang];

  // --- Helpers ---
  const handleNext = () => {
    if (viewMode === 'day') setCurrentDate(d => addDays(d, 1));
    if (viewMode === 'week') setCurrentDate(d => addWeeks(d, 1));
    if (viewMode === 'month') setCurrentDate(d => addMonths(d, 1));
  };

  const handlePrev = () => {
    if (viewMode === 'day') setCurrentDate(d => addDays(d, -1));
    if (viewMode === 'week') setCurrentDate(d => addWeeks(d, -1));
    if (viewMode === 'month') setCurrentDate(d => addMonths(d, -1));
  };

  const getDateTitle = () => {
    if (viewMode === 'day') {
      if (isToday(currentDate)) return lang === 'en' ? "Today" : "Heute";
      if (isYesterday(currentDate)) return lang === 'en' ? "Yesterday" : "Gestern";
      if (isTomorrow(currentDate)) return lang === 'en' ? "Tomorrow" : "Morgen";
      return format(currentDate, 'EEEE, d. MMM', { locale });
    }
    if (viewMode === 'week') {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return `${format(start, 'd. MMM')} - ${format(end, 'd. MMM')}`;
    }
    if (viewMode === 'month') {
        return format(currentDate, 'MMMM yyyy', { locale });
    }
    return '';
  };

  // --- Data Aggregation for Week/Month ---
  const aggregateData = useMemo(() => {
    let start, end;
    if (viewMode === 'day') return null;
    
    if (viewMode === 'week') {
        start = startOfWeek(currentDate, { weekStartsOn: 1 });
        end = endOfWeek(currentDate, { weekStartsOn: 1 });
    } else {
        start = startOfMonth(currentDate);
        end = endOfMonth(currentDate);
    }

    const days = eachDayOfInterval({ start, end });
    const data = days.map(day => {
        const dateStr = format(day, 'yyyy-MM-dd');
        const stat = dailyStats.find(s => s.date === dateStr) || { caloriesIn: 0, caloriesBurned: 0, protein: 0, carbs: 0, fats: 0 };
        return {
            date: dateStr,
            dayLabel: format(day, viewMode === 'week' ? 'EEE' : 'd'),
            ...stat
        };
    });

    const activeDays = data.filter(d => d.caloriesIn > 0).length || 1;
    
    const totals = data.reduce((acc, curr) => ({
        caloriesIn: acc.caloriesIn + (curr.caloriesIn || 0),
        caloriesBurned: acc.caloriesBurned + (curr.caloriesBurned || 0),
        protein: acc.protein + (curr.protein || 0),
        carbs: acc.carbs + (curr.carbs || 0),
        fats: acc.fats + (curr.fats || 0)
    }), { caloriesIn: 0, caloriesBurned: 0, protein: 0, carbs: 0, fats: 0 });

    const avgs = {
        caloriesIn: Math.round(totals.caloriesIn / activeDays),
        caloriesBurned: Math.round(totals.caloriesBurned / activeDays),
        protein: Math.round(totals.protein / activeDays),
        carbs: Math.round(totals.carbs / activeDays),
        fats: Math.round(totals.fats / activeDays)
    };

    return { data, avgs, totals, activeDays };
  }, [viewMode, currentDate, dailyStats]);


  // --- Daily Stats Logic ---
  const currentStat = dailyStats.find(s => s.date === format(currentDate, 'yyyy-MM-dd')) || { caloriesIn: 0, caloriesBurned: 0, protein: 0, carbs: 0, fats: 0 };
  const remainingCalories = (goals.calories + currentStat.caloriesBurned) - currentStat.caloriesIn;

  const handleSaveStats = () => {
      const dateStr = format(currentDate, 'yyyy-MM-dd');
      const newStats = [...dailyStats];
      const index = newStats.findIndex(s => s.date === dateStr);
      
      const entry: DailyStats = {
          date: dateStr,
          caloriesIn: Number(statsForm.caloriesIn) || 0,
          caloriesBurned: Number(statsForm.caloriesBurned) || 0,
          protein: Number(statsForm.protein) || 0,
          carbs: Number(statsForm.carbs) || 0,
          fats: Number(statsForm.fats) || 0
      };

      if (index >= 0) {
          newStats[index] = entry;
      } else {
          newStats.push(entry);
      }
      onUpdateDailyStats(newStats);
      setIsEditingStats(false);
  };

  const openStatsModal = () => {
      setStatsForm({
          caloriesIn: currentStat.caloriesIn ? currentStat.caloriesIn.toString() : '',
          caloriesBurned: currentStat.caloriesBurned ? currentStat.caloriesBurned.toString() : '',
          protein: currentStat.protein ? currentStat.protein.toString() : '',
          carbs: currentStat.carbs ? currentStat.carbs.toString() : '',
          fats: currentStat.fats ? currentStat.fats.toString() : ''
      });
      setIsEditingStats(true);
  };

  // --- Goal Setting Logic ---
  const openGoalModal = () => {
      setGoalForm({
          calories: goals.calories.toString(),
          protein: goals.protein.toString(),
          carbs: goals.carbs.toString(),
          fats: goals.fats.toString()
      });
      setIsEditingGoal(true);
  };

  const handleSaveGoal = () => {
      onUpdateGoals({
          calories: Number(goalForm.calories) || 2000,
          protein: Number(goalForm.protein) || 0,
          carbs: Number(goalForm.carbs) || 0,
          fats: Number(goalForm.fats) || 0
      });
      setIsEditingGoal(false);
  };

  // --- Hydration Logic ---
  const currentWaterMeals = meals.filter(m => {
    const mealDate = new Date(m.date);
    return isSameDay(mealDate, currentDate) && m.category === 'water';
  });

  const addWater = () => {
    const newMeal: Meal = {
        id: Date.now().toString(),
        name: 'Water',
        date: currentDate,
        category: 'water',
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0
    };
    onUpdateMeals([...meals, newMeal]);
  };

  const removeWater = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    onUpdateMeals(meals.filter(m => m.id !== id));
  };

  // --- Meal Prep Logic ---
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: addDays(weekStart, 6) });
  
  // For Month View
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getPrepForDay = (date: Date) => {
      const dateStr = format(date, 'yyyy-MM-dd');
      return mealPreps.find(p => p.date === dateStr) || { id: '', date: dateStr };
  };

  const getStatsForDay = (date: Date) => {
      const dateStr = format(date, 'yyyy-MM-dd');
      return dailyStats.find(s => s.date === dateStr) || { caloriesIn: 0, caloriesBurned: 0, protein: 0, carbs: 0, fats: 0 };
  };

  const handleUpdatePrep = (date: Date, field: keyof MealPrep, value: string) => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const newPreps = [...mealPreps];
      const index = newPreps.findIndex(p => p.date === dateStr);
      
      if (index >= 0) {
          newPreps[index] = { ...newPreps[index], [field]: value };
      } else {
          newPreps.push({
              id: Date.now().toString(),
              date: dateStr,
              [field]: value
          } as MealPrep);
      }
      onUpdateMealPreps(newPreps);
  };

  const toggleDayExpansion = (dateStr: string) => {
    setExpandedDays(prev => ({
        ...prev,
        [dateStr]: !prev[dateStr]
    }));
  };

  // --- Shopping List Logic ---
  const handleAddShoppingItem = () => {
    if (!newItemName.trim()) return;
    const newItem: ShoppingItem = {
        id: Date.now().toString(),
        name: newItemName.trim(),
        completed: false
    };
    onUpdateShoppingList([...shoppingList, newItem]);
    setNewItemName('');
  };

  const toggleShoppingItem = (id: string) => {
    const updated = shoppingList.map(item => 
        item.id === id ? { ...item, completed: !item.completed } : item
    );
    onUpdateShoppingList(updated);
  };

  const deleteShoppingItem = (id: string) => {
    onUpdateShoppingList(shoppingList.filter(item => item.id !== id));
  };

  // Helper to click a day in month view to switch to day view
  const handleMonthDayClick = (day: Date) => {
      setCurrentDate(day);
      setViewMode('day');
  };

  return (
    <div className="pb-24 min-h-[80vh]">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        {!showShoppingList ? (
           <div className="flex items-center space-x-4 w-full">
             <h2 className="text-2xl font-bold text-boss-dark dark:text-white whitespace-nowrap">{t.title}</h2>
             <div className="flex bg-boss-secondary/20 dark:bg-zinc-800 p-1 rounded-lg flex-1 max-w-[200px]">
                {(['day', 'week', 'month'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`flex-1 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${viewMode === mode ? 'bg-white dark:bg-zinc-700 shadow-sm text-boss-primary' : 'text-boss-muted hover:text-boss-dark'}`}
                  >
                    {t.tabs[mode]}
                  </button>
                ))}
             </div>
           </div>
        ) : (
           <button onClick={() => setShowShoppingList(false)} className="flex items-center text-boss-primary font-semibold">
              <ChevronLeft className="w-5 h-5 mr-1" />
              Back
           </button>
        )}
      </div>

      {!showShoppingList && (
        <>
            {/* Date Nav */}
            <div className="flex items-center justify-between mb-6 bg-white dark:bg-zinc-900 p-2 rounded-xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800">
                <button onClick={handlePrev} className="p-2 hover:bg-boss-secondary/20 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                    <ChevronLeft className="w-5 h-5 text-boss-muted dark:text-zinc-400" />
                </button>
                <div className="flex flex-col items-center cursor-pointer" onClick={() => setCurrentDate(new Date())}>
                    <span className="font-bold text-boss-dark dark:text-white text-lg">{getDateTitle()}</span>
                    {!isToday(currentDate) && viewMode === 'day' && (
                         <span className="text-[10px] text-boss-primary font-bold uppercase flex items-center gap-1"><RotateCcw size={10}/> Today</span>
                    )}
                </div>
                <button onClick={handleNext} className="p-2 hover:bg-boss-secondary/20 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                    <ChevronRight className="w-5 h-5 text-boss-muted dark:text-zinc-400" />
                </button>
            </div>

            {/* --- VIEW MODE: MONTH CALENDAR GRID --- */}
            {viewMode === 'month' && (
                <div className="bg-white dark:bg-boss-darkcard p-4 rounded-3xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 mb-6 animate-in fade-in">
                    <div className="grid grid-cols-7 mb-2 text-center text-[10px] uppercase font-bold text-boss-muted">
                        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                            <div key={i}>{d}</div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                        {/* Empty slots for start of month */}
                        {Array.from({ length: (startOfMonth(currentDate).getDay() + 6) % 7 }).map((_, i) => (
                            <div key={`empty-${i}`} className="aspect-square"></div>
                        ))}
                        
                        {monthDays.map(day => {
                            const stats = getStatsForDay(day);
                            const percent = Math.min((stats.caloriesIn / goals.calories) * 100, 100);
                            const isSelectedMonth = isSameMonth(day, currentDate);
                            const isTodayDay = isToday(day);
                            
                            // Color logic: < 80% = yellow, 80-110% = green, > 110% = red (over)
                            let colorClass = 'bg-zinc-200 dark:bg-zinc-800';
                            if (stats.caloriesIn > 0) {
                                if (percent < 80) colorClass = 'bg-yellow-400';
                                else if (percent <= 110) colorClass = 'bg-green-500';
                                else colorClass = 'bg-red-400';
                            }

                            return (
                                <button 
                                    key={day.toISOString()}
                                    onClick={() => handleMonthDayClick(day)}
                                    className={`aspect-square rounded-xl flex flex-col items-center justify-center relative hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors ${!isSelectedMonth ? 'opacity-30' : ''} ${isTodayDay ? 'border-2 border-boss-primary' : ''}`}
                                >
                                    <span className={`text-xs font-bold mb-1 ${isTodayDay ? 'text-boss-primary' : 'text-boss-dark dark:text-white'}`}>{format(day, 'd')}</span>
                                    {stats.caloriesIn > 0 && (
                                        <div className={`w-1.5 h-1.5 rounded-full ${colorClass}`}></div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* --- ENERGY BALANCE SECTION (All Views) --- */}
            <div className="bg-white dark:bg-boss-darkcard p-6 rounded-3xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 mb-6 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-100 dark:bg-orange-900/20 rounded-full -translate-y-16 translate-x-8 blur-3xl"></div>
                
                <div className="flex justify-between items-start mb-6 relative z-10">
                    <div className="flex items-center gap-2">
                            <div className="bg-orange-100 dark:bg-orange-900/30 p-2 rounded-full text-orange-600 dark:text-orange-400">
                            <Flame size={20} />
                            </div>
                            <h3 className="font-bold text-lg text-boss-dark dark:text-white">
                                {viewMode === 'day' ? t.today : t.overview}
                            </h3>
                    </div>
                    {viewMode === 'day' && (
                        <button onClick={openStatsModal} className="text-xs bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 rounded-lg font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
                            {t.updateStats}
                        </button>
                    )}
                </div>

                {viewMode === 'day' ? (
                    // --- DAY VIEW: Editable Stats ---
                    <>
                        <div className="grid grid-cols-2 gap-8 relative z-10 mb-6">
                            <div className="flex flex-col items-center">
                                <span className="text-3xl font-black text-boss-dark dark:text-white">{currentStat.caloriesIn || 0}</span>
                                <span className="text-xs font-bold text-boss-muted uppercase tracking-wider">{t.kcalIn}</span>
                            </div>
                            <div className="flex flex-col items-center border-l border-zinc-100 dark:border-zinc-800">
                                <span className="text-3xl font-black text-orange-500">{currentStat.caloriesBurned || 0}</span>
                                <span className="text-xs font-bold text-boss-muted uppercase tracking-wider">{t.kcalOut}</span>
                            </div>
                        </div>

                        <div className="bg-zinc-50 dark:bg-zinc-900/50 rounded-xl p-4 relative z-10 mb-4">
                            <div className="flex justify-between text-sm font-medium mb-2">
                                <span className="text-boss-dark dark:text-zinc-300">{t.remaining}</span>
                                <span className={`font-bold ${remainingCalories < 0 ? 'text-red-500' : 'text-green-500'}`}>
                                    {remainingCalories} kcal
                                </span>
                            </div>
                            <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                                <div 
                                    className={`h-full rounded-full transition-all duration-500 ${remainingCalories < 0 ? 'bg-red-500' : 'bg-green-500'}`}
                                    style={{ width: `${Math.min((currentStat.caloriesIn / (goals.calories + currentStat.caloriesBurned)) * 100, 100)}%` }}
                                ></div>
                            </div>
                            <div className="flex justify-between items-center mt-2">
                                <span className="text-[10px] text-boss-muted uppercase font-bold">0</span>
                                <button 
                                    onClick={openGoalModal}
                                    className="flex items-center gap-1 text-[10px] text-boss-muted uppercase font-bold hover:text-boss-primary transition-colors bg-white dark:bg-zinc-800 px-2 py-0.5 rounded-full border border-zinc-100 dark:border-zinc-700"
                                >
                                    <Settings size={10} />
                                    Goal: {goals.calories + currentStat.caloriesBurned}
                                </button>
                            </div>
                        </div>

                        {/* Macros Progress */}
                        <div className="grid grid-cols-3 gap-3 relative z-10">
                            {/* Protein (Leaf/Plant Based) */}
                            <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded-xl">
                                <div className="flex items-center gap-1 mb-1">
                                    <Leaf size={12} className="text-green-600 dark:text-green-400" />
                                    <span className="text-[10px] font-bold text-green-700 dark:text-green-300 uppercase">{t.protein}</span>
                                </div>
                                <div className="text-sm font-bold text-boss-dark dark:text-white mb-1">{currentStat.protein || 0}<span className="text-[10px] font-normal text-boss-muted">/{goals.protein}g</span></div>
                                <div className="w-full h-1.5 bg-green-200 dark:bg-green-800/50 rounded-full overflow-hidden">
                                    <div className="h-full bg-green-500 rounded-full" style={{ width: `${Math.min(((currentStat.protein || 0) / goals.protein) * 100, 100)}%` }}></div>
                                </div>
                            </div>
                            {/* Carbs */}
                            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-2 rounded-xl">
                                <div className="flex items-center gap-1 mb-1">
                                    <Wheat size={12} className="text-yellow-600" />
                                    <span className="text-[10px] font-bold text-yellow-700 dark:text-yellow-300 uppercase">{t.carbs}</span>
                                </div>
                                <div className="text-sm font-bold text-boss-dark dark:text-white mb-1">{currentStat.carbs || 0}<span className="text-[10px] font-normal text-boss-muted">/{goals.carbs}g</span></div>
                                <div className="w-full h-1.5 bg-yellow-200 dark:bg-yellow-800/50 rounded-full overflow-hidden">
                                    <div className="h-full bg-yellow-500 rounded-full" style={{ width: `${Math.min(((currentStat.carbs || 0) / goals.carbs) * 100, 100)}%` }}></div>
                                </div>
                            </div>
                            {/* Fat */}
                            <div className="bg-red-50 dark:bg-red-900/20 p-2 rounded-xl">
                                <div className="flex items-center gap-1 mb-1">
                                    <Cookie size={12} className="text-red-500" />
                                    <span className="text-[10px] font-bold text-red-700 dark:text-red-300 uppercase">{t.fat}</span>
                                </div>
                                <div className="text-sm font-bold text-boss-dark dark:text-white mb-1">{currentStat.fats || 0}<span className="text-[10px] font-normal text-boss-muted">/{goals.fats}g</span></div>
                                <div className="w-full h-1.5 bg-red-200 dark:bg-red-800/50 rounded-full overflow-hidden">
                                    <div className="h-full bg-red-500 rounded-full" style={{ width: `${Math.min(((currentStat.fats || 0) / goals.fats) * 100, 100)}%` }}></div>
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    // --- WEEK/MONTH VIEW: Read-Only Charts ---
                    aggregateData && (
                        <div className="relative z-10 animate-in fade-in">
                            
                            {/* Toggle Avg/Total */}
                            <div className="flex justify-center mb-4">
                                <div className="flex bg-zinc-100 dark:bg-zinc-800/50 p-1 rounded-lg">
                                    <button 
                                        onClick={() => setStatsViewMode('avg')}
                                        className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-all ${statsViewMode === 'avg' ? 'bg-white dark:bg-zinc-700 shadow text-boss-primary' : 'text-boss-muted'}`}
                                    >
                                        {t.average}
                                    </button>
                                    <button 
                                        onClick={() => setStatsViewMode('total')}
                                        className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-all ${statsViewMode === 'total' ? 'bg-white dark:bg-zinc-700 shadow text-boss-primary' : 'text-boss-muted'}`}
                                    >
                                        {t.total}
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-8 mb-6">
                                <div className="flex flex-col items-center">
                                    <span className="text-3xl font-black text-boss-dark dark:text-white">
                                        {statsViewMode === 'avg' ? aggregateData.avgs.caloriesIn : aggregateData.totals.caloriesIn}
                                    </span>
                                    <span className="text-xs font-bold text-boss-muted uppercase tracking-wider">
                                        {statsViewMode === 'avg' ? `Avg ${t.kcalIn}` : `Total ${t.kcalIn}`}
                                    </span>
                                </div>
                                <div className="flex flex-col items-center border-l border-zinc-100 dark:border-zinc-800">
                                    <span className="text-3xl font-black text-orange-500">
                                        {statsViewMode === 'avg' ? aggregateData.avgs.caloriesBurned : aggregateData.totals.caloriesBurned}
                                    </span>
                                    <span className="text-xs font-bold text-boss-muted uppercase tracking-wider">
                                        {statsViewMode === 'avg' ? `Avg ${t.kcalOut}` : `Total ${t.kcalOut}`}
                                    </span>
                                </div>
                            </div>

                            {/* Chart */}
                            <div className="h-40 w-full mb-6">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={aggregateData.data}>
                                        <XAxis 
                                            dataKey="dayLabel" 
                                            axisLine={false} 
                                            tickLine={false} 
                                            tick={{fontSize: 10, fill: '#64748B'}} 
                                            interval={viewMode === 'month' ? 3 : 0}
                                        />
                                        <ReferenceLine y={goals.calories} stroke="#2563EB" strokeDasharray="3 3" />
                                        <Tooltip 
                                            cursor={{fill: 'transparent'}}
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                            labelStyle={{ color: '#64748B', fontWeight: 'bold' }}
                                        />
                                        <Bar dataKey="caloriesIn" radius={[4, 4, 0, 0]}>
                                            {aggregateData.data.map((entry, index) => (
                                                <Cell 
                                                    key={`cell-${index}`} 
                                                    fill={entry.caloriesIn > goals.calories ? '#EF4444' : (entry.caloriesIn === 0 ? '#F1F5F9' : '#22C55E')} 
                                                />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Macro Averages/Totals */}
                            <div className="grid grid-cols-3 gap-2">
                                <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded-xl flex flex-col items-center">
                                    <Leaf size={12} className="text-green-600 mb-1" />
                                    <span className="text-xs font-bold text-boss-dark dark:text-white">
                                        {statsViewMode === 'avg' ? aggregateData.avgs.protein : aggregateData.totals.protein}g
                                    </span>
                                    <span className="text-[10px] text-green-600/70 dark:text-green-400 uppercase">
                                        {statsViewMode === 'avg' ? 'Avg' : 'Total'} P
                                    </span>
                                </div>
                                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-2 rounded-xl flex flex-col items-center">
                                    <Wheat size={12} className="text-yellow-600 mb-1" />
                                    <span className="text-xs font-bold text-boss-dark dark:text-white">
                                        {statsViewMode === 'avg' ? aggregateData.avgs.carbs : aggregateData.totals.carbs}g
                                    </span>
                                    <span className="text-[10px] text-yellow-600/70 dark:text-yellow-400 uppercase">
                                        {statsViewMode === 'avg' ? 'Avg' : 'Total'} C
                                    </span>
                                </div>
                                <div className="bg-red-50 dark:bg-red-900/20 p-2 rounded-xl flex flex-col items-center">
                                    <Cookie size={12} className="text-red-500 mb-1" />
                                    <span className="text-xs font-bold text-boss-dark dark:text-white">
                                        {statsViewMode === 'avg' ? aggregateData.avgs.fats : aggregateData.totals.fats}g
                                    </span>
                                    <span className="text-[10px] text-red-500/70 dark:text-red-400 uppercase">
                                        {statsViewMode === 'avg' ? 'Avg' : 'Total'} F
                                    </span>
                                </div>
                            </div>
                        </div>
                    )
                )}
            </div>

            {/* --- MEAL PLAN SECTION --- */}
            {viewMode !== 'month' && (
                <div className="bg-white dark:bg-boss-darkcard p-6 rounded-3xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 mb-6">
                    <div className="flex items-center gap-2 mb-6">
                        <div className="bg-lime-100 dark:bg-lime-900/30 p-2 rounded-full text-lime-600 dark:text-lime-400">
                           <Utensils size={20} />
                        </div>
                        <h3 className="font-bold text-lg text-boss-dark dark:text-white">{t.mealPrep}</h3>
                    </div>

                    <div className="space-y-4">
                        {weekDays.map(day => {
                            const dateStr = format(day, 'yyyy-MM-dd');
                            const isCurrentDay = isSameDay(day, currentDate);
                            const dayStats = getStatsForDay(day);
                            
                            // In Day view, only show the current selected day.
                            if (viewMode === 'day' && !isCurrentDay) return null;

                            // In Week view, handle expansion logic.
                            const isExpanded = viewMode === 'day' || expandedDays[dateStr];
                            const prep = getPrepForDay(day);
                            
                            return (
                                <div key={dateStr} className={`rounded-2xl transition-all ${viewMode === 'week' ? 'bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-100 dark:border-zinc-800' : ''}`}>
                                    
                                    {/* Week View Header (Combined Info) */}
                                    {viewMode === 'week' && (
                                         <button 
                                            onClick={() => toggleDayExpansion(dateStr)}
                                            className={`w-full p-4 rounded-2xl transition-colors ${isExpanded ? 'bg-white dark:bg-zinc-800 shadow-sm mb-2' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/50'}`}
                                         >
                                            <div className="flex justify-between items-center mb-2">
                                                <h4 className={`text-sm font-bold flex items-center gap-2 ${isCurrentDay ? 'text-boss-primary' : 'text-boss-dark dark:text-white'}`}>
                                                    {format(day, 'EEEE', { locale })} 
                                                    <span className="font-normal text-boss-muted">{format(day, 'd. MMM')}</span>
                                                    {isCurrentDay && <span className="text-[10px] bg-boss-primary/10 text-boss-primary px-1.5 py-0.5 rounded">Today</span>}
                                                </h4>
                                                <div className="text-zinc-400">
                                                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                                </div>
                                            </div>
                                            
                                            {/* Condensed Stats Summary in Header */}
                                            <div className="flex items-center gap-3 text-xs text-boss-muted">
                                                <span className="flex items-center gap-1 font-medium text-boss-dark dark:text-zinc-300">
                                                    <Flame size={12} className="text-orange-500" /> {dayStats.caloriesIn} kcal
                                                </span>
                                                <span className="w-px h-3 bg-zinc-300 dark:bg-zinc-700"></span>
                                                <span>P: {dayStats.protein || 0}</span>
                                                <span>C: {dayStats.carbs || 0}</span>
                                                <span>F: {dayStats.fats || 0}</span>
                                            </div>
                                         </button>
                                    )}

                                    {/* Content Area */}
                                    {(viewMode === 'day' || isExpanded) && (
                                        <div className={`space-y-3 ${viewMode === 'week' ? 'px-4 pb-4' : ''} animate-in slide-in-from-top-2 duration-200`}>
                                            {/* Breakfast */}
                                            <div className="flex gap-3 items-start">
                                                <div className="mt-2.5 w-2 h-2 rounded-full bg-orange-400 shadow-sm flex-shrink-0"></div>
                                                <div className="flex-1">
                                                    <label className="text-[10px] font-bold text-boss-muted uppercase mb-1 block">{t.breakfast}</label>
                                                    <AutoTextarea
                                                        value={prep.breakfast || ''}
                                                        onChange={(e) => handleUpdatePrep(day, 'breakfast', e.target.value)}
                                                        placeholder={t.prepPlaceholder}
                                                        className="w-full bg-orange-50/50 dark:bg-zinc-800/50 rounded-lg p-2.5 text-sm text-boss-dark dark:text-zinc-200 border border-transparent focus:border-orange-300 focus:bg-white dark:focus:bg-zinc-800 focus:ring-0 resize-none transition-all placeholder-zinc-300 dark:placeholder-zinc-600 min-h-[42px]"
                                                    />
                                                </div>
                                            </div>

                                            {/* Lunch */}
                                            <div className="flex gap-3 items-start">
                                                <div className="mt-2.5 w-2 h-2 rounded-full bg-green-500 shadow-sm flex-shrink-0"></div>
                                                <div className="flex-1">
                                                    <label className="text-[10px] font-bold text-boss-muted uppercase mb-1 block">{t.lunch}</label>
                                                    <AutoTextarea
                                                        value={prep.lunch || ''}
                                                        onChange={(e) => handleUpdatePrep(day, 'lunch', e.target.value)}
                                                        placeholder={t.prepPlaceholder}
                                                        className="w-full bg-green-50/50 dark:bg-zinc-800/50 rounded-lg p-2.5 text-sm text-boss-dark dark:text-zinc-200 border border-transparent focus:border-green-300 focus:bg-white dark:focus:bg-zinc-800 focus:ring-0 resize-none transition-all placeholder-zinc-300 dark:placeholder-zinc-600 min-h-[42px]"
                                                    />
                                                </div>
                                            </div>

                                            {/* Dinner */}
                                            <div className="flex gap-3 items-start">
                                                <div className="mt-2.5 w-2 h-2 rounded-full bg-indigo-500 shadow-sm flex-shrink-0"></div>
                                                <div className="flex-1">
                                                    <label className="text-[10px] font-bold text-boss-muted uppercase mb-1 block">{t.dinner}</label>
                                                    <AutoTextarea
                                                        value={prep.dinner || ''}
                                                        onChange={(e) => handleUpdatePrep(day, 'dinner', e.target.value)}
                                                        placeholder={t.prepPlaceholder}
                                                        className="w-full bg-indigo-50/50 dark:bg-zinc-800/50 rounded-lg p-2.5 text-sm text-boss-dark dark:text-zinc-200 border border-transparent focus:border-indigo-300 focus:bg-white dark:focus:bg-zinc-800 focus:ring-0 resize-none transition-all placeholder-zinc-300 dark:placeholder-zinc-600 min-h-[42px]"
                                                    />
                                                </div>
                                            </div>

                                            {/* Snack */}
                                            <div className="flex gap-3 items-start">
                                                <div className="mt-2.5 w-2 h-2 rounded-full bg-pink-400 shadow-sm flex-shrink-0"></div>
                                                <div className="flex-1">
                                                    <label className="text-[10px] font-bold text-boss-muted uppercase mb-1 block">{t.snack}</label>
                                                    <AutoTextarea
                                                        value={prep.snack || ''}
                                                        onChange={(e) => handleUpdatePrep(day, 'snack', e.target.value)}
                                                        placeholder={t.prepPlaceholder}
                                                        className="w-full bg-pink-50/50 dark:bg-zinc-800/50 rounded-lg p-2.5 text-sm text-boss-dark dark:text-zinc-200 border border-transparent focus:border-pink-300 focus:bg-white dark:focus:bg-zinc-800 focus:ring-0 resize-none transition-all placeholder-zinc-300 dark:placeholder-zinc-600 min-h-[42px]"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* --- HYDRATION SECTION (Moved Below Meal Plan) --- */}
            {viewMode === 'day' && (
                <div className="bg-white dark:bg-boss-darkcard p-5 rounded-3xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 mb-6 animate-in slide-in-from-bottom-2 duration-300">
                     <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center bg-cyan-50 dark:bg-cyan-900/20 text-cyan-500">
                            <GlassWater size={20} />
                        </div>
                        <div>
                            <h3 className="font-bold text-base text-boss-dark dark:text-white">{t.hydration}</h3>
                            <p className="text-xs text-boss-muted">{currentWaterMeals.length} {t.glasses}</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {currentWaterMeals.map(meal => (
                            <button 
                                key={meal.id} 
                                onClick={(e) => removeWater(e, meal.id)}
                                className="p-2.5 rounded-xl bg-cyan-50 dark:bg-cyan-900/20 text-cyan-500 hover:bg-red-50 hover:text-red-500 transition-colors animate-in zoom-in duration-200"
                            >
                                <GlassWater size={20} className="fill-current" />
                            </button>
                        ))}
                        <button 
                            onClick={addWater}
                            className="p-2.5 rounded-xl border-2 border-dashed border-zinc-200 dark:border-zinc-700 text-zinc-300 hover:border-cyan-300 hover:text-cyan-400 transition-all"
                        >
                            <Plus size={20} />
                        </button>
                    </div>
                </div>
            )}

            {/* --- SHOPPING LIST ENTRY --- */}
            <div 
                 onClick={() => setShowShoppingList(true)}
                 className="bg-indigo-50 dark:bg-indigo-900/10 p-5 rounded-3xl shadow-sm border border-indigo-100 dark:border-indigo-900/30 flex justify-between items-center cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-900/20 transition-all group"
            >
                 <div className="flex items-center gap-4">
                     <div className="w-12 h-12 rounded-full flex items-center justify-center bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400">
                         <ShoppingCart size={24} />
                     </div>
                     <div>
                         <h3 className="font-bold text-lg text-boss-dark dark:text-white">{t.shoppingList}</h3>
                         <p className="text-xs text-boss-muted">{shoppingList.filter(i => !i.completed).length} items</p>
                     </div>
                 </div>
                 <div className="flex items-center">
                     <ChevronRight size={20} className="text-indigo-300 dark:text-indigo-700 group-hover:translate-x-1 transition-transform" />
                 </div>
            </div>

        </>
      )}

      {/* --- SHOPPING LIST VIEW --- */}
      {showShoppingList && (
          <div className="animate-in slide-in-from-right duration-300 space-y-6">
              <div className="flex items-center space-x-2">
                  <input 
                      type="text" 
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddShoppingItem()}
                      placeholder={t.addItem + "..."}
                      className="flex-1 p-4 rounded-2xl bg-white dark:bg-boss-darkcard border border-zinc-100 dark:border-zinc-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-boss-primary dark:text-white"
                  />
                  <button 
                      onClick={handleAddShoppingItem}
                      disabled={!newItemName.trim()}
                      className="p-4 bg-boss-primary text-white rounded-2xl shadow-lg shadow-boss-primary/20 dark:shadow-none hover:scale-105 transition-transform disabled:opacity-50"
                  >
                      <Plus size={24} />
                  </button>
              </div>

              <div className="space-y-2">
                  {shoppingList.length === 0 ? (
                      <div className="text-center py-12 text-boss-muted flex flex-col items-center">
                          <ShoppingCart size={48} className="mb-4 opacity-20" />
                          <p>{t.noItems}</p>
                      </div>
                  ) : (
                      <>
                          {shoppingList.filter(i => !i.completed).map(item => (
                              <div key={item.id} className="flex items-center justify-between p-4 bg-white dark:bg-boss-darkcard rounded-2xl shadow-sm border border-zinc-100 dark:border-zinc-800">
                                  <div className="flex items-center space-x-3 flex-1 cursor-pointer" onClick={() => toggleShoppingItem(item.id)}>
                                      <div className="w-6 h-6 rounded-full border-2 border-zinc-300 dark:border-zinc-600"></div>
                                      <span className="font-medium text-boss-dark dark:text-white">{item.name}</span>
                                  </div>
                                  <button onClick={() => deleteShoppingItem(item.id)} className="text-zinc-300 hover:text-red-500"><Trash2 size={18} /></button>
                              </div>
                          ))}
                           {shoppingList.filter(i => i.completed).length > 0 && (
                              <div className="pt-4 opacity-60">
                                  <h4 className="text-xs font-bold text-boss-muted uppercase mb-2">Completed</h4>
                                  <div className="space-y-2">
                                      {shoppingList.filter(i => i.completed).map(item => (
                                          <div key={item.id} className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl">
                                              <div className="flex items-center space-x-3 flex-1 cursor-pointer" onClick={() => toggleShoppingItem(item.id)}>
                                                  <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center"><Check size={14} className="text-white"/></div>
                                                  <span className="font-medium text-zinc-500 line-through">{item.name}</span>
                                              </div>
                                              <button onClick={() => deleteShoppingItem(item.id)} className="text-zinc-300 hover:text-red-500"><Trash2 size={16} /></button>
                                          </div>
                                      ))}
                                  </div>
                              </div>
                          )}
                      </>
                  )}
              </div>
          </div>
      )}

      {/* --- MODALS --- */}
      
      {/* Daily Stats Log Modal */}
      {isEditingStats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white dark:bg-boss-darkcard w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 overflow-y-auto max-h-[90vh]">
                 <div className="flex justify-between items-center mb-6">
                     <h3 className="font-bold text-xl text-boss-dark dark:text-white">{t.updateStats}</h3>
                     <button onClick={() => setIsEditingStats(false)}><X className="text-zinc-400" /></button>
                 </div>
                 
                 <div className="space-y-4">
                     <div className="grid grid-cols-2 gap-4">
                        <div>
                             <label className="text-xs font-bold text-boss-muted uppercase">{t.kcalIn}</label>
                             <input 
                                type="number" 
                                value={statsForm.caloriesIn}
                                onChange={e => setStatsForm({...statsForm, caloriesIn: e.target.value})}
                                className="w-full p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl text-xl font-bold text-boss-dark dark:text-white mt-1"
                                placeholder="0"
                                autoFocus
                             />
                        </div>
                        <div>
                             <label className="text-xs font-bold text-boss-muted uppercase">{t.kcalOut}</label>
                             <input 
                                type="number" 
                                value={statsForm.caloriesBurned}
                                onChange={e => setStatsForm({...statsForm, caloriesBurned: e.target.value})}
                                className="w-full p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl text-xl font-bold text-orange-500 mt-1"
                                placeholder="0"
                             />
                        </div>
                     </div>

                     <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                        <label className="text-xs font-bold text-boss-muted uppercase mb-2 block">{t.macros}</label>
                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className="text-[10px] font-bold text-green-500 uppercase">{t.protein} (g)</label>
                                <input 
                                    type="number"
                                    value={statsForm.protein}
                                    onChange={e => setStatsForm({...statsForm, protein: e.target.value})}
                                    className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm dark:text-white mt-1"
                                    placeholder="0"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-yellow-600 uppercase">{t.carbs} (g)</label>
                                <input 
                                    type="number"
                                    value={statsForm.carbs}
                                    onChange={e => setStatsForm({...statsForm, carbs: e.target.value})}
                                    className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm dark:text-white mt-1"
                                    placeholder="0"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-red-500 uppercase">{t.fat} (g)</label>
                                <input 
                                    type="number"
                                    value={statsForm.fats}
                                    onChange={e => setStatsForm({...statsForm, fats: e.target.value})}
                                    className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm dark:text-white mt-1"
                                    placeholder="0"
                                />
                            </div>
                        </div>
                     </div>

                     <button 
                        onClick={handleSaveStats}
                        className="w-full py-4 bg-boss-primary text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-boss-primary/20"
                     >
                         <Save size={20} />
                         {t.save}
                     </button>
                 </div>
            </div>
        </div>
      )}

      {/* Goal Setting Modal */}
      {isEditingGoal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
             <div className="bg-white dark:bg-boss-darkcard w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4">
                 <div className="flex justify-between items-center mb-6">
                     <h3 className="font-bold text-xl text-boss-dark dark:text-white">{t.editGoal}</h3>
                     <button onClick={() => setIsEditingGoal(false)}><X className="text-zinc-400" /></button>
                 </div>

                 <div className="space-y-4">
                     <div>
                         <label className="text-xs font-bold text-boss-muted uppercase">{t.dailyGoal} (kcal)</label>
                         <input 
                            type="number" 
                            value={goalForm.calories}
                            onChange={e => setGoalForm({...goalForm, calories: e.target.value})}
                            className="w-full p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl text-2xl font-bold text-boss-primary mt-1"
                            placeholder="2000"
                         />
                     </div>
                     
                     {/* Optional Macros */}
                     <div className="grid grid-cols-3 gap-3">
                         <div>
                            <label className="text-[10px] font-bold text-boss-muted uppercase">Protein</label>
                            <input 
                                type="number" 
                                value={goalForm.protein}
                                onChange={e => setGoalForm({...goalForm, protein: e.target.value})}
                                className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm dark:text-white"
                            />
                         </div>
                         <div>
                            <label className="text-[10px] font-bold text-boss-muted uppercase">Carbs</label>
                            <input 
                                type="number" 
                                value={goalForm.carbs}
                                onChange={e => setGoalForm({...goalForm, carbs: e.target.value})}
                                className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm dark:text-white"
                            />
                         </div>
                         <div>
                            <label className="text-[10px] font-bold text-boss-muted uppercase">Fat</label>
                            <input 
                                type="number" 
                                value={goalForm.fats}
                                onChange={e => setGoalForm({...goalForm, fats: e.target.value})}
                                className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm dark:text-white"
                            />
                         </div>
                     </div>

                     <button 
                        onClick={handleSaveGoal}
                        className="w-full py-4 bg-boss-secondary text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-boss-secondary/20"
                     >
                         <Save size={20} />
                         {t.save}
                     </button>
                 </div>
             </div>
          </div>
      )}

    </div>
  );
};

export default Nutrition;