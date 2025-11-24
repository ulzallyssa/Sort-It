import React, { useState } from 'react';
import { format, addMonths, endOfMonth, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, isToday, addWeeks } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Check, Plus, Trash2, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, Bell, Repeat, X, AlignLeft } from 'lucide-react';
import { Task, RepeatFrequency, ReminderOption } from '../types';

// Polyfills for missing date-fns exports
const subMonths = (date: Date, amount: number) => addMonths(date, -amount);
const subWeeks = (date: Date, amount: number) => addWeeks(date, -amount);
const startOfMonth = (date: Date) => {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
};

const startOfWeek = (date: Date) => {
  const d = new Date(date);
  const day = d.getDay();
  // Logic for weekStartsOn: 1 (Monday)
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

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
  const [newEvent, setNewEvent] = useState<{
    title: string;
    allDay: boolean;
    startDate: string; // YYYY-MM-DD
    startTime: string; // HH:mm
    endDate: string; // YYYY-MM-DD
    endTime: string; // HH:mm
    repeat: RepeatFrequency;
    reminder: ReminderOption;
  }>({
    title: '',
    allDay: false,
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    repeat: 'none',
    reminder: 'none'
  });

  const locale = lang === 'de' ? de : enUS;

  // --- Helpers ---

  const isTaskVisibleForDate = (task: Task, date: Date) => {
    // Safety check for invalid dates
    if (!task.date) return false;

    const current = new Date(date);
    current.setHours(0,0,0,0);
    
    const start = new Date(task.date);
    if (isNaN(start.getTime())) return false;
    start.setHours(0,0,0,0);
    
    // Task hasn't started yet
    if (current.getTime() < start.getTime()) return false;

    // Handle Non-Repeating Spans
    if (!task.repeat || task.repeat === 'none') {
        // If it has an end date, check range
        if (task.endDate) {
            const end = new Date(task.endDate);
            if (!isNaN(end.getTime())) {
                end.setHours(0,0,0,0);
                return current.getTime() >= start.getTime() && current.getTime() <= end.getTime();
            }
        }
        // Otherwise exact match
        return current.getTime() === start.getTime();
    }

    // Handle Recurring
    // Simple logic: recurring tasks repeat infinitely based on start date pattern
    if (task.repeat === 'daily') return true;
    if (task.repeat === 'weekly') return current.getDay() === start.getDay();
    if (task.repeat === 'monthly') return current.getDate() === start.getDate();
    if (task.repeat === 'yearly') return current.getMonth() === start.getMonth() && current.getDate() === start.getDate();
    
    return false;
  };

  // --- Actions ---

  const openAddModal = () => {
    const now = new Date();
    const nextHour = new Date(now);
    nextHour.setHours(now.getHours() + 1, 0, 0, 0);
    
    // Default to selected date
    const startStr = format(selectedDate, 'yyyy-MM-dd');
    const timeStr = format(nextHour, 'HH:mm');

    setNewEvent({
      title: '',
      allDay: false,
      startDate: startStr,
      startTime: timeStr,
      endDate: startStr,
      endTime: format(new Date(nextHour.getTime() + 60*60*1000), 'HH:mm'),
      repeat: 'none',
      reminder: 'none'
    });
    setIsModalOpen(true);
  };

  const handleSaveEvent = async () => {
    if (!newEvent.title.trim()) return;

    // Parse Dates
    const startD = new Date(`${newEvent.startDate}T${newEvent.allDay ? '00:00' : newEvent.startTime}`);
    const endD = new Date(`${newEvent.endDate}T${newEvent.allDay ? '23:59' : newEvent.endTime}`);

    const task: Task = {
      id: Date.now().toString(),
      title: newEvent.title,
      completed: false,
      date: startD,
      endDate: endD,
      allDay: newEvent.allDay,
      time: newEvent.allDay ? undefined : newEvent.startTime,
      repeat: newEvent.repeat,
      reminder: newEvent.reminder
    };

    // Request Notification Permission if reminder is set
    if (newEvent.reminder !== 'none' && 'Notification' in window) {
        if (Notification.permission !== 'granted') {
            await Notification.requestPermission();
        }
    }

    onUpdateTasks([...tasks, task]);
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
  const start = startOfWeek(viewMode === 'month' ? startOfMonth(currentDate) : currentDate);
  const end = endOfWeek(viewMode === 'month' ? endOfMonth(currentDate) : currentDate, weekStartOption);
  const calendarDays = eachDayOfInterval({ start, end });
  const weekDayNames = eachDayOfInterval({
      start: startOfWeek(new Date()),
      end: endOfWeek(new Date(), weekStartOption)
  }).map(day => format(day, 'EEE', { locale }));

  // --- Data Filtering ---

  const getTasksForDay = (date: Date) => {
      return tasks.filter(t => isTaskVisibleForDate(t, date));
  };

  const selectedDayTasks = getTasksForDay(selectedDate).sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.allDay && !b.allDay) return -1;
      if (!a.allDay && b.allDay) return 1;
      if (a.time && b.time) return a.time.localeCompare(b.time);
      return 0;
  });

  const texts = {
    en: {
      title: "Plan",
      week: "Week",
      month: "Month",
      today: "Today",
      empty: "No plans for this day.",
      completed: "Completed",
      newEvent: "New Event",
      eventTitle: "Title",
      allDay: "All Day",
      starts: "Starts",
      ends: "Ends",
      repeat: "Repeat",
      reminder: "Reminder",
      save: "Save Event",
      cancel: "Cancel",
      repeats: {
        none: "Never",
        daily: "Daily",
        weekly: "Weekly",
        monthly: "Monthly",
        yearly: "Yearly"
      },
      reminders: {
        none: "None",
        at_event: "At time of event",
        "1h_before": "1 hour before",
        "1d_before": "1 day before"
      }
    },
    de: {
      title: "Plan",
      week: "Woche",
      month: "Monat",
      today: "Heute",
      empty: "Keine Pläne für heute.",
      completed: "Erledigt",
      newEvent: "Neuer Termin",
      eventTitle: "Titel",
      allDay: "Ganztägig",
      starts: "Beginn",
      ends: "Ende",
      repeat: "Wiederholung",
      reminder: "Erinnerung",
      save: "Speichern",
      cancel: "Abbrechen",
      repeats: {
        none: "Nie",
        daily: "Täglich",
        weekly: "Wöchentlich",
        monthly: "Monatlich",
        yearly: "Jährlich"
      },
      reminders: {
        none: "Keine",
        at_event: "Zum Zeitpunkt",
        "1h_before": "1 Stunde vorher",
        "1d_before": "1 Tag vorher"
      }
    }
  };
  const t = texts[lang];

  return (
    <div className="pb-20 animate-in fade-in duration-300 relative">
       
       {/* Header Area */}
       <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-boss-dark dark:text-white">{t.title}</h2>
          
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

            <div className="grid grid-cols-7 p-2 bg-zinc-50/50 dark:bg-zinc-900/50 border-b border-zinc-100 dark:border-zinc-800">
                {weekDayNames.map(day => (
                    <div key={day} className="text-center text-[10px] uppercase font-bold text-boss-muted py-1">
                        {day}
                    </div>
                ))}
            </div>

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
       <div className="animate-in slide-in-from-bottom-4 duration-300 pb-20">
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
                                <span className={`break-words font-medium transition-colors ${task.completed ? 'line-through text-zinc-400' : 'text-boss-dark dark:text-white'}`}>
                                    {(lang === 'de' && task.translations?.de) ? task.translations.de : 
                                     (lang === 'en' && task.translations?.en) ? task.translations.en : 
                                     task.title}
                                </span>
                                <div className="flex items-center gap-2">
                                    {task.allDay ? (
                                        <span className="text-[10px] font-bold bg-indigo-50 text-indigo-500 px-1.5 py-0.5 rounded">{t.allDay}</span>
                                    ) : task.time && (
                                        <div className={`flex items-center text-xs mt-0.5 font-bold ${task.completed ? 'text-zinc-400' : 'text-boss-primary'}`}>
                                            <Clock size={12} className="mr-1" />
                                            {task.time}
                                        </div>
                                    )}
                                    {task.repeat && task.repeat !== 'none' && (
                                        <Repeat size={12} className="text-boss-muted" />
                                    )}
                                </div>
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

        {/* Floating Action Button Wrapper - Centered correctly for mobile */}
        <div className="fixed bottom-32 left-1/2 transform -translate-x-1/2 w-full max-w-md z-40 pointer-events-none flex justify-end px-4">
            <button 
                onClick={openAddModal}
                className="w-14 h-14 bg-boss-primary text-white rounded-full shadow-xl shadow-boss-primary/40 flex items-center justify-center hover:scale-105 active:scale-95 transition-all pointer-events-auto"
            >
                <Plus size={28} />
            </button>
        </div>

        {/* Add Event Modal */}
        {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
                <div className="bg-white dark:bg-boss-darkcard w-full max-w-md rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="font-bold text-xl dark:text-white">{t.newEvent}</h3>
                        <button onClick={() => setIsModalOpen(false)}><X className="text-zinc-400" /></button>
                    </div>

                    <div className="space-y-5">
                        {/* Title */}
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-boss-muted uppercase flex items-center gap-1">
                                <AlignLeft size={12}/> {t.eventTitle}
                            </label>
                            <input 
                                type="text"
                                autoFocus={false}
                                value={newEvent.title}
                                onChange={(e) => setNewEvent({...newEvent, title: e.target.value})}
                                placeholder="Dinner with Mom..."
                                className="w-full p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl text-boss-dark dark:text-white font-medium focus:ring-2 focus:ring-boss-primary border-none"
                            />
                        </div>

                        {/* All Day Toggle */}
                        <div className="flex items-center justify-between py-2 bg-zinc-50 dark:bg-zinc-900/50 p-3 rounded-xl">
                            <div className="flex items-center gap-2 text-boss-dark dark:text-white font-medium text-sm">
                                <Clock size={16} className="text-boss-primary"/>
                                {t.allDay}
                            </div>
                            
                            {/* Enhanced Toggle Switch */}
                            <div 
                                className={`w-16 h-8 flex items-center rounded-full p-1 transition-all duration-300 cursor-pointer ${
                                    newEvent.allDay 
                                    ? 'bg-boss-primary ring-2 ring-boss-primary/20' 
                                    : 'bg-zinc-200 dark:bg-zinc-700'
                                }`}
                                onClick={() => setNewEvent({...newEvent, allDay: !newEvent.allDay})}
                            >
                                <div 
                                    className={`w-6 h-6 rounded-full shadow-md transform duration-300 ease-out flex items-center justify-center bg-white dark:bg-zinc-50 ${
                                        newEvent.allDay ? 'translate-x-8' : 'translate-x-0'
                                    }`}
                                >
                                     {newEvent.allDay && <Check size={14} className="text-boss-primary font-bold" />}
                                </div>
                            </div>
                        </div>

                        {/* Date Range */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[10px] font-bold text-boss-muted uppercase mb-1">{t.starts}</label>
                                <input 
                                    type="date"
                                    value={newEvent.startDate}
                                    onChange={(e) => setNewEvent({...newEvent, startDate: e.target.value})}
                                    className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm dark:text-white"
                                />
                                {!newEvent.allDay && (
                                    <input 
                                        type="time"
                                        value={newEvent.startTime}
                                        onChange={(e) => setNewEvent({...newEvent, startTime: e.target.value})}
                                        className="w-full p-2 mt-1 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm dark:text-white"
                                    />
                                )}
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-boss-muted uppercase mb-1">{t.ends}</label>
                                <input 
                                    type="date"
                                    value={newEvent.endDate}
                                    onChange={(e) => setNewEvent({...newEvent, endDate: e.target.value})}
                                    className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm dark:text-white"
                                />
                                {!newEvent.allDay && (
                                    <input 
                                        type="time"
                                        value={newEvent.endTime}
                                        onChange={(e) => setNewEvent({...newEvent, endTime: e.target.value})}
                                        className="w-full p-2 mt-1 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm dark:text-white"
                                    />
                                )}
                            </div>
                        </div>

                        {/* Options */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-boss-muted uppercase flex items-center gap-1">
                                    <Repeat size={12}/> {t.repeat}
                                </label>
                                <select 
                                    value={newEvent.repeat}
                                    onChange={(e) => setNewEvent({...newEvent, repeat: e.target.value as RepeatFrequency})}
                                    className="w-full p-2.5 bg-zinc-50 dark:bg-zinc-900 rounded-xl text-sm dark:text-white appearance-none"
                                >
                                    {Object.entries(t.repeats).map(([key, label]) => (
                                        <option key={key} value={key}>{label}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-boss-muted uppercase flex items-center gap-1">
                                    <Bell size={12}/> {t.reminder}
                                </label>
                                <select 
                                    value={newEvent.reminder}
                                    onChange={(e) => setNewEvent({...newEvent, reminder: e.target.value as ReminderOption})}
                                    className="w-full p-2.5 bg-zinc-50 dark:bg-zinc-900 rounded-xl text-sm dark:text-white appearance-none"
                                >
                                    {Object.entries(t.reminders).map(([key, label]) => (
                                        <option key={key} value={key}>{label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3 pt-2">
                            <button 
                                onClick={() => setIsModalOpen(false)}
                                className="flex-1 py-3 bg-zinc-100 dark:bg-zinc-800 text-boss-dark dark:text-zinc-300 font-bold rounded-xl"
                            >
                                {t.cancel}
                            </button>
                            <button 
                                onClick={handleSaveEvent}
                                className="flex-1 py-3 bg-boss-primary text-white font-bold rounded-xl shadow-lg shadow-boss-primary/20"
                            >
                                {t.save}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )}

    </div>
  );
};

export default Calendar;