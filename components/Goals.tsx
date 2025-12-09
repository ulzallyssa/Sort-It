import React, { useState, useEffect } from 'react';
import { Target, Plus, Calendar, Flag, Trash2, CheckCircle, ChevronDown, ChevronUp, X, Trophy, Clock, Pencil, AlertTriangle } from 'lucide-react';
import { Goal, Task } from '../types';
import { format, differenceInDays, isPast, isToday, isAfter, parseISO } from 'date-fns';
import { de, enUS } from 'date-fns/locale';

interface GoalsProps {
  goals: Goal[];
  onUpdateGoals: (goals: Goal[]) => void;
  tasks: Task[];
  onUpdateTasks: (tasks: Task[]) => void;
  lang: 'en' | 'de';
}

interface StepFormItem {
    id?: string; // Keep ID if editing to preserve history if needed
    title: string;
    date: string;
    completed: boolean;
}

const Goals: React.FC<GoalsProps> = ({ goals, onUpdateGoals, tasks, onUpdateTasks, lang }) => {
  // Toggle Creator
  const [isCreating, setIsCreating] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [newSteps, setNewSteps] = useState<StepFormItem[]>([]);
  
  // Temp Step Input State
  const [tempStepTitle, setTempStepTitle] = useState('');
  const [tempStepDate, setTempStepDate] = useState('');

  // Editing/View State
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);

  // Error/Toast State
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' } | null>(null);

  useEffect(() => {
    if (toast) {
        const timer = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(timer);
    }
  }, [toast]);

  const texts = {
    en: {
      title: "Goals",
      subtitle: "Turn your vision into reality, one step at a time.",
      createBtn: "Create New Goal",
      activeGoals: "Active Goals",
      completedGoals: "Achieved",
      formTitle: "Define your Goal",
      editFormTitle: "Edit Goal",
      goalLabel: "What do you want to achieve?",
      deadlineLabel: "When is your deadline?",
      milestonesLabel: "Roadmap Milestones",
      addStepPlaceholder: "Add a milestone (e.g. Run 2km)",
      addStepBtn: "Add Milestone",
      saveGoal: "Launch Goal",
      updateGoal: "Update Goal",
      cancel: "Cancel",
      daysLeft: "days left",
      overdue: "Overdue",
      today: "Due Today",
      progress: "Progress",
      deleteGoal: "Delete Goal",
      editGoal: "Edit Goal",
      noGoals: "No active goals. Start your journey today!",
      stepDate: "Date",
      milestoneCount: "Milestones",
      stepsAdded: "steps added",
      errorDeadline: "Milestone date cannot be after the goal deadline.",
      errorDeadlineMain: "Deadline cannot be before existing milestones.",
      errorFillFields: "Please enter a title and date for the milestone.",
      goalSaved: "Goal saved successfully!"
    },
    de: {
      title: "Ziele",
      subtitle: "Verwirkliche deine Vision, Schritt für Schritt.",
      createBtn: "Neues Ziel erstellen",
      activeGoals: "Aktive Ziele",
      completedGoals: "Erreicht",
      formTitle: "Definiere dein Ziel",
      editFormTitle: "Ziel bearbeiten",
      goalLabel: "Was möchtest du erreichen?",
      deadlineLabel: "Bis wann?",
      milestonesLabel: "Meilensteine",
      addStepPlaceholder: "Meilenstein hinzufügen (z.B. 2km laufen)",
      addStepBtn: "Hinzufügen",
      saveGoal: "Ziel starten",
      updateGoal: "Ziel aktualisieren",
      cancel: "Abbrechen",
      daysLeft: "Tage übrig",
      overdue: "Überfällig",
      today: "Heute fällig",
      progress: "Fortschritt",
      deleteGoal: "Ziel löschen",
      editGoal: "Ziel bearbeiten",
      noGoals: "Keine aktiven Ziele. Starte deine Reise heute!",
      stepDate: "Datum",
      milestoneCount: "Meilensteine",
      stepsAdded: "Schritte hinzugefügt",
      errorDeadline: "Meilenstein darf nicht nach dem Zieldatum liegen.",
      errorDeadlineMain: "Deadline darf nicht vor den Meilensteinen liegen.",
      errorFillFields: "Bitte Titel und Datum für den Meilenstein eingeben.",
      goalSaved: "Ziel erfolgreich gespeichert!"
    }
  };
  const t = texts[lang];
  const locale = lang === 'de' ? de : enUS;

  // --- Logic ---

  const resetForm = () => {
    setTitle('');
    setDeadline('');
    setNewSteps([]);
    setEditingGoalId(null);
    setIsCreating(false);
    setTempStepTitle('');
    setTempStepDate('');
  };

  const showToast = (message: string, type: 'error' | 'success') => {
      setToast({ message, type });
  };

  const handleToggleTask = (task: Task) => {
    const updatedTasks = tasks.map(t => t.id === task.id ? { ...t, completed: !t.completed } : t);
    onUpdateTasks(updatedTasks);
  };

  const handleAddStepToForm = () => {
    if (!tempStepTitle || !tempStepDate) {
        showToast(t.errorFillFields, 'error');
        return;
    }

    // Validation: Step date cannot be after deadline
    if (deadline) {
        if (isAfter(parseISO(tempStepDate), parseISO(deadline))) {
            showToast(t.errorDeadline, 'error');
            return;
        }
    }

    setNewSteps([...newSteps, { 
        title: tempStepTitle, 
        date: tempStepDate, 
        completed: false 
    }]);
    setTempStepTitle('');
    setTempStepDate('');
  };

  const handleDeadlineChange = (val: string) => {
      // Check if any existing steps are after this new deadline
      const hasInvalidSteps = newSteps.some(step => isAfter(parseISO(step.date), parseISO(val)));
      if (hasInvalidSteps) {
          showToast(t.errorDeadlineMain, 'error');
          return;
      }
      setDeadline(val);
  };

  const handleRemoveStepFromForm = (index: number) => {
    setNewSteps(newSteps.filter((_, i) => i !== index));
  };

  const handleSaveGoal = () => {
    if (!title || !deadline) return;

    const goalId = editingGoalId || Date.now().toString();
    const [y, m, d] = deadline.split('-').map(Number);
    const deadlineDate = new Date(y, m - 1, d); 
    deadlineDate.setHours(23, 59, 59, 999);

    // 1. Remove old linked tasks if editing (we will regenerate them)
    // This is the cleanest way to ensure sync between Goal Steps and global Tasks
    const cleanedTasks = editingGoalId 
        ? tasks.filter(t => !t.id.startsWith(`goal-task-${goalId}`) && !t.id.startsWith(`goal-deadline-${goalId}`))
        : [...tasks];

    // 2. Generate New Tasks list
    const generatedTasks: Task[] = [];

    // The Deadline Task
    generatedTasks.push({
      id: `goal-deadline-${goalId}`,
      title: `🏁 ${title}`, 
      completed: false, // Deadline task completion logic could be tied to progress, but for now manual
      date: deadlineDate,
      isRecurring: false,
      reminder: '1d_before'
    });

    // The Milestones
    // We map newSteps to actual Tasks. 
    // If we are editing, we try to preserve the 'completed' status from the form state.
    const goalSteps: Task[] = newSteps.map((step, idx) => {
        const [sy, sm, sd] = step.date.split('-').map(Number);
        const sDate = new Date(sy, sm - 1, sd);
        sDate.setHours(0,0,0,0);

        const taskId = `goal-task-${goalId}-${idx}`; // Stable ID based on index is okay here as we rewrite all

        const taskObj: Task = {
            id: taskId,
            title: step.title,
            completed: step.completed,
            date: sDate,
            isRecurring: false
        };
        
        generatedTasks.push(taskObj);
        return taskObj;
    });

    // Calculate Progress
    const completedCount = goalSteps.filter(s => s.completed).length;
    const progress = goalSteps.length > 0 ? (completedCount / goalSteps.length) * 100 : 0;

    const goalObj: Goal = {
      id: goalId,
      title: title,
      deadline: deadlineDate,
      steps: goalSteps, 
      progress: progress
    };

    if (editingGoalId) {
        onUpdateGoals(goals.map(g => g.id === goalId ? goalObj : g));
    } else {
        onUpdateGoals([...goals, goalObj]);
    }
    
    onUpdateTasks([...cleanedTasks, ...generatedTasks]);
    showToast(t.goalSaved, 'success');
    resetForm();
  };

  const handleEditGoal = (goal: Goal) => {
      setTitle(goal.title);
      setDeadline(format(new Date(goal.deadline), 'yyyy-MM-dd'));
      
      // Load steps into form state
      // We rely on the goal.steps (Task objects) to populate the form
      setNewSteps(goal.steps.map(s => ({
          id: s.id,
          title: s.title,
          date: format(new Date(s.date), 'yyyy-MM-dd'),
          completed: s.completed
      })));
      
      setEditingGoalId(goal.id);
      setIsCreating(true);
  };

  const handleDeleteGoal = (goalId: string) => {
    if (window.confirm("Delete this goal and all its tasks?")) {
        onUpdateGoals(goals.filter(g => g.id !== goalId));
        // Remove linked tasks
        const updatedTasks = tasks.filter(t => 
            !t.id.startsWith(`goal-deadline-${goalId}`) && 
            !t.id.startsWith(`goal-task-${goalId}`)
        );
        onUpdateTasks(updatedTasks);
    }
  };

  const toggleGoalExpansion = (id: string) => {
      setExpandedGoalId(expandedGoalId === id ? null : id);
  };

  // --- Render Helpers ---

  // Sort goals by deadline
  const sortedGoals = [...goals].sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  const getDaysLeft = (date: Date) => {
    const diff = differenceInDays(date, new Date());
    if (isPast(date) && !isToday(date)) return t.overdue;
    if (isToday(date)) return t.today;
    return `${diff} ${t.daysLeft}`;
  };

  // Get tasks linked to a specific goal
  const getGoalTasks = (goalId: string) => {
      // Logic: Find tasks that belong to this goal.
      // Note: Goal.steps is the source of truth for steps, but we also check global tasks for the deadline task.
      const deadlineTask = tasks.find(t => t.id === `goal-deadline-${goalId}`);
      
      // We use the goal object's steps to ensure we have the correct order/structure, 
      // but we should check the global 'tasks' array to see if their completion status changed externally (e.g. from dashboard).
      // However, currently `Goals` component is passed `tasks` prop.
      
      const linkedSteps = goals.find(g => g.id === goalId)?.steps.map(step => {
          // Find current status in global tasks list if possible, otherwise use stored step
          const currentTask = tasks.find(t => t.id === step.id);
          return currentTask || step;
      }) || [];

      // Sort by date
      const all = deadlineTask ? [...linkedSteps, deadlineTask] : linkedSteps;
      return all.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  return (
    <div className="pb-24 relative">
      
      {/* --- WIDE ERROR/SUCCESS TOAST --- */}
      {toast && (
        <div className="fixed bottom-24 left-4 right-4 md:left-1/2 md:right-auto md:w-full md:max-w-2xl md:-translate-x-1/2 bg-zinc-800 dark:bg-white text-white dark:text-zinc-900 px-6 py-4 rounded-2xl shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-4 duration-300 flex items-center gap-4 border border-white/10">
            {toast.type === 'error' ? (
                 <AlertTriangle className="w-6 h-6 text-yellow-500 shrink-0" />
            ) : (
                 <CheckCircle className="w-6 h-6 text-green-500 shrink-0" />
            )}
            <span className="font-bold text-sm md:text-base flex-1 leading-snug break-words">{toast.message}</span>
            <button onClick={() => setToast(null)} className="p-1 hover:bg-white/10 dark:hover:bg-black/10 rounded-full transition-colors shrink-0">
                <X size={20} />
            </button>
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
          <h2 className="text-2xl font-bold text-boss-dark dark:text-white flex items-center gap-2">
            <Target className="text-boss-primary" /> 
            {t.title}
          </h2>
          <p className="text-sm text-boss-muted mt-1">{t.subtitle}</p>
      </div>

      {/* Action Bar */}
      {!isCreating && (
          <button 
            onClick={() => setIsCreating(true)}
            className="w-full py-4 bg-gradient-to-r from-boss-primary to-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-boss-primary/20 flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform"
          >
              <Plus size={20} />
              {t.createBtn}
          </button>
      )}

      {/* Creation/Edit Form */}
      {isCreating && (
          <div className="bg-white dark:bg-boss-darkcard p-6 rounded-3xl shadow-xl border border-boss-secondary/20 dark:border-zinc-800 animate-in slide-in-from-top-4 duration-300">
              <div className="flex justify-between items-center mb-6">
                  <h3 className="font-bold text-lg text-boss-dark dark:text-white">{editingGoalId ? t.editFormTitle : t.formTitle}</h3>
                  <button onClick={resetForm} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full text-boss-muted">
                      <X size={20} />
                  </button>
              </div>

              <div className="space-y-5">
                  {/* Step 1: Basics */}
                  <div className="space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-boss-muted uppercase mb-1">{t.goalLabel}</label>
                          <input 
                              type="text" 
                              value={title}
                              onChange={(e) => setTitle(e.target.value)}
                              placeholder="e.g. Save $5,000"
                              className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border-none focus:ring-2 focus:ring-boss-primary dark:text-white"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-boss-muted uppercase mb-1">{t.deadlineLabel}</label>
                          <input 
                              type="date" 
                              value={deadline}
                              onChange={(e) => handleDeadlineChange(e.target.value)}
                              className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border-none focus:ring-2 focus:ring-boss-primary dark:text-white"
                          />
                      </div>
                  </div>

                  {/* Step 2: Milestones */}
                  <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
                      <div className="flex justify-between items-center mb-2">
                        <label className="text-xs font-bold text-boss-muted uppercase">{t.milestonesLabel}</label>
                        <span className="text-xs bg-boss-secondary/10 text-boss-secondary px-2 py-0.5 rounded-full font-bold">{newSteps.length} {t.stepsAdded}</span>
                      </div>
                      
                      {/* Added Steps List */}
                      {newSteps.length > 0 && (
                          <div className="mb-4 space-y-2">
                              {newSteps.map((step, idx) => (
                                  <div key={idx} className="flex items-center justify-between p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl border border-indigo-100 dark:border-indigo-900/30">
                                      <div className="flex items-center gap-3">
                                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step.completed ? 'bg-green-100 text-green-600' : 'bg-indigo-100 text-indigo-600'}`}>
                                              {step.completed ? <CheckCircle size={14}/> : idx + 1}
                                          </div>
                                          <div>
                                              <p className="font-bold text-sm text-boss-dark dark:text-white">{step.title}</p>
                                              <p className="text-xs text-boss-muted">{step.date}</p>
                                          </div>
                                      </div>
                                      <button onClick={() => handleRemoveStepFromForm(idx)} className="text-zinc-400 hover:text-red-500">
                                          <Trash2 size={16} />
                                      </button>
                                  </div>
                              ))}
                              {/* Connector Line Visualization */}
                              <div className="flex justify-center">
                                  <div className="h-4 w-0.5 bg-zinc-200 dark:bg-zinc-700"></div>
                              </div>
                              <div className="text-center text-xs font-bold text-boss-muted uppercase tracking-wider">
                                  🏁 Deadline
                              </div>
                          </div>
                      )}

                      {/* Add Step Input */}
                      <div className="flex gap-2 items-start mt-2">
                          <div className="flex-1 space-y-2">
                              <input 
                                  type="text" 
                                  value={tempStepTitle}
                                  onChange={(e) => setTempStepTitle(e.target.value)}
                                  placeholder={t.addStepPlaceholder}
                                  className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border-none text-sm dark:text-white"
                              />
                              <div className="flex items-center gap-2">
                                  <Calendar size={16} className="text-boss-muted" />
                                  <input 
                                      type="date"
                                      value={tempStepDate}
                                      onChange={(e) => setTempStepDate(e.target.value)}
                                      className="flex-1 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border-none text-xs dark:text-white"
                                  />
                              </div>
                          </div>
                          <button 
                              onClick={handleAddStepToForm}
                              className="p-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl hover:opacity-90 active:scale-95 transition-all"
                          >
                              <Plus size={20} />
                          </button>
                      </div>
                  </div>

                  <div className="pt-4 flex gap-3">
                      <button 
                        onClick={resetForm}
                        className="flex-1 py-3 text-boss-muted font-bold hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl transition-colors"
                      >
                          {t.cancel}
                      </button>
                      <button 
                        onClick={handleSaveGoal}
                        disabled={!title || !deadline}
                        className="flex-1 py-3 bg-boss-primary text-white font-bold rounded-xl shadow-lg disabled:opacity-50"
                      >
                          {editingGoalId ? t.updateGoal : t.saveGoal}
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* Goal List */}
      <div className="mt-8 space-y-6">
          {sortedGoals.length === 0 && !isCreating && (
              <div className="text-center py-12 px-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800">
                  <Trophy size={48} className="mx-auto text-zinc-300 mb-4" />
                  <p className="text-boss-muted font-medium">{t.noGoals}</p>
              </div>
          )}

          {sortedGoals.map(goal => {
              const isExpanded = expandedGoalId === goal.id;
              const daysLeft = getDaysLeft(new Date(goal.deadline));
              const goalTasks = getGoalTasks(goal.id);
              const isCompleted = goal.progress === 100;
              
              const completedSteps = goal.steps.filter(s => s.completed).length;
              const totalSteps = goal.steps.length;

              return (
                  <div key={goal.id} className="bg-white dark:bg-boss-darkcard rounded-3xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 overflow-hidden transition-all duration-300">
                      
                      {/* Card Header */}
                      <div 
                        className="p-5 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                        onClick={() => toggleGoalExpansion(goal.id)}
                      >
                          <div className="flex justify-between items-start mb-4">
                              <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                      {isCompleted && <CheckCircle className="text-green-500 w-5 h-5" />}
                                      <h3 className={`font-bold text-lg text-boss-dark dark:text-white ${isCompleted ? 'line-through opacity-60' : ''}`}>{goal.title}</h3>
                                  </div>
                                  <div className="flex items-center gap-3 text-xs font-bold">
                                      <span className={`px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 ${isPast(new Date(goal.deadline)) && !isCompleted ? 'text-red-500' : 'text-boss-muted'}`}>
                                          <Clock size={12} className="inline mr-1 -mt-0.5" />
                                          {daysLeft}
                                      </span>
                                      <span className="text-boss-primary">{goal.steps.length} {t.milestoneCount}</span>
                                  </div>
                              </div>
                              
                              {/* Progress Ring - Adjusted SVG */}
                              <div className="relative w-14 h-14 flex items-center justify-center">
                                  <svg className="w-full h-full" viewBox="0 0 48 48">
                                      <g transform="rotate(-90 24 24)">
                                        <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-zinc-100 dark:text-zinc-800" />
                                        <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" 
                                            className={`${isCompleted ? 'text-green-500' : 'text-boss-primary'}`}
                                            strokeDasharray={125.6}
                                            strokeDashoffset={125.6 - (125.6 * goal.progress) / 100}
                                            strokeLinecap="round"
                                        />
                                      </g>
                                      <text 
                                        x="50%" 
                                        y="50%" 
                                        dominantBaseline="central" 
                                        textAnchor="middle" 
                                        className="text-[10px] font-bold fill-boss-dark dark:fill-white"
                                      >
                                        {completedSteps}/{totalSteps}
                                      </text>
                                  </svg>
                              </div>
                          </div>

                          <div className="flex justify-between items-center">
                              <div className="flex -space-x-1">
                                  {/* Mini Preview of steps (dots) */}
                                  {goalTasks.filter(t => !t.id.includes('deadline')).slice(0, 5).map((t, i) => (
                                      <div key={i} className={`w-2 h-2 rounded-full ring-2 ring-white dark:ring-boss-darkcard ${t.completed ? 'bg-green-500' : 'bg-zinc-200 dark:bg-zinc-700'}`}></div>
                                  ))}
                              </div>
                              {isExpanded ? <ChevronUp size={20} className="text-boss-muted" /> : <ChevronDown size={20} className="text-boss-muted" />}
                          </div>
                      </div>

                      {/* Expanded Roadmap Timeline */}
                      {isExpanded && (
                          <div className="bg-zinc-50 dark:bg-black/20 p-5 border-t border-zinc-100 dark:border-zinc-800">
                              <div className="flex justify-between items-center mb-4">
                                <h4 className="text-xs font-bold text-boss-muted uppercase tracking-wider">{t.milestonesLabel}</h4>
                                <button 
                                    onClick={() => handleEditGoal(goal)} 
                                    className="flex items-center gap-1 text-xs font-bold text-boss-primary hover:text-boss-dark px-2 py-1 rounded hover:bg-boss-primary/10 transition-colors"
                                >
                                    <Pencil size={12} /> {t.editGoal}
                                </button>
                              </div>
                              
                              <div className="relative space-y-0">
                                  {/* Vertical Line */}
                                  <div className="absolute left-3 top-2 bottom-4 w-0.5 bg-zinc-200 dark:bg-zinc-800"></div>

                                  {goalTasks.map((task) => {
                                      const isDeadline = task.id.includes('goal-deadline');
                                      return (
                                          <div 
                                            key={task.id} 
                                            className="relative flex items-start gap-4 pb-6 last:pb-0 group cursor-pointer"
                                            onClick={() => handleToggleTask(task)}
                                          >
                                              {/* Timeline Node */}
                                              <div className={`
                                                  relative z-10 w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white dark:bg-boss-darkcard transition-colors
                                                  ${task.completed 
                                                      ? 'border-green-500 text-green-500' 
                                                      : isDeadline 
                                                          ? 'border-boss-primary text-boss-primary' 
                                                          : 'border-zinc-300 dark:border-zinc-600 text-transparent group-hover:border-zinc-400'}
                                              `}>
                                                  {task.completed && <CheckCircle size={14} className="fill-current" />}
                                                  {!task.completed && isDeadline && <Flag size={12} className="fill-current" />}
                                                  {!task.completed && !isDeadline && <div className="w-1.5 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-600"></div>}
                                              </div>

                                              {/* Content */}
                                              <div className="flex-1 bg-white dark:bg-boss-darkcard p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 shadow-sm transition-all group-hover:border-boss-primary/30">
                                                  <div className="flex justify-between items-start">
                                                      <div>
                                                          <h5 className={`font-bold text-sm ${task.completed ? 'text-zinc-400 line-through' : 'text-boss-dark dark:text-white'}`}>
                                                              {task.title}
                                                          </h5>
                                                          <p className="text-xs text-boss-muted mt-0.5 flex items-center gap-1">
                                                              <Calendar size={10} />
                                                              {format(new Date(task.date), 'd. MMM yyyy', { locale })}
                                                          </p>
                                                      </div>
                                                  </div>
                                              </div>
                                          </div>
                                      );
                                  })}
                              </div>

                              <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-zinc-700/50 flex justify-end">
                                  <button 
                                      onClick={() => handleDeleteGoal(goal.id)}
                                      className="text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 px-3 py-2 rounded-lg transition-colors flex items-center gap-1"
                                  >
                                      <Trash2 size={14} />
                                      {t.deleteGoal}
                                  </button>
                              </div>
                          </div>
                      )}
                  </div>
              );
          })}
      </div>
    </div>
  );
};

export default Goals;