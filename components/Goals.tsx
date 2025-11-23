import React, { useState } from 'react';
import { Target, Wand2, ArrowRight, Pencil, Trash2, CheckCircle, Circle, Save, X, Check } from 'lucide-react';
import { Goal, Task } from '../types';
import { generateGoalPlan } from '../services/geminiService';
import { format } from 'date-fns';

interface GoalsProps {
  goals: Goal[];
  onUpdateGoals: (goals: Goal[]) => void;
  tasks: Task[];
  onUpdateTasks: (tasks: Task[]) => void;
  lang: 'en' | 'de';
}

const Goals: React.FC<GoalsProps> = ({ goals, onUpdateGoals, tasks, onUpdateTasks, lang }) => {
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [generating, setGenerating] = useState(false);
  
  // State to manage input type for proper placeholder display on all devices
  const [dateInputType, setDateInputType] = useState<'text' | 'date'>('text');

  // Editing state
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDeadline, setEditDeadline] = useState('');

  // Deleting state
  const [deletingGoalId, setDeletingGoalId] = useState<string | null>(null);

  const texts = {
    en: {
      title: "Goals",
      placeholder: "e.g. Run a 5k",
      generate: "Generate Plan",
      add: "Set Goal",
      myGoals: "My Goals",
      deadlinePlaceholder: "Deadline",
      active: "Active",
      achieved: "Achieved",
      update: "Update",
      cancel: "Cancel",
      sure: "Sure?"
    },
    de: {
      title: "Ziele",
      placeholder: "z.B. 5k Lauf",
      generate: "Plan erstellen",
      add: "Ziel setzen",
      myGoals: "Meine Ziele",
      deadlinePlaceholder: "Frist",
      active: "Aktiv",
      achieved: "Erreicht",
      update: "Aktualisieren",
      cancel: "Abbrechen",
      sure: "Sicher?"
    }
  };
  const t = texts[lang];

  const handleCreateGoal = async () => {
    if (!title || !deadline) return;
    setGenerating(true);

    // Pass title and deadline to the AI service
    const plan = await generateGoalPlan(title, deadline, lang);
    
    const goalId = Date.now().toString();
    
    // Create deadline date (end of that day)
    const deadlineDate = new Date(deadline);
    deadlineDate.setHours(23, 59, 59, 999);

    const newGoal: Goal = {
      id: goalId,
      title: title,
      deadline: deadlineDate,
      steps: [], // Steps managed in tasks list
      progress: 0
    };

    // 1. Add Goal
    onUpdateGoals([...goals, newGoal]);

    const newTasks: Task[] = [];

    // 2. Add the explicit Deadline Task linked by ID prefix
    newTasks.push({
      id: `goal-deadline-${goalId}`,
      title: `🏁 DEADLINE: ${title}`,
      completed: false,
      date: deadlineDate,
      isRecurring: false
    });

    // 3. Add AI generated steps as tasks linked by ID prefix
    if (plan.steps && Array.isArray(plan.steps)) {
      const aiTasks = plan.steps.map((step: any, index: number) => {
        let taskDate: Date;
        
        if (step.date) {
            // Parse YYYY-MM-DD manually to ensure local time (avoid UTC conversion shifts)
            const parts = step.date.split('-');
            if (parts.length === 3) {
                // new Date(year, monthIndex, day)
                taskDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
            } else {
                taskDate = new Date();
                taskDate.setDate(taskDate.getDate() + (index + 1));
            }
        } else {
            // Fallback
            taskDate = new Date();
            taskDate.setDate(taskDate.getDate() + (index + 1));
        }
        
        // Set to start of day to match calendar expectations
        taskDate.setHours(0, 0, 0, 0);
        
        // Constraint: Task cannot be after deadline
        if (taskDate > deadlineDate) {
            taskDate = new Date(deadlineDate);
            taskDate.setHours(0, 0, 0, 0);
        }

        return {
          id: `goal-task-${goalId}-${index}`,
          title: lang === 'de' ? (step.title_de || step.title_en) : (step.title_en || step.title_de),
          completed: false,
          date: taskDate, 
          isRecurring: false,
          translations: {
            en: step.title_en,
            de: step.title_de
          }
        };
      });
      newTasks.push(...aiTasks);
    }

    onUpdateTasks([...tasks, ...newTasks]);

    setTitle('');
    setDeadline('');
    setGenerating(false);
  };

  const initiateDelete = (e: React.MouseEvent, goalId: string) => {
    e.stopPropagation();
    setDeletingGoalId(goalId);
    // Stop editing if we are deleting
    if (editingGoalId === goalId) setEditingGoalId(null);
  };

  const confirmDelete = (e: React.MouseEvent, goalId: string) => {
    e.stopPropagation();

    // Remove goal
    onUpdateGoals(goals.filter(g => g.id !== goalId));

    // Remove all associated tasks
    const updatedTasks = tasks.filter(t => 
        !t.id.startsWith(`goal-deadline-${goalId}`) && 
        !t.id.startsWith(`goal-task-${goalId}`)
    );
    onUpdateTasks(updatedTasks);
    
    setDeletingGoalId(null);
  };

  const cancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingGoalId(null);
  };

  const handleToggleGoalStatus = (e: React.MouseEvent, goal: Goal) => {
    e.stopPropagation();
    const isComplete = goal.progress === 100;
    const newProgress = isComplete ? 0 : 100;

    // Update goal progress
    const updatedGoals = goals.map(g => g.id === goal.id ? { ...g, progress: newProgress } : g);
    onUpdateGoals(updatedGoals);

    // Automatically check/uncheck the deadline task in calendar
    const updatedTasks = tasks.map(t => {
        if (t.id === `goal-deadline-${goal.id}`) {
            return { ...t, completed: newProgress === 100 };
        }
        return t;
    });
    onUpdateTasks(updatedTasks);
  };

  const startEditing = (e: React.MouseEvent, goal: Goal) => {
    e.stopPropagation();
    setEditingGoalId(goal.id);
    setEditTitle(goal.title);
    setEditDeadline(format(new Date(goal.deadline), 'yyyy-MM-dd'));
    setDeletingGoalId(null);
  };

  const saveEdit = (goalId: string) => {
    const newDeadlineDate = new Date(editDeadline);
    newDeadlineDate.setHours(23, 59, 59, 999);

    // Update Goal
    const updatedGoals = goals.map(g => g.id === goalId ? { 
        ...g, 
        title: editTitle, 
        deadline: newDeadlineDate 
    } : g);
    onUpdateGoals(updatedGoals);

    // Update Deadline Task
    const updatedTasks = tasks.map(t => {
        if (t.id === `goal-deadline-${goalId}`) {
            return { 
                ...t, 
                title: `🏁 DEADLINE: ${editTitle}`,
                date: newDeadlineDate
            };
        }
        return t;
    });
    onUpdateTasks(updatedTasks);

    setEditingGoalId(null);
  };

  return (
    <div className="pb-20">
      <h2 className="text-2xl font-bold mb-6 text-boss-dark dark:text-white">{t.title}</h2>

      <div className="bg-gradient-to-br from-boss-dark to-boss-primary p-6 rounded-2xl text-white shadow-lg mb-8">
        <Target className="w-8 h-8 mb-4 opacity-80" />
        <h3 className="text-xl font-bold mb-2">Dream Big!</h3>
        <p className="opacity-90 text-sm mb-6">Set a goal, pick a deadline, and let AI break it down into daily steps for you.</p>
        
        <div className="space-y-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.placeholder}
            className="w-full p-4 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 placeholder-white/60 text-white focus:outline-none focus:ring-2 focus:ring-white"
          />
          
          <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
            <div className="relative flex-1 min-w-0 group">
                <input
                    type={deadline || dateInputType === 'date' ? 'date' : 'text'}
                    onFocus={() => setDateInputType('date')}
                    onBlur={() => !deadline && setDateInputType('text')}
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full p-3 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 focus:outline-none focus:ring-2 focus:ring-white h-[48px]"
                    style={{ 
                      color: 'white',
                      colorScheme: 'dark'
                    }}
                />
                {/* Custom Placeholder: Only visible when empty and NOT in date mode */}
                {!deadline && dateInputType === 'text' && (
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60 pointer-events-none text-sm whitespace-nowrap overflow-hidden text-ellipsis max-w-[90%]">
                        {t.deadlinePlaceholder}
                    </span>
                )}
            </div>
            
            <button 
                onClick={handleCreateGoal}
                disabled={generating || !title || !deadline}
                className="bg-white text-boss-primary h-[48px] px-6 rounded-xl font-bold shadow-sm disabled:opacity-50 flex items-center justify-center hover:bg-opacity-90 transition-all shrink-0"
            >
                {generating ? <Wand2 className="w-6 h-6 animate-spin" /> : <ArrowRight className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      <h3 className="font-bold text-lg mb-4 text-boss-dark dark:text-zinc-200">{t.myGoals}</h3>
      <div className="space-y-4">
        {goals.length === 0 && (
            <div className="text-center py-8 text-boss-muted text-sm">
                No active goals. Start by setting one above!
            </div>
        )}
        {goals.map(goal => {
            const isEditing = editingGoalId === goal.id;
            const isComplete = goal.progress === 100;
            const isDeleting = deletingGoalId === goal.id;

            return (
              <div key={goal.id} className={`bg-white dark:bg-boss-darkcard p-5 rounded-2xl shadow-sm border transition-all ${isComplete ? 'border-green-200 dark:border-green-900/30 opacity-80' : 'border-boss-secondary/30 dark:border-zinc-800'}`}>
                
                {isEditing ? (
                    // Edit Mode
                    <div className="space-y-3 animate-in fade-in">
                        <input 
                            value={editTitle} 
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-boss-dark dark:text-white"
                        />
                        <input 
                            type="date"
                            value={editDeadline} 
                            onChange={(e) => setEditDeadline(e.target.value)}
                            className="w-full p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-boss-dark dark:text-white"
                        />
                        <div className="flex gap-2">
                             <button onClick={() => saveEdit(goal.id)} className="flex-1 bg-boss-primary text-white py-2 rounded-lg flex justify-center items-center gap-1"><Save size={16}/> {t.update}</button>
                             <button onClick={() => setEditingGoalId(null)} className="bg-zinc-100 dark:bg-zinc-800 text-boss-muted px-4 rounded-lg"><X size={16}/></button>
                        </div>
                    </div>
                ) : (
                    // View Mode
                    <div>
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex-1 mr-4">
                                <div className="flex items-center gap-2 mb-1">
                                    <button 
                                        type="button"
                                        onClick={(e) => handleToggleGoalStatus(e, goal)}
                                    >
                                        {isComplete ? (
                                            <CheckCircle className="w-6 h-6 text-green-500 fill-green-50" />
                                        ) : (
                                            <Circle className="w-6 h-6 text-boss-secondary hover:text-boss-primary" />
                                        )}
                                    </button>
                                    <h4 className={`font-bold text-lg leading-tight ${isComplete ? 'line-through text-zinc-400' : 'text-boss-dark dark:text-white'}`}>{goal.title}</h4>
                                </div>
                                <p className="text-xs text-boss-muted pl-8">
                                    {t.deadlinePlaceholder}: {new Date(goal.deadline).toLocaleDateString()}
                                </p>
                            </div>
                            
                            {/* Action Buttons */}
                            {isDeleting ? (
                                <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 px-2 py-1.5 rounded-xl animate-in fade-in slide-in-from-right duration-200">
                                    <span className="text-xs text-red-500 font-bold">{t.sure}</span>
                                    <button 
                                        type="button"
                                        onClick={(e) => confirmDelete(e, goal.id)} 
                                        className="p-1 bg-red-500 text-white rounded shadow-sm hover:bg-red-600 transition-colors"
                                    >
                                        <Check size={14} />
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={cancelDelete} 
                                        className="p-1 bg-white dark:bg-zinc-800 text-zinc-500 rounded border border-zinc-200 dark:border-zinc-700 shadow-sm hover:bg-zinc-50 transition-colors"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex gap-1">
                                    <button 
                                        type="button"
                                        onClick={(e) => startEditing(e, goal)} 
                                        className="p-2 text-boss-muted hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                                    >
                                        <Pencil size={16} />
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={(e) => initiateDelete(e, goal.id)} 
                                        className="p-2 text-boss-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            )}
                        </div>
                        
                        {/* Status Badge & Bar */}
                        <div className="flex items-center justify-between mt-4">
                             <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase ${isComplete ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' : 'bg-boss-secondary/10 text-boss-secondary'}`}>
                                 {isComplete ? t.achieved : t.active}
                             </span>
                             <div className="flex-1 ml-3 bg-zinc-100 dark:bg-zinc-800 rounded-full h-2">
                                <div 
                                    className={`h-2 rounded-full transition-all duration-500 ${isComplete ? 'bg-green-500' : 'bg-boss-primary'}`} 
                                    style={{ width: `${goal.progress}%` }}
                                ></div>
                             </div>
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