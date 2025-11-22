
import React, { useState } from 'react';
import { format, addMonths, endOfMonth, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, isToday, addWeeks, addDays } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Check, Plus, Trash2, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, Repeat, X, Bell } from 'lucide-react';
import { Task } from '../types';

// Polyfills for missing date-fns exports
const subMonths = (date: Date, amount: number) => addMonths(date, -amount);
const subWeeks = (date: Date, amount: number) => addWeeks(date, -amount);
const startOfMonth = (date: Date) => {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
};

const startOfWeek = (date: Date, options?: { weekStartsOn: number }) => {
  const d = new Date(date);
  const day = d.getDay();
  // Logic for weekStartsOn: 1 (Monday)
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

// Simple Switch Component for the Modal
const Switch = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
  <button 
    type="button"
    onClick={() => onChange(!checked)}
    className={`w-12 h-7 rounded-full transition-colors relative ${checked ? 'bg-boss-primary' : 'bg-zinc-200 dark:bg-zinc-700'}`}
  >
    <div className={`w-6 h-6 bg-white rounded-full shadow-sm absolute top-0.5 transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
  </button>
);

interface CalendarProps {
  tasks: Task[];
  onUpdateTasks: (tasks: Task[]) => void;
  lang: 'en' | 'de';
}

const Calendar: React.FC<CalendarProps> = ({ tasks, onUpdateTasks, lang }) => {
  const [currentDate, setCurrentDate] = useState(new Date()); // Tracks the month/week being viewed
  const [selectedDate, setSelectedDate] = useState(new Date()); // Tracks the specific selected day
  const [viewMode, setViewMode] = useState<'week' | 'month'>('month');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showRecurrenceOptions, setShowRecurrenceOptions] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '',
    allDay: false,
    startDate: format(new Date(), 'yyyy-MM-dd'),
    startTime: format(new Date(), 'HH:mm'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    endTime: format(new Date(new Date().getTime() + 3600000), 'HH:mm'), // +1 hour
    recurrence: 'none' as 'none' | 'daily' | 'weekly' | 'monthly'
  });

  const locale = lang === 'de' ? de : enUS;

  // --- Modal Actions ---

  const handleOpenModal = () => {
    // Pre-fill with selected date
    setEventForm({
        title: '',
        allDay: false,
        startDate: format(selectedDate, 'yyyy-MM-dd'),
        startTime: format(new Date(), 'HH:mm'),
        endDate: format(selectedDate, 'yyyy-MM-dd'),
        endTime: format(new Date(new Date().getTime() + 3600000), 'HH:mm'),
        recurrence: 'none'
    });
    setShowRecurrenceOptions(false);
    setIsModalOpen(true);
  };

  const handleSaveEvent = () => {
    if (!eventForm.title.trim()) return;
    
    const baseId = Date.now().toString();
    const newTasks: Task[] = [];

    // Determine number of occurrences based on mode
    let occurrences = 1;
    if (eventForm.recurrence === 'daily') occurrences = 14; // 2 weeks
    if (eventForm.recurrence === 'weekly') occurrences = 12; // ~3 months
    if (eventForm.recurrence === 'monthly') occurrences = 6; // 6 months

    // Base date construction
    const startDateTimeStr = `${eventForm.startDate}T${eventForm.startTime}`;
    const baseDate = new Date(startDateTimeStr);

    for (let i = 0; i < occurrences; i++) {
        let taskDate = new Date(baseDate);
        if (i > 0) {
            if (eventForm.recurrence === 'daily') taskDate = addDays(baseDate, i);
            if (eventForm.recurrence === 'weekly') taskDate = addWeeks(baseDate, i);
            if (eventForm.recurrence === 'monthly') taskDate = addMonths(baseDate, i);
        }
        
        newTasks.push({
            id: `${baseId}-${i}`,
            title: eventForm.title,
            completed: false,
            date: taskDate,
            time: eventForm.allDay ? undefined : format(taskDate, 'HH:mm'),
            isRecurring: eventForm.recurrence !== 'none'
        });
    }

    onUpdateTasks([...tasks, ...newTasks]);
    setIsModalOpen(false);
  };

  const toggleTask = (id: string) => {
    onUpdateTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id: string) => {
    onUpdateTasks(tasks.filter(t => t.id !== id));
  };

  // --- Navigation ---

  const next = () => {
    if (viewMode === 'month') setCurrentDate(addMonths(currentDate, 1));
    else setCurrentDate(addWeeks(currentDate, 1));
  };

  const prev = () => {
    if (viewMode === 'month') setCurrentDate(subMonths(currentDate, 1));
    else setCurrentDate(subWeeks(currentDate, 1));
  };

  const jumpToToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(now);
  };

  // --- Grid Generation ---

  const weekStartOption = { weekStartsOn: 1 as const };
  
  const start = startOfWeek(viewMode === 'month' ? startOfMonth(currentDate) : currentDate, weekStartOption);
  const end = endOfWeek(viewMode === 'month' ? endOfMonth(currentDate) : currentDate, weekStartOption);
  const calendarDays = eachDayOfInterval({ start, end });

  const weekDayNames = eachDayOfInterval({
      start: startOfWeek(new Date(), weekStartOption),
      end: endOfWeek(new Date(), weekStartOption)
  }).map(day => format(day, 'EEE', { locale }));

  // --- Data Filtering & Sorting ---

  const getTasksForDay = (date: Date) => {
      return tasks.filter(t => isSameDay(new Date(t.date), date));
  };

  const selectedDayTasks = getTasksForDay(selectedDate).sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.time && b.time) return a.time.localeCompare(b.time);
      if (a.time) return -1;
      if (b.time) return 1;
      return 0;
  });

  const texts = {
    en: {
      title: "Plan",
      week: "Week",
      month: "Month",
      today: "Today",
      empty: "No tasks for this day.",
      completed: "Completed",
      newEvent: "New Event",
      titlePlaceholder: "Title",
      allDay: "All-day",
      starts: "Starts",
      ends: "Ends",
      repeat: "Repeat",
      never: "Never",
      daily: "Daily",
      weekly: "Weekly",
      monthly: "Monthly",
      add: "Add"
    },
    de: {
      title: "Plan",
      week: "Woche",
      month: "Monat",
      today: "Heute",
      empty: "Keine Aufgaben für diesen Tag.",
      completed: "Erledigt",
      newEvent: "Neu",
      titlePlaceholder: "Titel",
      allDay: "Ganztägig",
      starts: "Beginn",
      ends: "Ende",
      repeat: "Wiederholen",
      never: "Nie",
      daily: "Täglich",
      weekly: "Wöchentlich",
      monthly: "Monatlich",
      add: "Hinzufügen"
    }
  };
  const t = texts[lang];

  return (
    <div className="pb-20 animate-in fade-in duration-300 relative">
       
       {/* Header Area */}
       <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-boss-dark dark:text-white">{t.title}</h2>
          
          {/* View Toggles */}
          <div className="flex bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg">
              <button 
                onClick={() => setViewMode('week')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${viewMode === 'week' ? 'bg-white dark:bg-zinc-700 text-boss-primary shadow-sm' : 'text-boss-muted'}`}
              >
                  {t.week}
              </button>
              <button 
                onClick={() => setViewMode('month')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${viewMode === 'month' ? 'bg-white dark:bg-zinc-700 text-boss-primary shadow-sm' : 'text-boss-muted'}`}
              >
                  {t.month}
              </button>
          </div>
       </div>

       {/* Calendar Grid Container */}
       <div className="bg-white dark:bg-boss-darkcard rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 overflow-hidden mb-6">
            
            {/* Nav Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-100 dark:border-zinc-800">
                <button onClick={prev} className="p-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                    <ChevronLeft className="w-5 h-5 text-boss-muted" />
                </button>
                <div className="text-center" onClick={jumpToToday}>
                    <h3 className="font-bold text-boss-dark dark:text-white text-lg cursor-pointer hover:text-boss-primary transition-colors">
                        {format(currentDate, 'MMMM yyyy', { locale })}
                    </h3>
                </div>
                <button onClick={next} className="p-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                    <ChevronRight className="w-5 h-5 text-boss-muted" />
                </button>
            </div>

            {/* Day Names Row */}
            <div className="grid grid-cols-7 p-2 bg-zinc-50/50 dark:bg-zinc-900/50 border-b border-zinc-100 dark:border-zinc-800">
                {weekDayNames.map(day => (
                    <div key={day} className="text-center text-[10px] uppercase font-bold text-boss-muted py-1">
                        {day}
                    </div>
                ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 p-2 gap-y-1">
                {calendarDays.map((day) => {
                    const isSelected = isSameDay(day, selectedDate);
                    const isCurrentMonth = isSameMonth(day, currentDate);
                    const isTodayDate = isToday(day);
                    const dayTasks = getTasksForDay(day);
                    const hasTasks = dayTasks.length > 0;
                    const allCompleted = hasTasks && dayTasks.every(t => t.completed);

                    return (
                        <div key={day.toISOString()} className="flex flex-col items-center justify-center py-1">
                            <button 
                                onClick={() => setSelectedDate(day)}
                                className={`
                                    w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium relative transition-all
                                    ${isSelected 
                                        ? 'bg-boss-primary text-white shadow-lg shadow-boss-primary/30 scale-110 z-10' 
                                        : isTodayDate 
                                            ? 'bg-boss-secondary/20 text-boss-secondary font-bold ring-1 ring-boss-secondary'
                                            : isCurrentMonth ? 'text-boss-dark dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800' : 'text-zinc-300 dark:text-zinc-600'
                                    }
                                `}
                            >
                                {format(day, 'd')}
                                
                                {/* Task Indicator Dot */}
                                {hasTasks && !isSelected && (
                                    <span className={`absolute bottom-1.5 w-1 h-1 rounded-full ${allCompleted ? 'bg-green-500' : 'bg-boss-secondary'}`}></span>
                                )}
                            </button>
                        </div>
                    )
                })}
            </div>
       </div>

       {/* Selected Day Tasks Section */}
       <div className="animate-in slide-in-from-bottom-4 duration-300 pb-24">
            {/* Selected Date Header */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div>
                    <h3 className="font-bold text-xl text-boss-dark dark:text-white">
                        {isToday(selectedDate) ? t.today : format(selectedDate, 'EEEE', { locale })}
                    </h3>
                    <p className="text-sm text-boss-muted">{format(selectedDate, 'd. MMMM yyyy', { locale })}</p>
                </div>
                {selectedDayTasks.length > 0 && (
                    <div className="bg-boss-primary/10 dark:bg-boss-primary/20 text-boss-primary px-3 py-1 rounded-full text-xs font-bold">
                        {selectedDayTasks.filter(t => t.completed).length} / {selectedDayTasks.length} {t.completed}
                    </div>
                )}
            </div>

            {/* Task List */}
            <div className="space-y-3">
                {selectedDayTasks.length === 0 && (
                    <div className="text-center py-10 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl flex flex-col items-center">
                        <div className="bg-zinc-50 dark:bg-zinc-900 p-3 rounded-full mb-3">
                             <CalendarIcon className="w-6 h-6 text-zinc-300" />
                        </div>
                        <p className="text-zinc-400 text-sm font-medium">{t.empty}</p>
                    </div>
                )}

                {selectedDayTasks.map(task => (
                    <div 
                        key={task.id} 
                        className={`group flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 ${
                            task.completed 
                            ? 'bg-zinc-50 dark:bg-zinc-900 border-transparent opacity-60' 
                            : 'bg-white dark:bg-boss-darkcard border-zinc-100 dark:border-zinc-800 shadow-sm hover:shadow-md hover:border-boss-primary/30'
                        }`}
                    >
                        <div className="flex items-center space-x-3 flex-1 cursor-pointer" onClick={() => toggleTask(task.id)}>
                            <div 
                                className={`flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                    task.completed 
                                    ? 'bg-green-500 border-green-500 scale-110' 
                                    : 'border-zinc-300 dark:border-zinc-600 group-hover:border-boss-primary'
                                }`}
                            >
                                {task.completed && <Check size={14} className="text-white" />}
                            </div>
                            <div className="flex flex-col">
                                <div className="flex items-center gap-2">
                                    <span className={`break-words font-medium transition-colors ${task.completed ? 'line-through text-zinc-400' : 'text-boss-dark dark:text-white'}`}>
                                        {(lang === 'de' && task.translations?.de) ? task.translations.de : 
                                        (lang === 'en' && task.translations?.en) ? task.translations.en : 
                                        task.title}
                                    </span>
                                    {task.isRecurring && (
                                        <Repeat size={10} className="text-boss-muted" />
                                    )}
                                </div>
                                {task.time && (
                                    <div className={`flex items-center text-xs mt-0.5 font-bold ${task.completed ? 'text-zinc-400' : 'text-boss-primary'}`}>
                                        <Clock size={12} className="mr-1" />
                                        {task.time}
                                    </div>
                                )}
                            </div>
                        </div>
                        <button 
                            onClick={() => deleteTask(task.id)}
                            className="p-2 text-zinc-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all flex-shrink-0 ml-2"
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>
                ))}
            </div>
       </div>

       {/* Floating Action Button */}
       <button 
          onClick={handleOpenModal}
          className="fixed bottom-32 right-6 w-14 h-14 bg-boss-primary text-white rounded-full shadow-xl shadow-boss-primary/30 flex items-center justify-center z-30 hover:scale-110 transition-transform active:scale-95"
       >
          <Plus size={28} />
       </button>

       {/* NEW EVENT MODAL (App Style) */}
       {isModalOpen && (
         <div className="fixed inset-0 z-[100] bg-boss-light dark:bg-boss-darkbg flex flex-col animate-in slide-in-from-bottom-full duration-300">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-6 bg-white dark:bg-boss-darkcard shadow-sm border-b border-zinc-100 dark:border-zinc-800 z-10">
                <button 
                    onClick={() => setIsModalOpen(false)}
                    className="w-10 h-10 bg-zinc-100 dark:bg-zinc-800 rounded-full flex items-center justify-center text-boss-muted hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                >
                    <X size={20} />
                </button>
                <h3 className="font-bold text-xl text-boss-dark dark:text-white">{t.newEvent}</h3>
                <button 
                    onClick={handleSaveEvent}
                    className="w-10 h-10 bg-boss-primary rounded-full flex items-center justify-center text-white hover:bg-blue-600 transition-colors shadow-lg shadow-boss-primary/20"
                >
                    <Check size={20} />
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 pt-6 pb-20 space-y-6 bg-boss-light dark:bg-boss-darkbg">
                
                {/* Title Input */}
                <div className="bg-white dark:bg-boss-darkcard rounded-2xl p-4 shadow-sm border border-boss-secondary/20 dark:border-zinc-800">
                    <input 
                        value={eventForm.title}
                        onChange={e => setEventForm({...eventForm, title: e.target.value})}
                        placeholder={t.titlePlaceholder}
                        className="w-full bg-transparent text-boss-dark dark:text-white text-xl placeholder:text-boss-muted focus:outline-none font-bold"
                        autoFocus
                    />
                </div>

                {/* Time Section */}
                <div className="bg-white dark:bg-boss-darkcard rounded-2xl overflow-hidden shadow-sm border border-boss-secondary/20 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
                    {/* All Day Toggle */}
                    <div className="p-4 flex justify-between items-center">
                        <span className="text-boss-dark dark:text-white font-medium">{t.allDay}</span>
                        <Switch 
                            checked={eventForm.allDay} 
                            onChange={v => setEventForm({...eventForm, allDay: v})} 
                        />
                    </div>

                    {/* Starts */}
                    <div className="p-4 flex justify-between items-center">
                        <span className="text-boss-dark dark:text-white font-medium">{t.starts}</span>
                        <div className="flex gap-2">
                            <input 
                                type="date"
                                value={eventForm.startDate}
                                onChange={e => setEventForm({...eventForm, startDate: e.target.value})}
                                className="bg-zinc-50 dark:bg-zinc-900 text-boss-dark dark:text-white rounded-lg px-3 py-2 text-sm font-bold focus:outline-none border-none"
                            />
                            {!eventForm.allDay && (
                                <input 
                                    type="time"
                                    value={eventForm.startTime}
                                    onChange={e => setEventForm({...eventForm, startTime: e.target.value})}
                                    className="bg-zinc-50 dark:bg-zinc-900 text-boss-dark dark:text-white rounded-lg px-3 py-2 text-sm font-bold focus:outline-none border-none"
                                />
                            )}
                        </div>
                    </div>

                    {/* Ends */}
                    <div className="p-4 flex justify-between items-center">
                        <span className="text-boss-dark dark:text-white font-medium">{t.ends}</span>
                        <div className="flex gap-2">
                            <input 
                                type="date"
                                value={eventForm.endDate}
                                onChange={e => setEventForm({...eventForm, endDate: e.target.value})}
                                className="bg-zinc-50 dark:bg-zinc-900 text-boss-dark dark:text-white rounded-lg px-3 py-2 text-sm font-bold focus:outline-none border-none"
                            />
                            {!eventForm.allDay && (
                                <input 
                                    type="time"
                                    value={eventForm.endTime}
                                    onChange={e => setEventForm({...eventForm, endTime: e.target.value})}
                                    className="bg-zinc-50 dark:bg-zinc-900 text-boss-dark dark:text-white rounded-lg px-3 py-2 text-sm font-bold focus:outline-none border-none"
                                />
                            )}
                        </div>
                    </div>
                </div>

                {/* Recurrence Section */}
                <div className="bg-white dark:bg-boss-darkcard rounded-2xl overflow-hidden shadow-sm border border-boss-secondary/20 dark:border-zinc-800 transition-all">
                    <button 
                        type="button"
                        onClick={() => setShowRecurrenceOptions(!showRecurrenceOptions)}
                        className="w-full p-4 flex justify-between items-center bg-white dark:bg-boss-darkcard"
                    >
                        <span className="text-boss-dark dark:text-white font-medium">{t.repeat}</span>
                        <div className="flex items-center gap-2">
                            <span className="text-boss-muted text-sm font-bold">
                                {eventForm.recurrence === 'none' ? t.never : 
                                 eventForm.recurrence === 'daily' ? t.daily : 
                                 eventForm.recurrence === 'weekly' ? t.weekly : 
                                 t.monthly}
                            </span>
                            <ChevronRight size={16} className={`text-boss-muted transition-transform duration-200 ${showRecurrenceOptions ? 'rotate-90' : ''}`} />
                        </div>
                    </button>
                    
                    {showRecurrenceOptions && (
                        <div className="border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30">
                            {[
                                { val: 'none', label: t.never },
                                { val: 'daily', label: t.daily },
                                { val: 'weekly', label: t.weekly },
                                { val: 'monthly', label: t.monthly }
                            ].map((opt) => (
                                <button 
                                    key={opt.val}
                                    onClick={() => {
                                        setEventForm({ ...eventForm, recurrence: opt.val as any });
                                        setShowRecurrenceOptions(false);
                                    }}
                                    className="w-full p-3 px-4 flex justify-between items-center text-sm text-boss-dark dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors border-b border-zinc-100 dark:border-zinc-800 last:border-0"
                                >
                                    <span className={eventForm.recurrence === opt.val ? 'font-bold text-boss-primary' : ''}>{opt.label}</span>
                                    {eventForm.recurrence === opt.val && <Check size={14} className="text-boss-primary" />}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

            </div>
         </div>
       )}
    </div>
  );
};

export default Calendar;
