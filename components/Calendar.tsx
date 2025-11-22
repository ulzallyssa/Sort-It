import React, { useState } from 'react';
import { format, addMonths, endOfMonth, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, isToday, addWeeks } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Check, Plus, Trash2, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock } from 'lucide-react';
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

interface CalendarProps {
  tasks: Task[];
  onUpdateTasks: (tasks: Task[]) => void;
  lang: 'en' | 'de';
}

const Calendar: React.FC<CalendarProps> = ({ tasks, onUpdateTasks, lang }) => {
  const [currentDate, setCurrentDate] = useState(new Date()); // Tracks the month/week being viewed
  const [selectedDate, setSelectedDate] = useState(new Date()); // Tracks the specific selected day
  const [viewMode, setViewMode] = useState<'week' | 'month'>('month');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskTime, setNewTaskTime] = useState('');

  const locale = lang === 'de' ? de : enUS;

  // --- Actions ---

  const handleAddTask = () => {
    if (!newTaskTitle.trim()) return;
    const newTask: Task = {
      id: Date.now().toString(),
      title: newTaskTitle,
      completed: false,
      date: selectedDate,
      time: newTaskTime,
      isRecurring: false
    };
    onUpdateTasks([...tasks, newTask]);
    setNewTaskTitle('');
    setNewTaskTime('');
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

  // Standard ISO week (Monday start) for consistency
  const weekStartOption = { weekStartsOn: 1 as const };
  
  const start = startOfWeek(viewMode === 'month' ? startOfMonth(currentDate) : currentDate, weekStartOption);
  const end = endOfWeek(viewMode === 'month' ? endOfMonth(currentDate) : currentDate, weekStartOption);
  const calendarDays = eachDayOfInterval({ start, end });

  // Day Names Header (Mon, Tue, etc.)
  const weekDayNames = eachDayOfInterval({
      start: startOfWeek(new Date(), weekStartOption),
      end: endOfWeek(new Date(), weekStartOption)
  }).map(day => format(day, 'EEE', { locale }));

  // --- Data Filtering & Sorting ---

  const getTasksForDay = (date: Date) => {
      return tasks.filter(t => isSameDay(new Date(t.date), date));
  };

  const selectedDayTasks = getTasksForDay(selectedDate).sort((a, b) => {
      // Sort: Incomplete first, then by Time (if exists), then creation (default)
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      
      if (a.time && b.time) return a.time.localeCompare(b.time);
      if (a.time) return -1; // Tasks with time come before tasks without time
      if (b.time) return 1;
      
      return 0;
  });

  const texts = {
    en: {
      title: "Plan",
      week: "Week",
      month: "Month",
      today: "Today",
      addTask: "Add Task",
      placeholder: "What's the plan?",
      empty: "No tasks for this day.",
      completed: "Completed"
    },
    de: {
      title: "Plan",
      week: "Woche",
      month: "Monat",
      today: "Heute",
      addTask: "Aufgabe",
      placeholder: "Was steht an?",
      empty: "Keine Aufgaben für diesen Tag.",
      completed: "Erledigt"
    }
  };
  const t = texts[lang];

  return (
    <div className="pb-20 animate-in fade-in duration-300">
       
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
       <div className="animate-in slide-in-from-bottom-4 duration-300">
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

            {/* Add Task Input */}
            <div className="flex items-center space-x-2 mb-6">
                <div className="flex-1 flex items-center bg-white dark:bg-boss-darkcard p-2 rounded-2xl shadow-sm border border-zinc-100 dark:border-zinc-800 focus-within:ring-2 focus-within:ring-boss-primary transition-all">
                    <input 
                        type="time"
                        value={newTaskTime}
                        onChange={(e) => setNewTaskTime(e.target.value)}
                        className="bg-zinc-50 dark:bg-zinc-900 rounded-xl px-3 py-2 text-sm font-bold text-boss-dark dark:text-white focus:outline-none mr-2 h-10"
                    />
                    <input 
                        type="text" 
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
                        placeholder={t.placeholder}
                        className="flex-1 bg-transparent border-none focus:ring-0 placeholder:text-zinc-400 text-boss-dark dark:text-white h-10"
                    />
                </div>
                <button 
                    onClick={handleAddTask}
                    className="bg-boss-primary text-white p-4 rounded-2xl shadow-lg shadow-boss-primary/20 dark:shadow-none hover:scale-105 transition-transform active:scale-95 flex-shrink-0"
                >
                    <Plus size={24} />
                </button>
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
                                <span className={`break-words font-medium transition-colors ${task.completed ? 'line-through text-zinc-400' : 'text-boss-dark dark:text-white'}`}>
                                    {(lang === 'de' && task.translations?.de) ? task.translations.de : 
                                     (lang === 'en' && task.translations?.en) ? task.translations.en : 
                                     task.title}
                                </span>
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
    </div>
  );
};

export default Calendar;