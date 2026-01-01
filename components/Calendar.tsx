
import React, { useState } from 'react';
import { format, addMonths, endOfMonth, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, isToday, addWeeks, isWithinInterval } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Check, Plus, Trash2, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, Bell, Repeat, X, AlertTriangle } from 'lucide-react';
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

  // Delete Confirmation State
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    taskId: string;
    date: Date;
  } | null>(null);

  const locale = lang === 'de' ? de : enUS;

  // --- Helpers ---

  const isTaskVisibleForDate = (task: Task, date: Date) => {
    if (!task.date) return false;

    const current = new Date(date);
    current.setHours(0,0,0,0);
    const dateStr = format(current, 'yyyy-MM-dd');

    // Check if this specific instance was deleted
    if (task.deletedDates?.includes(dateStr)) return false;
    
    const start = new Date(task.date);
    if (isNaN(start.getTime())) return false;
    start.setHours(0,0,0,0);
    
    // Task hasn't started yet
    if (current.getTime() < start.getTime()) return false;

    // Handle Recurring
    if (task.repeat && task.repeat !== 'none') {
        // If there's an end date, respect it
        if (task.endDate) {
            const end = new Date(task.endDate);
            if (!isNaN(end.getTime())) {
                end.setHours(0,0,0,0);
                if (current.getTime() > end.getTime()) return false;
            }
        }

        if (task.repeat === 'daily') return true;
        if (task.repeat === 'weekly') return current.getDay() === start.getDay();
        if (task.repeat === 'monthly') return current.getDate() === start.getDate();
        if (task.repeat === 'yearly') return current.getMonth() === start.getMonth() && current.getDate() === start.getDate();
        return false;
    }

    // Handle Non-Repeating / Range
    if (task.endDate) {
        const end = new Date(task.endDate);
        if (!isNaN(end.getTime())) {
            end.setHours(0,0,0,0);
            return current.getTime() >= start.getTime() && current.getTime() <= end.getTime();
        }
    }
    
    return current.getTime() === start.getTime();
  };

  const isTaskCompletedOnDate = (task: Task, date: Date) => {
    if (task.repeat && task.repeat !== 'none') {
        const dateStr = format(date, 'yyyy-MM-dd');
        return task.completedDates?.includes(dateStr) ?? false;
    }
    return task.completed;
  };

  // --- Actions ---

  const openAddModal = () => {
    const now = new Date();
    const nextHour = new Date(now);
    nextHour.setHours(now.getHours() + 1, 0, 0, 0);
    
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

    const startD = new Date(`${newEvent.startDate}T${newEvent.allDay ? '00:00' : newEvent.startTime}`);
    const endD = new Date(`${newEvent.endDate}T${newEvent.allDay ? '23:59' : newEvent.endTime}`);

    const task: Task = {
      id: Date.now().toString(),
      title: newEvent.title,
      completed: false,
      completedDates: [],
      deletedDates: [],
      date: startD,
      endDate: endD,
      allDay: newEvent.allDay,
      time: newEvent.allDay ? undefined : newEvent.startTime,
      repeat: newEvent.repeat,
      reminder: newEvent.reminder
    };

    if (newEvent.reminder !== 'none' && 'Notification' in window) {
        if (Notification.permission !== 'granted') {
            await Notification.requestPermission();
        }
    }

    onUpdateTasks([...tasks, task]);
    setIsModalOpen(false);
  };

  const toggleTask = (id: string) => {
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    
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

  const handleDeleteTask = (id: string) => {
      const task = tasks.find(t => t.id === id);
      if (!task) return;

      // If recurring, ask for "this day" vs "all"
      if (task.repeat && task.repeat !== 'none') {
          setDeleteConfirmation({ taskId: id, date: selectedDate });
      } else {
          // Standard delete
          onUpdateTasks(tasks.filter(t => t.id !== id));
      }
  };

  const confirmDeleteInstance = () => {
      if (!deleteConfirmation) return;
      const { taskId, date } = deleteConfirmation;
      const dateStr = format(date, 'yyyy-MM-dd');

      const updatedTasks = tasks.map(t => {
          if (t.id === taskId) {
              return {
                  ...t,
                  deletedDates: [...(t.deletedDates || []), dateStr]
              };
          }
          return t;
      });

      onUpdateTasks(updatedTasks);
      setDeleteConfirmation(null);
  };

  const confirmDeleteAll = () => {
      if (!deleteConfirmation) return;
      onUpdateTasks(tasks.filter(t => t.id !== deleteConfirmation.taskId));
      setDeleteConfirmation(null);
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
      const aComp = isTaskCompletedOnDate(a, selectedDate);
      const bComp = isTaskCompletedOnDate(b, selectedDate);
      
      if (aComp !== bComp) return aComp ? 1 : -1;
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
      deleteConfirmTitle: "Delete Recurring Task",
      deleteConfirmMsg: "Do you want to delete only this instance or the entire series?",
      deleteOnlyToday: "Only this day",
      deleteAll: "Every day",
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
      deleteConfirmTitle: "Wiederholung löschen",
      deleteConfirmMsg: "Möchten Sie nur diesen Termin oder die gesamte Serie löschen?",
      deleteOnlyToday: "Nur heute",
      deleteAll: "Alle Termine",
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

       <div className="bg-white dark:bg-boss-darkcard rounded-3xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 p-4 mb-6">
          <div className="flex items-center justify-between mb-4">
              <button onClick={prev} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-boss-muted">
                  <ChevronLeft size={20} />
              </button>
              <div className="text-center cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900 px-3 py-1 rounded-lg transition-colors" onClick={jumpToToday}>
                  <h3 className="font-bold text-boss-dark dark:text-white">
                      {format(currentDate, 'MMMM yyyy', { locale })}
                  </h3>
              </div>
              <button onClick={next} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-boss-muted">
                  <ChevronRight size={20} />
              </button>
          </div>

          <div className="grid grid-cols-7 text-center mb-2">
              {weekDayNames.map((day, i) => (
                  <div key={i} className="text-[10px] font-bold text-boss-muted uppercase tracking-wider">{day}</div>
              ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
              {calendarDays.map(day => {
                  const isCurrentMonth = isSameMonth(day, currentDate);
                  const isSelected = isSameDay(day, selectedDate);
                  const isTodayDay = isToday(day);
                  const hasTasks = getTasksForDay(day).length > 0;
                  const dayTasks = getTasksForDay(day);
                  const allDone = dayTasks.length > 0 && dayTasks.every(t => isTaskCompletedOnDate(t, day));

                  return (
                      <button
                          key={day.toISOString()}
                          onClick={() => setSelectedDate(day)}
                          className={`
                              aspect-square rounded-xl flex flex-col items-center justify-center relative transition-all
                              ${isSelected ? 'bg-boss-primary text-white shadow-md transform scale-105 z-10' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800'}
                              ${!isCurrentMonth && !isSelected ? 'opacity-30' : ''}
                          `}
                      >
                          <span className={`text-sm font-bold ${isTodayDay && !isSelected ? 'text-boss-primary' : ''}`}>
                              {format(day, 'd')}
                          </span>
                          {hasTasks && (
                              <div className={`mt-1 w-1.5 h-1.5 rounded-full ${
                                  isSelected ? 'bg-white' : 
                                  (allDone ? 'bg-green-500' : 'bg-boss-secondary')
                              }`}></div>
                          )}
                      </button>
                  );
              })}
          </div>
       </div>

       <div className="mb-24">
           <div className="flex justify-between items-center mb-4">
               <h3 className="font-bold text-lg text-boss-dark dark:text-white flex items-center gap-2">
                   {isToday(selectedDate) ? t.today : format(selectedDate, 'EEEE, d. MMM', { locale })}
                   <span className="text-xs font-normal text-boss-muted bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">
                       {selectedDayTasks.length}
                   </span>
               </h3>
               <button 
                  onClick={openAddModal}
                  className="p-2 bg-boss-primary text-white rounded-xl shadow-lg shadow-boss-primary/20 hover:scale-105 transition-transform"
               >
                   <Plus size={20} />
               </button>
           </div>

           <div className="space-y-3">
               {selectedDayTasks.length === 0 ? (
                   <div className="text-center py-10 text-boss-muted flex flex-col items-center border-2 border-dashed border-zinc-100 dark:border-zinc-800 rounded-3xl">
                       <CalendarIcon className="mb-2 opacity-20" size={32} />
                       <p>{t.empty}</p>
                   </div>
               ) : (
                   selectedDayTasks.map(task => {
                       const isCompleted = isTaskCompletedOnDate(task, selectedDate);
                       return (
                           <div 
                               key={task.id} 
                               className={`
                                   flex items-center p-4 rounded-2xl border transition-all animate-in slide-in-from-bottom-2 duration-300
                                   ${isCompleted 
                                       ? 'bg-zinc-50 dark:bg-zinc-900 border-transparent opacity-60' 
                                       : 'bg-white dark:bg-boss-darkcard border-zinc-100 dark:border-zinc-800 shadow-sm'
                                   }
                               `}
                           >
                               <button 
                                  onClick={() => toggleTask(task.id)}
                                  className={`
                                      w-6 h-6 rounded-full border-2 flex items-center justify-center mr-4 flex-shrink-0 transition-colors
                                      ${isCompleted ? 'bg-green-500 border-green-500' : 'border-zinc-300 dark:border-zinc-600 hover:border-boss-primary'}
                                  `}
                               >
                                   {isCompleted && <Check size={14} className="text-white" />}
                               </button>
                               
                               <div className="flex-1 cursor-pointer" onClick={() => toggleTask(task.id)}>
                                   <h4 className={`font-bold text-sm ${isCompleted ? 'line-through text-zinc-400' : 'text-boss-dark dark:text-white'}`}>
                                       {task.title}
                                   </h4>
                                   <div className="flex items-center gap-3 mt-1">
                                       {!task.allDay && task.time && (
                                           <div className="flex items-center text-[10px] font-bold text-boss-primary bg-boss-secondary/10 px-1.5 py-0.5 rounded">
                                               <Clock size={10} className="mr-1" />
                                               {task.time}
                                           </div>
                                       )}
                                       {task.allDay && (
                                           <div className="text-[10px] font-bold text-boss-muted bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
                                               All Day
                                           </div>
                                       )}
                                       {task.repeat && task.repeat !== 'none' && (
                                           <div className="flex items-center text-[10px] text-zinc-400">
                                               <Repeat size={10} className="mr-1" />
                                           </div>
                                       )}
                                   </div>
                               </div>

                               <button onClick={() => handleDeleteTask(task.id)} className="text-zinc-300 hover:text-red-500 p-2">
                                   <Trash2 size={16} />
                               </button>
                           </div>
                       );
                   })
               )}
           </div>
       </div>

       {/* DELETE CONFIRMATION MODAL */}
       {deleteConfirmation && (
           <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
                <div className="bg-white dark:bg-boss-darkcard w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95">
                    <div className="flex items-center gap-3 mb-4 text-orange-500">
                        <AlertTriangle size={24} />
                        <h3 className="font-bold text-lg text-boss-dark dark:text-white">{t.deleteConfirmTitle}</h3>
                    </div>
                    <p className="text-boss-muted text-sm mb-6 leading-relaxed">
                        {t.deleteConfirmMsg}
                    </p>
                    <div className="space-y-3">
                        <button 
                            onClick={confirmDeleteInstance}
                            className="w-full py-3 bg-boss-secondary text-white font-bold rounded-xl shadow-lg shadow-boss-secondary/20 transition-transform active:scale-95"
                        >
                            {t.deleteOnlyToday}
                        </button>
                        <button 
                            onClick={confirmDeleteAll}
                            className="w-full py-3 bg-red-500 text-white font-bold rounded-xl shadow-lg shadow-red-500/20 transition-transform active:scale-95"
                        >
                            {t.deleteAll}
                        </button>
                        <button 
                            onClick={() => setDeleteConfirmation(null)}
                            className="w-full py-3 text-boss-muted font-bold rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                        >
                            {t.cancel}
                        </button>
                    </div>
                </div>
           </div>
       )}

       {/* ADD TASK MODAL */}
       {isModalOpen && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
               <div className="bg-white dark:bg-boss-darkcard w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 overflow-y-auto max-h-[90vh]">
                   <div className="flex justify-between items-center mb-6">
                       <h3 className="font-bold text-xl text-boss-dark dark:text-white">{t.newEvent}</h3>
                       <button onClick={() => setIsModalOpen(false)}><X className="text-zinc-400" /></button>
                   </div>

                   <div className="space-y-4">
                       <div>
                           <label className="text-xs font-bold text-boss-muted uppercase">{t.eventTitle}</label>
                           <input 
                               type="text" 
                               value={newEvent.title}
                               onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                               className="w-full p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl font-bold text-boss-dark dark:text-white mt-1 focus:ring-2 focus:ring-boss-primary outline-none"
                               placeholder="Meeting, Workout..."
                               autoFocus
                           />
                       </div>

                       <div className="flex items-center justify-between py-2">
                           <span className="text-sm font-bold text-boss-dark dark:text-white">{t.allDay}</span>
                           <button 
                              onClick={() => setNewEvent({...newEvent, allDay: !newEvent.allDay})}
                              className={`w-12 h-6 rounded-full transition-colors relative ${newEvent.allDay ? 'bg-boss-primary' : 'bg-zinc-200 dark:bg-zinc-700'}`}
                           >
                               <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${newEvent.allDay ? 'left-7' : 'left-1'}`}></div>
                           </button>
                       </div>

                       <div className="grid grid-cols-2 gap-4">
                           <div>
                               <label className="text-xs font-bold text-boss-muted uppercase">{t.starts}</label>
                               <input 
                                  type="date" 
                                  value={newEvent.startDate}
                                  onChange={e => setNewEvent({...newEvent, startDate: e.target.value})}
                                  className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm mt-1 dark:text-white"
                               />
                               {!newEvent.allDay && (
                                   <input 
                                      type="time" 
                                      value={newEvent.startTime}
                                      onChange={e => setNewEvent({...newEvent, startTime: e.target.value})}
                                      className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm mt-2 dark:text-white"
                                   />
                               )}
                           </div>
                           <div>
                               <label className="text-xs font-bold text-boss-muted uppercase">{t.ends}</label>
                               <input 
                                  type="date" 
                                  value={newEvent.endDate}
                                  onChange={e => setNewEvent({...newEvent, endDate: e.target.value})}
                                  className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm mt-1 dark:text-white"
                               />
                               {!newEvent.allDay && (
                                   <input 
                                      type="time" 
                                      value={newEvent.endTime}
                                      onChange={e => setNewEvent({...newEvent, endTime: e.target.value})}
                                      className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm mt-2 dark:text-white"
                                   />
                               )}
                           </div>
                       </div>

                       <div className="grid grid-cols-2 gap-4">
                           <div>
                               <label className="text-xs font-bold text-boss-muted uppercase flex items-center gap-1">
                                   <Repeat size={12}/> {t.repeat}
                               </label>
                               <select 
                                  value={newEvent.repeat}
                                  onChange={e => setNewEvent({...newEvent, repeat: e.target.value as RepeatFrequency})}
                                  className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm mt-1 dark:text-white"
                               >
                                   {Object.entries(t.repeats).map(([key, label]) => (
                                       <option key={key} value={key}>{label}</option>
                                   ))}
                               </select>
                           </div>
                           <div>
                               <label className="text-xs font-bold text-boss-muted uppercase flex items-center gap-1">
                                   <Bell size={12}/> {t.reminder}
                               </label>
                               <select 
                                  value={newEvent.reminder}
                                  onChange={e => setNewEvent({...newEvent, reminder: e.target.value as ReminderOption})}
                                  className="w-full p-2 bg-zinc-50 dark:bg-zinc-900 rounded-lg text-sm mt-1 dark:text-white"
                               >
                                   {Object.entries(t.reminders).map(([key, label]) => (
                                       <option key={key} value={key}>{label}</option>
                                   ))}
                               </select>
                           </div>
                       </div>

                       <div className="flex gap-3 pt-2">
                           <button 
                              onClick={() => setIsModalOpen(false)}
                              className="flex-1 py-3 text-boss-muted font-bold hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl transition-colors"
                           >
                               {t.cancel}
                           </button>
                           <button 
                              onClick={handleSaveEvent}
                              disabled={!newEvent.title}
                              className="flex-1 py-3 bg-boss-primary text-white font-bold rounded-xl shadow-lg disabled:opacity-50"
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
