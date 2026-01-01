import React, { useState, useEffect, useRef } from 'react';
import { format, addDays, addWeeks, addMonths, isSameDay, startOfWeek, endOfWeek, eachDayOfInterval, isToday, isYesterday, isTomorrow, startOfMonth, endOfMonth, isSameMonth } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Plus, ChevronRight, Trash2, ChevronLeft, RotateCcw, GlassWater, ShoppingCart, Check, Utensils, ChevronDown, ChevronUp } from 'lucide-react';
import { Meal, ShoppingItem, DailyStats, MealPrep, NutritionGoals } from '../types';

// --- Internal Helper Component for Auto-Resizing Textarea ---
interface AutoTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
}

const AutoTextarea: React.FC<AutoTextareaProps> = ({ value, className, ...props }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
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
  meals: Meal[]; 
  onUpdateMeals: (meals: Meal[]) => void;
  
  dailyStats: DailyStats[];
  onUpdateDailyStats: (stats: DailyStats[]) => void;
  
  mealPreps: MealPrep[];
  onUpdateMealPreps: (preps: MealPrep[]) => void;

  lang: 'en' | 'de';
  shoppingList: ShoppingItem[];
  onUpdateShoppingList: (items: ShoppingItem[]) => void;
  goals: NutritionGoals;
  onUpdateGoals: (goals: NutritionGoals) => void;
}

type ViewMode = 'day' | 'week' | 'month';

const Nutrition: React.FC<NutritionProps> = ({ 
    meals, onUpdateMeals, 
    mealPreps, onUpdateMealPreps,
    shoppingList, onUpdateShoppingList, 
    lang 
}) => {
  
  // Date & View State
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('day');
  
  // Collapsible State for Week View
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  // UI State
  const [showShoppingList, setShowShoppingList] = useState(false);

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
      overview: "Overview",
      shoppingList: "Shopping List",
      hydration: "Hydration",
      mealPrep: "Meal Plan",
      tabs: { day: "Day", week: "Week", month: "Month" },
      addItem: "Add item",
      noItems: "Your list is empty.",
      glasses: "glasses",
      prepPlaceholder: "Plan your meal...",
      breakfast: "Breakfast",
      lunch: "Lunch",
      dinner: "Dinner",
      snack: "Snacks",
      completed: "Completed"
    },
    de: {
      title: "Ernährung",
      overview: "Übersicht",
      shoppingList: "Einkaufsliste",
      hydration: "Wasser",
      mealPrep: "Speiseplan",
      tabs: { day: "Tag", week: "Woche", month: "Monat" },
      addItem: "Hinzufügen",
      noItems: "Liste ist leer.",
      glasses: "Gläser",
      prepPlaceholder: "Plan eingeben...",
      breakfast: "Frühstück",
      lunch: "Mittagessen",
      dinner: "Abendessen",
      snack: "Snacks",
      completed: "Erledigt"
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
  
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getPrepForDay = (date: Date) => {
      const dateStr = format(date, 'yyyy-MM-dd');
      return mealPreps.find(p => p.date === dateStr) || { id: '', date: dateStr };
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
                        {Array.from({ length: (startOfMonth(currentDate).getDay() + 6) % 7 }).map((_, i) => (
                            <div key={`empty-${i}`} className="aspect-square"></div>
                        ))}
                        
                        {monthDays.map(day => {
                            const isSelectedMonth = isSameMonth(day, currentDate);
                            const isTodayDay = isToday(day);
                            
                            return (
                                <button 
                                    key={day.toISOString()}
                                    onClick={() => handleMonthDayClick(day)}
                                    className={`aspect-square rounded-xl flex flex-col items-center justify-center relative hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors ${!isSelectedMonth ? 'opacity-30' : ''} ${isTodayDay ? 'border-2 border-boss-primary' : ''}`}
                                >
                                    <span className={`text-xs font-bold mb-1 ${isTodayDay ? 'text-boss-primary' : 'text-boss-dark dark:text-white'}`}>{format(day, 'd')}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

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
                            
                            if (viewMode === 'day' && !isCurrentDay) return null;

                            const isExpanded = viewMode === 'day' || expandedDays[dateStr];
                            const prep = getPrepForDay(day);
                            
                            return (
                                <div key={dateStr} className={`rounded-2xl transition-all ${viewMode === 'week' ? 'bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-100 dark:border-zinc-800' : ''}`}>
                                    
                                    {viewMode === 'week' && (
                                         <button 
                                            onClick={() => toggleDayExpansion(dateStr)}
                                            className={`w-full p-4 rounded-2xl transition-colors ${isExpanded ? 'bg-white dark:bg-zinc-800 shadow-sm mb-2' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/50'}`}
                                         >
                                            <div className="flex justify-between items-center">
                                                <h4 className={`text-sm font-bold flex items-center gap-2 ${isCurrentDay ? 'text-boss-primary' : 'text-boss-dark dark:text-white'}`}>
                                                    {format(day, 'EEEE', { locale })} 
                                                    <span className="font-normal text-boss-muted">{format(day, 'd. MMM')}</span>
                                                    {isCurrentDay && <span className="text-[10px] bg-boss-primary/10 text-boss-primary px-1.5 py-0.5 rounded">Today</span>}
                                                </h4>
                                                <div className="text-zinc-400">
                                                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                                </div>
                                            </div>
                                         </button>
                                    )}

                                    {(viewMode === 'day' || isExpanded) && (
                                        <div className={`space-y-3 ${viewMode === 'week' ? 'px-4 pb-4' : ''} animate-in slide-in-from-top-2 duration-200`}>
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

            {/* --- HYDRATION SECTION --- */}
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
    </div>
  );
};

export default Nutrition;