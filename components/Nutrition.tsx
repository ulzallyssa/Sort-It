import React, { useState } from 'react';
import { format, addDays, addWeeks, addMonths, isSameDay, isSameMonth, isSameWeek, isWithinInterval, getDaysInMonth, isToday, isYesterday, isTomorrow } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Camera, Loader2, CheckCircle, Sparkles, Keyboard, Bot, Plus, Pencil, Save, X, Coffee, Utensils, Moon, Apple, ChevronRight, Trash2, ChevronLeft, RotateCcw, GlassWater, ShoppingCart, Check, AlertCircle } from 'lucide-react';
import { Meal, NutritionGoals, MealCategory, ShoppingItem } from '../types';
import { analyzeMeal } from '../services/geminiService';

// Helpers to replace potentially missing date-fns exports
const getStartOfWeek = (date: Date, { locale }: { locale: any }) => {
  const weekStartsOn = locale?.options?.weekStartsOn ?? 0;
  const day = date.getDay();
  const diff = (day < weekStartsOn ? 7 : 0) + day - weekStartsOn;
  const d = new Date(date);
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getEndOfWeek = (date: Date, { locale }: { locale: any }) => {
  const start = getStartOfWeek(date, { locale });
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
};

interface NutritionProps {
  meals: Meal[];
  onUpdateMeals: (meals: Meal[]) => void;
  goals: NutritionGoals;
  onUpdateGoals: (goals: NutritionGoals) => void;
  shoppingList: ShoppingItem[];
  onUpdateShoppingList: (items: ShoppingItem[]) => void;
  lang: 'en' | 'de';
}

type ViewMode = 'day' | 'week' | 'month';

const Nutrition: React.FC<NutritionProps> = ({ meals, onUpdateMeals, goals, onUpdateGoals, shoppingList, onUpdateShoppingList, lang }) => {
  
  // Date & View State
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('day');

  // View State
  const [activeSection, setActiveSection] = useState<MealCategory | null>(null);
  const [showShoppingList, setShowShoppingList] = useState(false);
  
  const [isAddingFood, setIsAddingFood] = useState(false);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);

  // Shopping List State
  const [newItemName, setNewItemName] = useState('');

  // AI Mode State
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Manual Mode State
  const [entryMode, setEntryMode] = useState<'ai' | 'manual'>('ai');
  const [manualForm, setManualForm] = useState({
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fats: ''
  });

  // Goal Editing State
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [editGoalsForm, setEditGoalsForm] = useState(goals);

  // Swipe State
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const locale = lang === 'de' ? de : enUS;

  const texts = {
    en: {
      title: "Nutrition",
      logPlaceholder: "e.g., Oatmeal with berries and almonds",
      analyze: "Analyze with AI",
      analyzing: "Thinking...",
      today: "Today's Goals",
      week: "Weekly Goals",
      month: "Monthly Goals",
      cals: "Calories",
      protein: "Protein",
      carbs: "Carbs",
      fats: "Fats",
      aiTab: "AI Scan",
      manualTab: "Manual Entry",
      manualName: "Food Name (e.g. Mayo)",
      addLog: "Add Food",
      updateLog: "Update Food",
      scanOrType: "Type description or upload photo",
      remaining: "Remaining",
      consumed: "Consumed",
      saveGoals: "Save Goals",
      editGoals: "Edit Goals",
      breakfast: "Breakfast",
      lunch: "Lunch",
      dinner: "Dinner",
      snack: "Snacks",
      back: "Back",
      emptySection: "No food logged yet.",
      add: "Add",
      addMore: "Add More",
      nutrients: "Nutrients",
      yesterday: "Yesterday",
      tomorrow: "Tomorrow",
      tabs: { day: "Day", week: "Week", month: "Month" },
      jumpToToday: "Go to Today",
      hydration: "Hydration",
      glasses: "glasses",
      shoppingList: "Shopping List",
      addItem: "Add to list",
      noItems: "Your list is empty.",
      clearChecked: "Clear checked",
      items: "items",
      aiError: "Could not analyze food. Please try again.",
    },
    de: {
      title: "Ernährung",
      logPlaceholder: "z.B. Haferbrei mit Beeren und Mandeln",
      analyze: "Mit AI analysieren",
      analyzing: "Analysiere...",
      today: "Tagesziele",
      week: "Wochenziele",
      month: "Monatsziele",
      cals: "Kalorien",
      protein: "Protein",
      carbs: "KH",
      fats: "Fett",
      aiTab: "AI Scan",
      manualTab: "Manuell",
      manualName: "Name (z.B. Mayo)",
      addLog: "Hinzufügen",
      updateLog: "Aktualisieren",
      scanOrType: "Beschreibung oder Foto",
      remaining: "Verbleibend",
      consumed: "Gegessen",
      saveGoals: "Ziele speichern",
      editGoals: "Ziele bearbeiten",
      breakfast: "Frühstück",
      lunch: "Mittagessen",
      dinner: "Abendessen",
      snack: "Snacks",
      back: "Zurück",
      emptySection: "Noch nichts eingetragen.",
      add: "Hinzufügen",
      addMore: "Mehr hinzufügen",
      nutrients: "Nährwerte",
      yesterday: "Gestern",
      tomorrow: "Morgen",
      tabs: { day: "Tag", week: "Woche", month: "Monat" },
      jumpToToday: "Zu Heute",
      hydration: "Hydration",
      glasses: "Gläser",
      shoppingList: "Einkaufsliste",
      addItem: "Hinzufügen",
      noItems: "Deine Liste ist leer.",
      clearChecked: "Erledigte löschen",
      items: "Artikel",
      aiError: "Konnte Essen nicht analysieren. Bitte erneut versuchen."
    }
  };

  const t = texts[lang];

  // --- Helpers & Navigation ---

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

  const isCurrentInterval = () => {
    const now = new Date();
    if (viewMode === 'day') return isSameDay(currentDate, now);
    if (viewMode === 'week') return isSameWeek(currentDate, now, { locale, weekStartsOn: locale?.options?.weekStartsOn ?? 0 });
    if (viewMode === 'month') return isSameMonth(currentDate, now);
    return false;
  };

  const getDateTitle = () => {
    if (viewMode === 'day') {
      if (isToday(currentDate)) return lang === 'en' ? "Today" : "Heute";
      if (isYesterday(currentDate)) return t.yesterday;
      if (isTomorrow(currentDate)) return t.tomorrow;
      return format(currentDate, 'EEEE, d. MMM', { locale });
    }
    if (viewMode === 'week') {
      const start = getStartOfWeek(currentDate, { locale });
      const end = getEndOfWeek(currentDate, { locale });
      return `${format(start, 'd. MMM')} - ${format(end, 'd. MMM')}`;
    }
    if (viewMode === 'month') {
      return format(currentDate, 'MMMM yyyy', { locale });
    }
    return '';
  };

  const getGoalTitle = () => {
    if (viewMode === 'week') return t.week;
    if (viewMode === 'month') return t.month;
    return t.today;
  };

  // Swipe Logic
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const minSwipeDistance = 50;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) handlePrev(); // User explicit request: Left = Yesterday
    if (isRightSwipe) handleNext(); // User explicit request: Right = Tomorrow
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if ((!description && !imageBase64) || !activeSection) return;
    setLoading(true);
    setAiError(null);
    try {
      const result = await analyzeMeal(description, imageBase64 || undefined);
      if (result) {
        const newMeal: Meal = {
          id: Date.now().toString(),
          name: description || 'Photo Log',
          date: currentDate,
          category: activeSection,
          calories: result.calories,
          protein: result.protein,
          carbs: result.carbs,
          fats: result.fats,
          imageUrl: imageBase64 || undefined
        };
        onUpdateMeals([...meals, newMeal]);
        setDescription('');
        setImageBase64(null);
        setIsAddingFood(false);
      } else {
        setAiError(t.aiError);
      }
    } catch (error) {
      console.error(error);
      setAiError(t.aiError);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = () => {
    if (!manualForm.name || !activeSection) return;
    
    if (editingMealId) {
      // Update existing
      const updatedMeals = meals.map(m => {
        if (m.id === editingMealId) {
          return {
            ...m,
            name: manualForm.name,
            calories: Number(manualForm.calories) || 0,
            protein: Number(manualForm.protein) || 0,
            carbs: Number(manualForm.carbs) || 0,
            fats: Number(manualForm.fats) || 0
          };
        }
        return m;
      });
      onUpdateMeals(updatedMeals);
      setEditingMealId(null);
    } else {
      // Add new
      const newMeal: Meal = {
        id: Date.now().toString(),
        name: manualForm.name,
        date: currentDate,
        category: activeSection,
        calories: Number(manualForm.calories) || 0,
        protein: Number(manualForm.protein) || 0,
        carbs: Number(manualForm.carbs) || 0,
        fats: Number(manualForm.fats) || 0
      };
      onUpdateMeals([...meals, newMeal]);
    }
    
    setManualForm({ name: '', calories: '', protein: '', carbs: '', fats: '' });
    setIsAddingFood(false);
  };

  const handleDeleteMeal = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateMeals(meals.filter(m => m.id !== id));
  };

  const startEditing = (meal: Meal) => {
    setManualForm({
      name: meal.name,
      calories: meal.calories.toString(),
      protein: meal.protein.toString(),
      carbs: meal.carbs.toString(),
      fats: meal.fats.toString()
    });
    setEntryMode('manual');
    setEditingMealId(meal.id);
    setIsAddingFood(true);
  };

  const saveGoals = () => {
    onUpdateGoals(editGoalsForm);
    setIsEditingGoals(false);
  };

  // --- Shopping List Helpers ---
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

  const clearCompletedShoppingItems = () => {
    onUpdateShoppingList(shoppingList.filter(item => !item.completed));
  };

  // --- Water Tracker Helpers ---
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

  // --- Data aggregations & Filtering ---

  const currentMeals = meals.filter(m => {
    const mealDate = new Date(m.date);
    if (viewMode === 'day') {
      return isSameDay(mealDate, currentDate);
    } else if (viewMode === 'week') {
      return isWithinInterval(mealDate, {
        start: getStartOfWeek(currentDate, { locale }),
        end: getEndOfWeek(currentDate, { locale })
      });
    } else {
      // Month
      return isSameMonth(mealDate, currentDate);
    }
  });

  // Goal Multiplier
  let goalMultiplier = 1;
  if (viewMode === 'week') goalMultiplier = 7;
  if (viewMode === 'month') goalMultiplier = getDaysInMonth(currentDate);

  const activeGoals = {
    calories: Math.round(goals.calories * goalMultiplier),
    protein: Math.round(goals.protein * goalMultiplier),
    carbs: Math.round(goals.carbs * goalMultiplier),
    fats: Math.round(goals.fats * goalMultiplier),
  };

  const totalMacros = currentMeals.reduce((acc, meal) => ({
    calories: acc.calories + meal.calories,
    protein: acc.protein + meal.protein,
    carbs: acc.carbs + meal.carbs,
    fats: acc.fats + meal.fats,
  }), { calories: 0, protein: 0, carbs: 0, fats: 0 });

  const getCategoryMeals = (cat: MealCategory) => currentMeals.filter(m => (m.category || 'snack') === cat);
  const getCategoryCalories = (cat: MealCategory) => getCategoryMeals(cat).reduce((acc, m) => acc + m.calories, 0);
  
  const getCategoryMacros = (cat: MealCategory) => {
    const catMeals = getCategoryMeals(cat);
    return catMeals.reduce((acc, m) => ({
      calories: acc.calories + m.calories,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fats: acc.fats + m.fats,
    }), { calories: 0, protein: 0, carbs: 0, fats: 0 });
  };

  // SVG Circle Calculations
  const radius = 60;
  const stroke = 10;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const calProgress = Math.min(totalMacros.calories / activeGoals.calories, 1);
  const strokeDashoffset = circumference - calProgress * circumference;
  const remainingCals = Math.max(0, Math.round(activeGoals.calories - totalMacros.calories));

  const sections: { id: MealCategory, label: string, icon: React.ElementType, color: string, bgColor: string }[] = [
    { id: 'breakfast', label: t.breakfast, icon: Coffee, color: 'text-orange-500', bgColor: 'bg-orange-50' },
    { id: 'lunch', label: t.lunch, icon: Utensils, color: 'text-yellow-600', bgColor: 'bg-yellow-50' },
    { id: 'dinner', label: t.dinner, icon: Moon, color: 'text-indigo-500', bgColor: 'bg-indigo-50' },
    { id: 'snack', label: t.snack, icon: Apple, color: 'text-green-500', bgColor: 'bg-green-50' },
  ];

  const isCurrent = isCurrentInterval();

  return (
    <div 
        className="pb-20 min-h-[80vh]"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
    >
      
      {/* Header & Navigation */}
      <div className="flex justify-between items-center mb-4">
        {!activeSection && !showShoppingList ? (
           <div className="flex items-center space-x-4 w-full">
             <h2 className="text-2xl font-bold text-boss-dark dark:text-white whitespace-nowrap">{t.title}</h2>
             {/* View Toggles */}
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
           <>
              <button onClick={() => { setActiveSection(null); setShowShoppingList(false); setIsAddingFood(false); setEditingMealId(null); }} className="flex items-center text-boss-primary font-semibold">
                  <ChevronLeft className="w-5 h-5 mr-1" />
                  {t.back}
              </button>
              <div className="flex-1 text-center font-bold text-lg text-boss-dark dark:text-white">
                 {showShoppingList ? t.shoppingList : sections.find(s => s.id === activeSection)?.label}
              </div>
              <div className="w-16 flex justify-end">
                 {/* Spacer */}
              </div>
           </>
        )}
      </div>

      {/* Date Navigator (Visible in Overview) */}
      {!activeSection && !showShoppingList && (
        <div className="flex items-center justify-between mb-6 bg-white dark:bg-zinc-900 p-2 rounded-xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800">
            <button onClick={handlePrev} className="p-2 hover:bg-boss-secondary/20 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                <ChevronLeft className="w-5 h-5 text-boss-muted dark:text-zinc-400" />
            </button>
            <div className="flex flex-col items-center cursor-pointer" onClick={() => !isCurrent && setCurrentDate(new Date())}>
                <span className="font-bold text-boss-dark dark:text-white text-lg">{getDateTitle()}</span>
                {/* Contextual Year or Jump Button */}
                {!isCurrent ? (
                    <button 
                        onClick={(e) => { e.stopPropagation(); setCurrentDate(new Date()); }} 
                        className="flex items-center text-[10px] text-boss-primary uppercase font-bold mt-0.5 hover:underline animate-in fade-in"
                    >
                        <RotateCcw size={10} className="mr-1"/>
                        {t.jumpToToday}
                    </button>
                ) : (
                    viewMode !== 'month' && <span className="text-[10px] text-boss-muted uppercase font-bold">{format(currentDate, 'yyyy')}</span>
                )}
            </div>
            <button onClick={handleNext} className="p-2 hover:bg-boss-secondary/20 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                <ChevronRight className="w-5 h-5 text-boss-muted dark:text-zinc-400" />
            </button>
        </div>
      )}

      {/* --- OVERVIEW MODE --- */}
      {!activeSection && !showShoppingList && (
        <div className="animate-in slide-in-from-left duration-300">
           
           {/* Summary Card (Rings) */}
           <div className="bg-white dark:bg-boss-darkcard border border-boss-secondary/30 dark:border-zinc-800 p-6 rounded-3xl shadow-sm mb-8 relative overflow-hidden">
                {/* Background Decoration */}
                <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-boss-secondary/20 to-transparent dark:from-boss-primary/10 rounded-full blur-3xl -translate-y-10 translate-x-10 pointer-events-none"></div>

                <div className="flex justify-between items-center mb-4 relative z-10">
                    <h3 className="font-bold text-lg text-boss-dark dark:text-white">{isEditingGoals ? t.editGoals : getGoalTitle()}</h3>
                    <button 
                        onClick={() => {
                            if (isEditingGoals) {
                                setIsEditingGoals(false);
                                setEditGoalsForm(goals); // Reset
                            } else {
                                setIsEditingGoals(true);
                                setEditGoalsForm(goals);
                            }
                        }}
                        className="p-2 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-boss-secondary/30 hover:text-boss-primary transition-colors"
                    >
                        {isEditingGoals ? <X size={16}/> : <Pencil size={16} />}
                    </button>
                </div>

                {isEditingGoals ? (
                    /* Edit Goals Form (Always edits Daily Goals base) */
                    <div className="animate-in fade-in space-y-4 relative z-10">
                         <p className="text-xs text-boss-muted text-center mb-2">Edit your <strong>daily</strong> targets.</p>
                         <div className="grid grid-cols-2 gap-4">
                            <div>
                                 <label className="block text-[10px] font-bold text-boss-muted uppercase mb-1">{t.cals}</label>
                                 <input 
                                    type="number" 
                                    value={editGoalsForm.calories} 
                                    onChange={e => setEditGoalsForm({...editGoalsForm, calories: Number(e.target.value)})}
                                    className="w-full p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-center font-bold"
                                 />
                            </div>
                            <div>
                                 <label className="block text-[10px] font-bold text-boss-muted uppercase mb-1">{t.protein} (g)</label>
                                 <input 
                                    type="number" 
                                    value={editGoalsForm.protein} 
                                    onChange={e => setEditGoalsForm({...editGoalsForm, protein: Number(e.target.value)})}
                                    className="w-full p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-center font-bold"
                                 />
                            </div>
                            <div>
                                 <label className="block text-[10px] font-bold text-boss-muted uppercase mb-1">{t.carbs} (g)</label>
                                 <input 
                                    type="number" 
                                    value={editGoalsForm.carbs} 
                                    onChange={e => setEditGoalsForm({...editGoalsForm, carbs: Number(e.target.value)})}
                                    className="w-full p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-center font-bold"
                                 />
                            </div>
                            <div>
                                 <label className="block text-[10px] font-bold text-boss-muted uppercase mb-1">{t.fats} (g)</label>
                                 <input 
                                    type="number" 
                                    value={editGoalsForm.fats} 
                                    onChange={e => setEditGoalsForm({...editGoalsForm, fats: Number(e.target.value)})}
                                    className="w-full p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-center font-bold"
                                 />
                            </div>
                         </div>
                         <button 
                            onClick={saveGoals}
                            className="w-full py-3 bg-boss-primary text-white rounded-xl font-bold flex items-center justify-center space-x-2 shadow-lg shadow-boss-primary/20 dark:shadow-none"
                         >
                            <Save size={18} />
                            <span>{t.saveGoals}</span>
                         </button>
                    </div>
                ) : (
                    /* Summary Display */
                    <div className="relative z-10 animate-in fade-in">
                        {/* Ring */}
                        <div className="flex justify-center mb-6">
                            <div className="relative w-40 h-40">
                                <svg
                                height={radius * 2}
                                width={radius * 2}
                                viewBox={`0 0 ${radius * 2} ${radius * 2}`}
                                className="transform -rotate-90 w-full h-full"
                                >
                                    <circle
                                        stroke="currentColor"
                                        strokeWidth={stroke}
                                        fill="transparent"
                                        r={normalizedRadius}
                                        cx={radius}
                                        cy={radius}
                                        className="text-zinc-100 dark:text-white/10"
                                    />
                                    <circle
                                        stroke="currentColor"
                                        strokeWidth={stroke}
                                        strokeDasharray={circumference + ' ' + circumference}
                                        style={{ strokeDashoffset, transition: 'stroke-dashoffset 1s ease-in-out' }}
                                        strokeLinecap="round"
                                        fill="transparent"
                                        r={normalizedRadius}
                                        cx={radius}
                                        cy={radius}
                                        className="text-boss-primary"
                                    />
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center text-boss-dark dark:text-white select-none pointer-events-none">
                                    <span className="text-3xl font-bold tracking-tighter leading-none">{remainingCals}</span>
                                    <span className="text-[10px] uppercase text-boss-muted font-bold tracking-wider mt-1">{t.remaining}</span>
                                </div>
                            </div>
                        </div>

                        {/* Macro Bars */}
                        <div className="grid grid-cols-3 gap-4">
                            <div className="flex flex-col space-y-1">
                                <div className="flex justify-between items-end">
                                    <span className="text-xs font-bold text-boss-muted truncate">{t.protein}</span>
                                    <span className="text-[10px] text-boss-muted whitespace-nowrap">{Math.round(totalMacros.protein)} / {activeGoals.protein}g</span>
                                </div>
                                <div className="w-full bg-zinc-100 dark:bg-white/10 rounded-full h-2 overflow-hidden">
                                    <div className="bg-blue-400 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min((totalMacros.protein / activeGoals.protein) * 100, 100)}%` }}></div>
                                </div>
                            </div>
                             <div className="flex flex-col space-y-1">
                                <div className="flex justify-between items-end">
                                    <span className="text-xs font-bold text-boss-muted truncate">{t.carbs}</span>
                                    <span className="text-[10px] text-boss-muted whitespace-nowrap">{Math.round(totalMacros.carbs)} / {activeGoals.carbs}g</span>
                                </div>
                                <div className="w-full bg-zinc-100 dark:bg-white/10 rounded-full h-2 overflow-hidden">
                                    <div className="bg-green-400 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min((totalMacros.carbs / activeGoals.carbs) * 100, 100)}%` }}></div>
                                </div>
                            </div>
                             <div className="flex flex-col space-y-1">
                                <div className="flex justify-between items-end">
                                    <span className="text-xs font-bold text-boss-muted truncate">{t.fats}</span>
                                    <span className="text-[10px] text-boss-muted whitespace-nowrap">{Math.round(totalMacros.fats)} / {activeGoals.fats}g</span>
                                </div>
                                <div className="w-full bg-zinc-100 dark:bg-white/10 rounded-full h-2 overflow-hidden">
                                    <div className="bg-yellow-400 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min((totalMacros.fats / activeGoals.fats) * 100, 100)}%` }}></div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
           </div>

           {/* Categories List */}
           <div className="space-y-4">
             {sections.map(section => {
               const catMeals = getCategoryMeals(section.id);
               const catCals = getCategoryCalories(section.id);
               const Icon = section.icon;
               
               return (
                 <div 
                   key={section.id} 
                   onClick={() => setActiveSection(section.id)}
                   className="bg-white dark:bg-boss-darkcard p-5 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 flex justify-between items-center cursor-pointer hover:bg-boss-secondary/10 dark:hover:bg-zinc-800/50 transition-all group"
                 >
                    <div className="flex items-center gap-4">
                       <div className={`w-12 h-12 rounded-full flex items-center justify-center bg-zinc-50 dark:bg-zinc-800 ${section.color}`}>
                          <Icon size={24} />
                       </div>
                       <div>
                          <h3 className="font-bold text-lg text-boss-dark dark:text-white">{section.label}</h3>
                          <p className="text-xs text-boss-muted">{catCals} kcal • {catMeals.length} items</p>
                       </div>
                    </div>
                    <div className="flex items-center">
                       <button className="w-8 h-8 rounded-full bg-boss-primary text-white flex items-center justify-center shadow-md shadow-boss-primary/20 dark:shadow-none group-hover:scale-110 transition-transform">
                          <Plus size={18} />
                       </button>
                    </div>
                 </div>
               );
             })}

             {/* Water Tracker */}
             {viewMode === 'day' && (
                <div className="bg-white dark:bg-boss-darkcard p-5 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 flex flex-col gap-3 animate-in slide-in-from-bottom-4 duration-300">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full flex items-center justify-center bg-cyan-50 dark:bg-cyan-900/20 text-cyan-500">
                            <GlassWater size={24} />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg text-boss-dark dark:text-white">{t.hydration}</h3>
                            <p className="text-xs text-boss-muted">{currentWaterMeals.length} {t.glasses} (approx. {currentWaterMeals.length * 0.25}L)</p>
                        </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-3 mt-1 pl-1">
                        {currentWaterMeals.map(meal => (
                            <button 
                                key={meal.id} 
                                onClick={(e) => removeWater(e, meal.id)}
                                className="p-3 rounded-xl bg-cyan-50 dark:bg-cyan-900/20 text-cyan-500 hover:bg-red-50 hover:text-red-500 transition-colors animate-in zoom-in duration-200"
                            >
                                <GlassWater size={28} className="fill-current" />
                            </button>
                        ))}
                        
                        {/* Add Button (Empty Glass) */}
                        <button 
                            onClick={addWater}
                            className="p-3 rounded-xl border-2 border-dashed border-zinc-200 dark:border-zinc-700 text-zinc-300 hover:border-cyan-300 hover:text-cyan-400 transition-all"
                        >
                            <GlassWater size={28} />
                        </button>
                    </div>
                </div>
             )}
             
             {/* Shopping List Entry Card */}
             <div 
                 onClick={() => setShowShoppingList(true)}
                 className="bg-purple-50 dark:bg-purple-900/10 p-5 rounded-2xl shadow-sm border border-purple-100 dark:border-purple-900/30 flex justify-between items-center cursor-pointer hover:bg-purple-100 dark:hover:bg-purple-900/20 transition-all group animate-in slide-in-from-bottom-6 duration-300"
             >
                 <div className="flex items-center gap-4">
                     <div className="w-12 h-12 rounded-full flex items-center justify-center bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400">
                         <ShoppingCart size={24} />
                     </div>
                     <div>
                         <h3 className="font-bold text-lg text-boss-dark dark:text-white">{t.shoppingList}</h3>
                         <p className="text-xs text-boss-muted">{shoppingList.filter(i => !i.completed).length} {t.items}</p>
                     </div>
                 </div>
                 <div className="flex items-center">
                     <ChevronRight size={20} className="text-purple-300 dark:text-purple-700 group-hover:translate-x-1 transition-transform" />
                 </div>
             </div>

           </div>
        </div>
      )}

      {/* --- MEAL DETAIL MODE --- */}
      {activeSection && (
        <div className="animate-in slide-in-from-right duration-300 bg-white dark:bg-boss-darkbg">
            
            {/* Top Visual Area */}
            <div className="flex flex-col items-center pt-4 pb-8 bg-gradient-to-b from-boss-light/50 to-white dark:from-zinc-900 dark:to-boss-darkbg">
                 {(() => {
                     const sec = sections.find(s => s.id === activeSection);
                     const Icon = sec?.icon || Apple;
                     // Display a nice large icon/illustration for the section
                     return (
                         <div className="relative mb-4">
                             <div className={`w-32 h-32 rounded-full flex items-center justify-center ${sec?.bgColor || 'bg-gray-100'} dark:bg-zinc-800/50 shadow-inner`}>
                                <Icon size={64} className={`${sec?.color} opacity-80`} />
                             </div>
                             <button 
                                onClick={() => {
                                    setEditingMealId(null);
                                    setManualForm({ name: '', calories: '', protein: '', carbs: '', fats: '' });
                                    setEntryMode('ai');
                                    setIsAddingFood(true);
                                }}
                                className="absolute bottom-0 right-0 bg-boss-primary text-white p-2 rounded-full shadow-lg hover:scale-110 transition-transform"
                             >
                                <Camera size={18} />
                             </button>
                         </div>
                     );
                 })()}

                 {/* Macro Summary Row */}
                 {(() => {
                     const catMacros = getCategoryMacros(activeSection);
                     return (
                        <div className="flex justify-center w-full max-w-xs gap-6 text-center">
                            <div>
                                <span className="block text-xl font-black text-boss-dark dark:text-white">{Math.round(catMacros.calories)}</span>
                                <span className="text-[10px] uppercase font-bold text-boss-muted">{t.cals}</span>
                            </div>
                            <div>
                                <span className="block text-xl font-black text-boss-dark dark:text-white">{Math.round(catMacros.carbs)} <span className="text-xs font-normal text-boss-muted">g</span></span>
                                <span className="text-[10px] uppercase font-bold text-boss-muted">{t.carbs}</span>
                            </div>
                            <div>
                                <span className="block text-xl font-black text-boss-dark dark:text-white">{Math.round(catMacros.protein)} <span className="text-xs font-normal text-boss-muted">g</span></span>
                                <span className="text-[10px] uppercase font-bold text-boss-muted">{t.protein}</span>
                            </div>
                             <div>
                                <span className="block text-xl font-black text-boss-dark dark:text-white">{Math.round(catMacros.fats)} <span className="text-xs font-normal text-boss-muted">g</span></span>
                                <span className="text-[10px] uppercase font-bold text-boss-muted">{t.fats}</span>
                            </div>
                        </div>
                     );
                 })()}
            </div>

            {/* Meal Items List */}
            <div className="px-4 mb-8">
                {getCategoryMeals(activeSection).length === 0 ? (
                    <div className="text-center py-10 text-boss-muted border-t border-boss-secondary/20 dark:border-zinc-800">
                        <p>{t.emptySection}</p>
                    </div>
                ) : (
                    <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border-t border-zinc-100 dark:border-zinc-800">
                        {getCategoryMeals(activeSection).map(meal => (
                            <div 
                                key={meal.id} 
                                className="py-4 flex justify-between items-center group cursor-pointer"
                                onClick={() => startEditing(meal)}
                            >
                                <div className="flex-1 pr-4">
                                    <div className="flex justify-between">
                                        <h4 className="font-semibold text-boss-dark dark:text-white text-base mb-0.5">{meal.name}</h4>
                                        {/* If not in day mode, show date */}
                                        {viewMode !== 'day' && (
                                            <span className="text-[10px] text-boss-muted bg-boss-secondary/10 dark:bg-zinc-800 px-1.5 py-0.5 rounded">{format(new Date(meal.date), 'd. MMM')}</span>
                                        )}
                                    </div>
                                    <p className="text-xs text-boss-muted line-clamp-1">
                                        {meal.imageUrl ? 'Photo Logged • ' : ''} 
                                        {meal.protein}g Protein • {meal.carbs}g Carbs
                                    </p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="font-medium text-boss-muted text-sm">{meal.calories} kcal</span>
                                    <ChevronRight size={16} className="text-zinc-300" />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Action Button Only */}
            <div className="px-4 pb-24">
                <button 
                    onClick={() => {
                        setEditingMealId(null);
                        setManualForm({ name: '', calories: '', protein: '', carbs: '', fats: '' });
                        setEntryMode('ai');
                        setIsAddingFood(true);
                    }}
                    className="w-full mt-6 py-4 bg-boss-primary text-white rounded-2xl font-bold text-lg shadow-lg shadow-boss-primary/20 dark:shadow-none hover:scale-[1.02] transition-transform flex items-center justify-center"
                >
                    {t.addMore}
                </button>
            </div>

               {/* Add/Edit Modal Overlay */}
               {isAddingFood && (
                   <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                       <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-10 duration-300 flex flex-col">
                            <div className="flex justify-between items-center mb-6">
                                <h4 className="font-bold text-lg dark:text-white">{editingMealId ? t.updateLog : t.addLog}</h4>
                                <button onClick={() => setIsAddingFood(false)} className="p-1 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800">
                                    <X size={24} className="text-zinc-400" />
                                </button>
                            </div>

                            {/* Mode Switcher */}
                            {!editingMealId && (
                                <div className="flex bg-zinc-100 dark:bg-zinc-800 p-1.5 rounded-xl mb-6">
                                    <button 
                                        onClick={() => setEntryMode('ai')} 
                                        className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${entryMode === 'ai' ? 'bg-white dark:bg-zinc-700 shadow-sm text-boss-primary' : 'text-boss-muted'}`}
                                    >
                                        <Sparkles size={16} />
                                        {t.aiTab}
                                    </button>
                                    <button 
                                        onClick={() => setEntryMode('manual')} 
                                        className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${entryMode === 'manual' ? 'bg-white dark:bg-zinc-700 shadow-sm text-boss-primary' : 'text-boss-muted'}`}
                                    >
                                        <Keyboard size={16} />
                                        {t.manualTab}
                                    </button>
                                </div>
                            )}

                            {entryMode === 'ai' && !editingMealId ? (
                                <div className="space-y-4">
                                    {/* Error Message */}
                                    {aiError && (
                                        <div className="bg-red-50 dark:bg-red-900/20 text-red-500 p-3 rounded-xl text-xs font-bold flex items-center gap-2 animate-in shake">
                                            <AlertCircle size={16} />
                                            {aiError}
                                        </div>
                                    )}

                                    <div className="relative">
                                        <textarea
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            placeholder={t.logPlaceholder}
                                            className="w-full p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 dark:text-white border-none focus:ring-2 focus:ring-boss-primary resize-none h-32 text-base"
                                        />
                                        <label className="absolute bottom-3 right-3 p-2 bg-white dark:bg-zinc-700 rounded-xl cursor-pointer shadow-sm hover:bg-zinc-50 transition-colors">
                                            <Camera className="w-5 h-5 text-boss-primary" />
                                            <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                                        </label>
                                    </div>

                                    {imageBase64 && (
                                        <div className="relative w-full h-40 rounded-2xl overflow-hidden border-2 border-boss-primary">
                                            <img src={imageBase64} alt="Preview" className="w-full h-full object-cover" />
                                            <button onClick={() => setImageBase64(null)} className="absolute top-2 right-2 bg-black/50 text-white p-1.5 rounded-full"><X size={14}/></button>
                                        </div>
                                    )}
                                    
                                    <button 
                                        onClick={handleAnalyze}
                                        disabled={loading || (!description && !imageBase64)}
                                        className="w-full py-4 bg-boss-primary text-white rounded-2xl font-bold flex items-center justify-center gap-2 text-base shadow-lg shadow-boss-primary/20 dark:shadow-none disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Bot className="w-5 h-5" />}
                                        {loading ? t.analyzing : t.analyze}
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-bold text-boss-muted uppercase mb-1">Food Name</label>
                                        <input 
                                            type="text"
                                            placeholder={t.manualName}
                                            value={manualForm.name}
                                            onChange={(e) => setManualForm({...manualForm, name: e.target.value})}
                                            className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800 dark:text-white border-none text-base font-medium focus:ring-2 focus:ring-boss-primary"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        {['calories', 'protein', 'carbs', 'fats'].map(field => (
                                            <div key={field}>
                                                <label className="text-[10px] font-bold text-boss-muted uppercase block mb-1">{field}</label>
                                                <div className="relative">
                                                    <input 
                                                        type="number"
                                                        placeholder="0"
                                                        value={manualForm[field as keyof typeof manualForm]}
                                                        onChange={(e) => setManualForm({...manualForm, [field]: e.target.value})}
                                                        className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800 dark:text-white text-center font-bold text-lg focus:ring-2 focus:ring-boss-primary"
                                                    />
                                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-boss-muted font-bold">{field === 'calories' ? 'kcal' : 'g'}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    
                                    <div className="flex gap-3 pt-2">
                                        {editingMealId && (
                                             <button 
                                                onClick={(e) => { handleDeleteMeal(editingMealId, e); setIsAddingFood(false); }}
                                                className="flex-none px-5 py-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-2xl font-bold flex items-center justify-center"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        )}
                                        <button 
                                            onClick={handleManualSubmit}
                                            disabled={!manualForm.name}
                                            className="flex-1 py-4 bg-boss-primary text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 text-base shadow-lg shadow-boss-primary/20 dark:shadow-none"
                                        >
                                            <CheckCircle className="w-5 h-5" />
                                            <span>{editingMealId ? t.updateLog : t.addLog}</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                       </div>
                   </div>
               )}
           </div>
      )}

      {/* --- SHOPPING LIST MODE --- */}
      {showShoppingList && (
          <div className="animate-in slide-in-from-right duration-300 space-y-6 min-h-[60vh]">
              
              {/* Input Area */}
              <div className="flex items-center space-x-2">
                  <input 
                      type="text" 
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddShoppingItem()}
                      placeholder={t.addItem + "..."}
                      className="flex-1 p-4 rounded-2xl bg-white dark:bg-boss-darkcard border border-zinc-100 dark:border-zinc-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500 dark:text-white"
                  />
                  <button 
                      onClick={handleAddShoppingItem}
                      disabled={!newItemName.trim()}
                      className="p-4 bg-purple-500 text-white rounded-2xl shadow-lg shadow-purple-200 dark:shadow-none hover:scale-105 transition-transform disabled:opacity-50"
                  >
                      <Plus size={24} />
                  </button>
              </div>

              {/* List */}
              <div className="space-y-2">
                  {shoppingList.length === 0 ? (
                      <div className="text-center py-12 text-boss-muted flex flex-col items-center">
                          <ShoppingCart size={48} className="mb-4 opacity-20" />
                          <p>{t.noItems}</p>
                      </div>
                  ) : (
                      <>
                          {/* Pending Items */}
                          {shoppingList.filter(i => !i.completed).map(item => (
                              <div 
                                  key={item.id}
                                  className="flex items-center justify-between p-4 bg-white dark:bg-boss-darkcard rounded-2xl shadow-sm border border-zinc-100 dark:border-zinc-800 group"
                              >
                                  <div className="flex items-center space-x-3 flex-1 cursor-pointer" onClick={() => toggleShoppingItem(item.id)}>
                                      <div className="w-6 h-6 rounded-full border-2 border-zinc-300 dark:border-zinc-600 group-hover:border-purple-500 transition-colors"></div>
                                      <span className="font-medium text-boss-dark dark:text-white">{item.name}</span>
                                  </div>
                                  <button onClick={() => deleteShoppingItem(item.id)} className="p-2 text-zinc-300 hover:text-red-500 transition-colors">
                                      <Trash2 size={18} />
                                  </button>
                              </div>
                          ))}

                          {/* Completed Items */}
                          {shoppingList.filter(i => i.completed).length > 0 && (
                              <div className="pt-4">
                                  <div className="flex justify-between items-center mb-2 px-2">
                                      <h4 className="text-xs font-bold text-boss-muted uppercase">Completed</h4>
                                      <button onClick={clearCompletedShoppingItems} className="text-xs text-red-400 hover:text-red-600 font-medium">{t.clearChecked}</button>
                                  </div>
                                  <div className="space-y-2 opacity-60">
                                      {shoppingList.filter(i => i.completed).map(item => (
                                          <div 
                                              key={item.id}
                                              className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-transparent"
                                          >
                                              <div className="flex items-center space-x-3 flex-1 cursor-pointer" onClick={() => toggleShoppingItem(item.id)}>
                                                  <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center">
                                                      <Check size={14} className="text-white" />
                                                  </div>
                                                  <span className="font-medium text-zinc-500 line-through">{item.name}</span>
                                              </div>
                                              <button onClick={() => deleteShoppingItem(item.id)} className="p-2 text-zinc-300 hover:text-red-500 transition-colors">
                                                  <Trash2 size={16} />
                                              </button>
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