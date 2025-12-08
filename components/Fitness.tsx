import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Dumbbell, Save, History, Play, CheckCircle, List, X, AlertTriangle, ChevronLeft, ChevronRight, RotateCcw, BarChart2, Calendar as CalIcon, Trophy, LayoutTemplate, User, Filter, Trash2, Check, Lightbulb, Pencil, ArrowUp, ArrowDown } from 'lucide-react';
import { format, addDays, addWeeks, addMonths, isSameDay, isSameMonth, isWithinInterval, eachDayOfInterval, differenceInDays } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { BarChart, Bar, XAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts';
import { Workout, Exercise, WorkoutPlan, ExerciseSet } from '../types';

// Helper to handle week starts consistently (Monday start)
const getStartOfWeek = (date: Date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getEndOfWeek = (date: Date) => {
  const start = getStartOfWeek(date);
  const end = new Date(start);
  end.setDate(end.getDate() + 6); 
  end.setHours(23, 59, 59, 999);
  return end;
};

const getStartOfMonth = (date: Date) => {
  return new Date(date.getFullYear(), date.getMonth(), 1);
};

const getEndOfMonth = (date: Date) => {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
};

// Pre-defined Template Workouts
const TEMPLATE_PLANS: WorkoutPlan[] = [
  // --- FULL BODY ---
  {
    id: 'full-body-mix',
    name: 'Full Body (Mixed)',
    category: 'full',
    equipment: 'dumbbells',
    exercises: [
      { name: 'Goblet Squats', sets: 3, reps: 12, weight: 10 },
      { name: 'Push Ups', sets: 3, reps: 10, weight: 0 },
      { name: 'Dumbbell Rows', sets: 3, reps: 12, weight: 8 },
      { name: 'Plank (seconds)', sets: 3, reps: 30, weight: 0 },
      { name: 'Walking Lunges', sets: 3, reps: 12, weight: 0 },
      { name: 'Dumbbell Shoulder Press', sets: 3, reps: 10, weight: 8 },
      { name: 'Glute Bridges', sets: 3, reps: 15, weight: 0 },
      { name: 'Russian Twists', sets: 3, reps: 20, weight: 5 }
    ]
  },
  
  // --- UPPER BODY ---
  {
    id: 'upper-none',
    name: 'Upper Body (No Equip)',
    category: 'upper',
    equipment: 'none',
    exercises: [
      { name: 'Push Ups', sets: 3, reps: 12, weight: 0 },
      { name: 'Tricep Dips (Chair)', sets: 3, reps: 10, weight: 0 },
      { name: 'Pike Push Ups', sets: 3, reps: 8, weight: 0 },
      { name: 'Superman Hold (sec)', sets: 3, reps: 30, weight: 0 },
      { name: 'Arm Circles (Forward)', sets: 2, reps: 30, weight: 0 },
      { name: 'Arm Circles (Backward)', sets: 2, reps: 30, weight: 0 },
      { name: 'Diamond Push Ups', sets: 3, reps: 8, weight: 0 },
      { name: 'Plank Shoulder Taps', sets: 3, reps: 20, weight: 0 },
      { name: 'Doorframe Rows', sets: 3, reps: 12, weight: 0 }
    ]
  },
  {
    id: 'upper-db',
    name: 'Upper Body Power (DB)',
    category: 'upper',
    equipment: 'dumbbells',
    exercises: [
      { name: 'Dumbbell Bench Press', sets: 4, reps: 8, weight: 20 },
      { name: 'Overhead Press', sets: 3, reps: 10, weight: 15 },
      { name: 'Bent Over Rows', sets: 3, reps: 10, weight: 20 },
      { name: 'Bicep Curls', sets: 3, reps: 12, weight: 10 },
      { name: 'Tricep Kickbacks', sets: 3, reps: 12, weight: 8 },
      { name: 'Lateral Raises', sets: 3, reps: 15, weight: 5 },
      { name: 'Chest Flys', sets: 3, reps: 12, weight: 10 },
      { name: 'Shrugs', sets: 3, reps: 15, weight: 20 }
    ]
  },
  {
    id: 'upper-band',
    name: 'Upper Sculpt (TheraBand)',
    category: 'upper',
    equipment: 'band',
    exercises: [
      { name: 'Band Pull Aparts', sets: 3, reps: 15, weight: 0 },
      { name: 'Banded Rows', sets: 3, reps: 12, weight: 0 },
      { name: 'Banded Overhead Press', sets: 3, reps: 12, weight: 0 },
      { name: 'Band Bicep Curls', sets: 3, reps: 15, weight: 0 },
      { name: 'Band Tricep Extensions', sets: 3, reps: 15, weight: 0 },
      { name: 'Face Pulls', sets: 3, reps: 15, weight: 0 },
      { name: 'Banded Lateral Raises', sets: 3, reps: 15, weight: 0 },
      { name: 'Banded Push Ups', sets: 3, reps: 10, weight: 0 }
    ]
  },

  // --- LOWER BODY ---
  {
    id: 'lower-none',
    name: 'Legs & Glutes (No Equip)',
    category: 'lower',
    equipment: 'none',
    exercises: [
      { name: 'Air Squats', sets: 3, reps: 20, weight: 0 },
      { name: 'Reverse Lunges', sets: 3, reps: 12, weight: 0 },
      { name: 'Glute Bridges', sets: 3, reps: 15, weight: 0 },
      { name: 'Calf Raises', sets: 3, reps: 20, weight: 0 },
      { name: 'Side Lunges', sets: 3, reps: 12, weight: 0 },
      { name: 'Step-Ups (Chair)', sets: 3, reps: 10, weight: 0 },
      { name: 'Curtsy Lunges', sets: 3, reps: 12, weight: 0 },
      { name: 'Wall Sit (seconds)', sets: 3, reps: 45, weight: 0 }
    ]
  },
  {
    id: 'lower-db',
    name: 'Lower Body Burn (DB)',
    category: 'lower',
    equipment: 'dumbbells',
    exercises: [
      { name: 'Dumbbell Deadlift', sets: 3, reps: 10, weight: 30 },
      { name: 'Goblet Squats', sets: 3, reps: 12, weight: 15 },
      { name: 'Walking Lunges', sets: 3, reps: 12, weight: 10 },
      { name: 'Calf Raises (Weighted)', sets: 4, reps: 15, weight: 15 },
      { name: 'Bulgarian Split Squats', sets: 3, reps: 8, weight: 10 },
      { name: 'Dumbbell RDL', sets: 3, reps: 10, weight: 25 },
      { name: 'Weighted Step-Ups', sets: 3, reps: 10, weight: 10 },
      { name: 'Glute Bridge (Weighted)', sets: 3, reps: 15, weight: 20 }
    ]
  },
  {
    id: 'lower-band',
    name: 'Booty Band Blast',
    category: 'lower',
    equipment: 'band',
    exercises: [
      { name: 'Banded Squats', sets: 3, reps: 15, weight: 0 },
      { name: 'Banded Glute Bridges', sets: 3, reps: 20, weight: 0 },
      { name: 'Clamshells (Right)', sets: 3, reps: 15, weight: 0 },
      { name: 'Clamshells (Left)', sets: 3, reps: 15, weight: 0 },
      { name: 'Lateral Band Walk', sets: 3, reps: 20, weight: 0 },
      { name: 'Donkey Kicks', sets: 3, reps: 15, weight: 0 },
      { name: 'Seated Abductions', sets: 3, reps: 20, weight: 0 },
      { name: 'Lying Leg Curls (Banded)', sets: 3, reps: 12, weight: 0 }
    ]
  },

  // --- ABS ---
  {
    id: 'abs-none',
    name: 'Core Crusher (No Equip)',
    category: 'abs',
    equipment: 'none',
    exercises: [
      { name: 'Crunches', sets: 3, reps: 20, weight: 0 },
      { name: 'Leg Raises', sets: 3, reps: 15, weight: 0 },
      { name: 'Plank (seconds)', sets: 3, reps: 45, weight: 0 },
      { name: 'Bicycle Crunches', sets: 3, reps: 20, weight: 0 },
      { name: 'Mountain Climbers', sets: 3, reps: 30, weight: 0 },
      { name: 'Heel Touches', sets: 3, reps: 20, weight: 0 },
      { name: 'Dead Bug', sets: 3, reps: 12, weight: 0 },
      { name: 'Flutter Kicks', sets: 3, reps: 20, weight: 0 }
    ]
  },
  {
    id: 'abs-db',
    name: 'Weighted Core (DB)',
    category: 'abs',
    equipment: 'dumbbells',
    exercises: [
      { name: 'Russian Twists', sets: 3, reps: 20, weight: 5 },
      { name: 'Weighted Sit-ups', sets: 3, reps: 15, weight: 5 },
      { name: 'Side Bends (Right)', sets: 3, reps: 15, weight: 15 },
      { name: 'Side Bends (Left)', sets: 3, reps: 15, weight: 15 },
      { name: 'Weighted Leg Raises', sets: 3, reps: 10, weight: 2 },
      { name: 'Renegade Rows', sets: 3, reps: 10, weight: 10 },
      { name: 'Weighted Plank Hold', sets: 3, reps: 30, weight: 10 },
      { name: 'Woodchoppers (DB)', sets: 3, reps: 12, weight: 10 }
    ]
  },
  {
    id: 'abs-band',
    name: 'Anti-Rotation Core (Band)',
    category: 'abs',
    equipment: 'band',
    exercises: [
      { name: 'Pallof Press', sets: 3, reps: 12, weight: 0 },
      { name: 'Banded Woodchoppers (High)', sets: 3, reps: 12, weight: 0 },
      { name: 'Banded Woodchoppers (Low)', sets: 3, reps: 12, weight: 0 },
      { name: 'Banded Crunches', sets: 3, reps: 15, weight: 0 },
      { name: 'Standing Side Bends', sets: 3, reps: 15, weight: 0 },
      { name: 'Banded Bicycle', sets: 3, reps: 20, weight: 0 },
      { name: 'Anti-Rotation Walkout', sets: 3, reps: 5, weight: 0 },
      { name: 'Banded Dead Bug', sets: 3, reps: 12, weight: 0 }
    ]
  },
  {
    id: 'template-hiit',
    name: 'Quick HIIT',
    category: 'full',
    equipment: 'none',
    exercises: [
      { name: 'Jumping Jacks', sets: 4, reps: 50, weight: 0 },
      { name: 'Burpees', sets: 4, reps: 10, weight: 0 },
      { name: 'Mountain Climbers', sets: 4, reps: 40, weight: 0 },
      { name: 'High Knees', sets: 4, reps: 40, weight: 0 },
      { name: 'Jump Squats', sets: 4, reps: 15, weight: 0 },
      { name: 'Push Ups (Explosive)', sets: 4, reps: 10, weight: 0 },
      { name: 'Plank Jacks', sets: 4, reps: 20, weight: 0 },
      { name: 'Bicycle Crunches', sets: 4, reps: 30, weight: 0 }
    ]
  }
];

interface FitnessProps {
  workouts: Workout[];
  workoutPlans: WorkoutPlan[];
  onUpdateWorkouts: (workouts: Workout[]) => void;
  onUpdatePlans: (plans: WorkoutPlan[]) => void;
  lang: 'en' | 'de';
}

type HistoryViewMode = 'day' | 'week' | 'month';
type FilterCategory = 'all' | 'upper' | 'lower' | 'abs' | 'full';
type FilterEquipment = 'all' | 'none' | 'dumbbells' | 'band';

const Fitness: React.FC<FitnessProps> = ({ workouts, workoutPlans, onUpdateWorkouts, onUpdatePlans, lang }) => {
  // Tabs: Plans, Active, History
  const [activeTab, setActiveTab] = useState<'plans' | 'active' | 'history'>('plans');
  // Sub-view for Plans tab
  const [plansView, setPlansView] = useState<'custom' | 'templates'>('custom');
  
  // Template Filters
  const [filterCategory, setFilterCategory] = useState<FilterCategory>('all');
  const [filterEquipment, setFilterEquipment] = useState<FilterEquipment>('all');

  // Active Workout State
  const [activeWorkoutName, setActiveWorkoutName] = useState('');
  const [activeExercises, setActiveExercises] = useState<Exercise[]>([]);
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  // Manual Log State
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logDate, setLogDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [logName, setLogName] = useState('');
  const [logExercises, setLogExercises] = useState<Exercise[]>([]);
  const [isPlanSelectorOpen, setIsPlanSelectorOpen] = useState(false);

  // Create/Edit Plan State
  const [isCreatingPlan, setIsCreatingPlan] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanExercises, setNewPlanExercises] = useState<Exercise[]>([]);
  
  // History View State
  const [historyViewMode, setHistoryViewMode] = useState<HistoryViewMode>('week');
  const [historyDate, setHistoryDate] = useState(new Date());

  // Warning Toast State
  const [warningMessage, setWarningMessage] = useState<{text: string, type: 'warning' | 'info'} | null>(null);
  
  // Swipe State
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  
  // Temporary state for adding an exercise to a plan or active workout
  const [tempExercise, setTempExercise] = useState<Exercise>({ name: '', sets: 3, reps: 10, weight: 0 });

  const locale = lang === 'de' ? de : enUS;

  // Restore active workout from local storage if available (simple persistence within session)
  useEffect(() => {
    const savedActive = localStorage.getItem('activeWorkoutSession');
    if (savedActive) {
      const session = JSON.parse(savedActive);
      if (session.isActive) {
        setActiveWorkoutName(session.name);
        setActiveExercises(session.exercises);
        setIsWorkoutActive(true);
        setActiveTab('active');
      }
    }
  }, []);

  // Persist active workout
  useEffect(() => {
    localStorage.setItem('activeWorkoutSession', JSON.stringify({
      isActive: isWorkoutActive,
      name: activeWorkoutName,
      exercises: activeExercises
    }));
  }, [isWorkoutActive, activeWorkoutName, activeExercises]);

  const texts = {
    en: {
      title: "Fitness",
      plans: "Workouts",
      myPlans: "My Plans",
      templates: "Templates",
      active: "Active",
      history: "History",
      createPlan: "Create Plan",
      editPlan: "Edit Plan",
      start: "Start",
      planName: "Plan Name",
      addEx: "Add Exercise",
      savePlan: "Save Plan",
      updatePlan: "Update Plan",
      noPlans: "No custom plans yet.",
      finish: "Finish Workout",
      exerciseName: "Exercise Name",
      sets: "Sets",
      reps: "Reps",
      weight: "Weight (kg)",
      kg: "kg",
      activeTitle: "Current Session",
      emptyActive: "No workout active.",
      startEmpty: "Start Empty Workout",
      startFromPlan: "Select a plan or template!",
      completed: "Completed",
      cancel: "Cancel Workout",
      workoutSaved: "Workout Saved!",
      placeholderEx: "e.g. Squats",
      addExToPlan: "Add to Plan",
      noHistory: "No workout history yet.",
      noHistoryForDay: "No workouts logged for this day.",
      noHistoryForPeriod: "No workouts in this period.",
      workoutInProgressWarning: "Another workout is currently active",
      confirmCancel: "Are you sure? Progress will be lost.",
      yesCancel: "Yes, End It",
      noKeep: "No, Keep Going",
      jumpToToday: "Go to Today",
      tabs: { day: "Day", week: "Week", month: "Month" },
      totalWorkouts: "Workouts",
      totalVolume: "Volume",
      totalSets: "Total Sets",
      vol: "Vol",
      addSet: "+ Set",
      filters: {
        all: "All",
        upper: "Upper Body",
        lower: "Lower Body",
        abs: "Abs",
        full: "Full Body",
        none: "No Equip",
        dumbbells: "Dumbbells",
        band: "TheraBand"
      },
      overloadTip: "It's been over a week since you started this workout! Try increasing your weight today.",
      weightsRestored: "Weights restored from last session.",
      logPast: "Log Past Workout",
      selectTemplate: "Select Template",
      date: "Date",
      saveLog: "Save to History",
      confirmDeletePlan: "Are you sure you want to delete this plan?",
    },
    de: {
      title: "Fitness",
      plans: "Training",
      myPlans: "Eigene Pläne",
      templates: "Vorlagen",
      active: "Aktiv",
      history: "Verlauf",
      createPlan: "Plan erstellen",
      editPlan: "Plan bearbeiten",
      start: "Starten",
      planName: "Plan Name",
      addEx: "Übung hinzufügen",
      savePlan: "Plan speichern",
      updatePlan: "Plan aktualisieren",
      noPlans: "Noch keine eigenen Pläne.",
      finish: "Workout beenden",
      exerciseName: "Übung",
      sets: "Sätze",
      reps: "Wdh.",
      weight: "Gewicht (kg)",
      kg: "kg",
      activeTitle: "Aktuelle Sitzung",
      emptyActive: "Kein aktives Workout.",
      startEmpty: "Leeres Workout starten",
      startFromPlan: "Wähle einen Plan oder eine Vorlage!",
      completed: "Beendet",
      cancel: "Workout abbrechen",
      workoutSaved: "Workout gespeichert!",
      placeholderEx: "z.B. Kniebeugen",
      addExToPlan: "Zum Plan hinzufügen",
      noHistory: "Noch kein Verlauf.",
      noHistoryForDay: "Kein Workout an diesem Tag.",
      noHistoryForPeriod: "Keine Workouts in diesem Zeitraum.",
      workoutInProgressWarning: "Ein anderes Workout ist derzeit aktiv",
      confirmCancel: "Sicher? Fortschritt geht verloren.",
      yesCancel: "Ja, beenden",
      noKeep: "Nein, weitermachen",
      jumpToToday: "Zu Heute",
      tabs: { day: "Tag", week: "Woche", month: "Monat" },
      totalWorkouts: "Workouts",
      totalVolume: "Volumen",
      totalSets: "Sätze Ges.",
      vol: "Vol",
      addSet: "+ Satz",
      filters: {
        all: "Alle",
        upper: "Oberkörper",
        lower: "Unterkörper",
        abs: "Bauch",
        full: "Ganzkörper",
        none: "Kein Gerät",
        dumbbells: "Hanteln",
        band: "Theraband"
      },
      overloadTip: "Es ist über eine Woche her, seit du dieses Workout gestartet hast! Versuch heute das Gewicht zu erhöhen.",
      weightsRestored: "Gewichte der letzten Einheit wiederhergestellt.",
      logPast: "Vergangenes Workout loggen",
      selectTemplate: "Vorlage wählen",
      date: "Datum",
      saveLog: "Im Verlauf speichern",
      confirmDeletePlan: "Möchtest du diesen Plan wirklich löschen?",
    }
  };

  const t = texts[lang];

  // --- History & Analytics Logic ---

  const handleNext = () => {
    if (historyViewMode === 'day') setHistoryDate(d => addDays(d, 1));
    if (historyViewMode === 'week') setHistoryDate(d => addWeeks(d, 1));
    if (historyViewMode === 'month') setHistoryDate(d => addMonths(d, 1));
  };

  const handlePrev = () => {
    if (historyViewMode === 'day') setHistoryDate(d => addDays(d, -1));
    if (historyViewMode === 'week') setHistoryDate(d => addWeeks(d, -1));
    if (historyViewMode === 'month') setHistoryDate(d => addMonths(d, -1));
  };

  const handleDeleteLog = (id: string) => {
    if (window.confirm("Delete this workout from history?")) {
        onUpdateWorkouts(workouts.filter(w => w.id !== id));
    }
  };

  const handleMovePlan = (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === workoutPlans.length - 1)) return;
    
    const newPlans = [...workoutPlans];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newPlans[index], newPlans[targetIndex]] = [newPlans[targetIndex], newPlans[index]];
    onUpdatePlans(newPlans);
  };

  // Filter Workouts based on View Mode
  const filteredWorkouts = useMemo(() => {
    return workouts.filter(w => {
      const wDate = new Date(w.date);
      if (historyViewMode === 'day') return isSameDay(wDate, historyDate);
      if (historyViewMode === 'week') {
        return isWithinInterval(wDate, {
          start: getStartOfWeek(historyDate),
          end: getEndOfWeek(historyDate)
        });
      }
      if (historyViewMode === 'month') return isSameMonth(wDate, historyDate);
      return false;
    });
  }, [workouts, historyViewMode, historyDate]);

  // Statistics
  const stats = useMemo(() => {
    const totalWorkouts = filteredWorkouts.length;
    let totalVolume = 0;
    let totalSets = 0;

    filteredWorkouts.forEach(w => {
      w.exercises.forEach(ex => {
        if (ex.setsDetails && ex.setsDetails.length > 0) {
            ex.setsDetails.forEach(set => {
                if (set.completed) {
                    totalSets += 1;
                    totalVolume += (set.reps * (set.weight || 0));
                }
            });
        } else {
            // Fallback for legacy or simple logs
            totalSets += ex.sets;
            totalVolume += (ex.sets * ex.reps * (ex.weight || 0));
        }
      });
    });

    return { totalWorkouts, totalVolume, totalSets };
  }, [filteredWorkouts]);

  // Chart Data
  const chartData = useMemo(() => {
    if (historyViewMode === 'day') return [];

    let start: Date, end: Date;
    if (historyViewMode === 'week') {
      start = getStartOfWeek(historyDate);
      end = getEndOfWeek(historyDate);
    } else {
      start = getStartOfMonth(historyDate);
      end = getEndOfMonth(historyDate);
    }

    const days = eachDayOfInterval({ start, end });
    
    return days.map(day => {
      const dayWorkouts = workouts.filter(w => isSameDay(new Date(w.date), day));
      let dayVolume = 0;
      dayWorkouts.forEach(w => {
        w.exercises.forEach(ex => {
          if (ex.setsDetails && ex.setsDetails.length > 0) {
              ex.setsDetails.forEach(set => {
                  if (set.completed) dayVolume += (set.reps * (set.weight || 0));
              });
          } else {
              dayVolume += (ex.sets * ex.reps * (ex.weight || 0));
          }
        });
      });

      return {
        name: format(day, historyViewMode === 'week' ? 'EEE' : 'd'),
        fullDate: day,
        volume: dayVolume,
        workouts: dayWorkouts.length
      };
    });
  }, [historyViewMode, historyDate, workouts]);

  const getDateTitle = () => {
    if (historyViewMode === 'day') return format(historyDate, 'EEEE, d. MMM', { locale });
    if (historyViewMode === 'week') {
      const start = getStartOfWeek(historyDate);
      const end = getEndOfWeek(historyDate);
      return `${format(start, 'd. MMM')} - ${format(end, 'd. MMM')}`;
    }
    if (historyViewMode === 'month') return format(historyDate, 'MMMM yyyy', { locale });
    return '';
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

    if (isLeftSwipe) handlePrev();
    if (isRightSwipe) handleNext();
  };


  // --- Plan Logic ---

  const handleAddExerciseToNewPlan = () => {
    if (tempExercise.name) {
      setNewPlanExercises([...newPlanExercises, { ...tempExercise }]);
      setTempExercise({ name: '', sets: 3, reps: 10, weight: 0 });
    }
  };

  const handleRemoveExerciseFromNewPlan = (idx: number) => {
      setNewPlanExercises(newPlanExercises.filter((_, i) => i !== idx));
  };

  const handleEditPlan = (plan: WorkoutPlan) => {
      setNewPlanName(plan.name);
      setNewPlanExercises([...plan.exercises]);
      setEditingPlanId(plan.id);
      setIsCreatingPlan(true);
  };

  const handleDeletePlan = (id: string) => {
      if (window.confirm(t.confirmDeletePlan)) {
          const updated = workoutPlans.filter(p => p.id !== id);
          onUpdatePlans(updated);
      }
  };

  const handleSavePlan = () => {
    if (newPlanName && newPlanExercises.length > 0) {
      if (editingPlanId) {
          // Update
          const updatedPlans = workoutPlans.map(p => 
              p.id === editingPlanId 
              ? { ...p, name: newPlanName, exercises: newPlanExercises }
              : p
          );
          onUpdatePlans(updatedPlans);
      } else {
          // Create
          const newPlan: WorkoutPlan = {
            id: Date.now().toString(),
            name: newPlanName,
            exercises: newPlanExercises
          };
          onUpdatePlans([...workoutPlans, newPlan]);
      }
      
      setIsCreatingPlan(false);
      setEditingPlanId(null);
      setNewPlanName('');
      setNewPlanExercises([]);
    }
  };

  const handleStartPlan = (plan: WorkoutPlan) => {
    if (isWorkoutActive) {
        setWarningMessage({ text: t.workoutInProgressWarning, type: 'warning' });
        setTimeout(() => setWarningMessage(null), 3000);
        return;
    }

    setActiveWorkoutName(plan.name);
    
    // 1. Find the last session of this workout to pre-fill weights
    const historyForPlan = workouts
        .filter(w => w.name === plan.name)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const lastSession = historyForPlan[0];
    
    // 2. Progressive Overload Reminder Logic:
    // Find the VERY FIRST time this workout was done
    const firstSession = historyForPlan[historyForPlan.length - 1];
    
    if (firstSession) {
        const daysSinceFirst = differenceInDays(new Date(), new Date(firstSession.date));
        if (daysSinceFirst >= 7) {
             setWarningMessage({ text: t.overloadTip, type: 'info' });
             // Longer timeout for reading
             setTimeout(() => setWarningMessage(null), 6000);
        } else if (lastSession) {
             // Show restoring message if we just restored weights
             setWarningMessage({ text: t.weightsRestored, type: 'info' });
             setTimeout(() => setWarningMessage(null), 3000);
        }
    }

    // 3. Construct Active Exercises with Pre-filled Data
    const newActiveExercises = plan.exercises.map(planEx => {
        // Try to find this exercise in the last session
        const historicalEx = lastSession?.exercises.find(hEx => hEx.name === planEx.name);

        // Determine base weights/reps
        // Use historical data if available, otherwise plan defaults
        let setsToUse: ExerciseSet[] = [];

        if (historicalEx && historicalEx.setsDetails && historicalEx.setsDetails.length > 0) {
            // Use historical sets, but ensure we match the PLAN'S set count if possible, or just use history count?
            // Usually better to respect the PLAN's set count, but fill with history data.
            setsToUse = Array.from({ length: planEx.sets }).map((_, i) => {
                // If history has this set index, use it. If not (e.g. plan increased sets), use the last known weight from history.
                const histSet = historicalEx.setsDetails![i] || historicalEx.setsDetails![historicalEx.setsDetails!.length - 1];
                return {
                    weight: histSet.weight,
                    reps: histSet.reps, // Or keep plan reps? Usually user wants to match previous performance.
                    completed: false
                };
            });
        } else {
            // No detailed history, fall back to plan defaults
            setsToUse = Array.from({ length: planEx.sets }).map(() => ({
                weight: planEx.weight,
                reps: planEx.reps,
                completed: false
            }));
        }

        return {
            ...planEx,
            setsDetails: setsToUse
        };
    });

    setActiveExercises(newActiveExercises);
    setIsWorkoutActive(true);
    setShowCancelConfirm(false);
    setActiveTab('active');
  };

  // Filter Templates
  const filteredTemplates = useMemo(() => {
      return TEMPLATE_PLANS.filter(p => {
          const catMatch = filterCategory === 'all' || p.category === filterCategory;
          const equipMatch = filterEquipment === 'all' || p.equipment === filterEquipment;
          return catMatch && equipMatch;
      });
  }, [filterCategory, filterEquipment]);

  // --- Active Workout Logic ---

  // Update specific set of specific exercise
  const handleUpdateSet = (exerciseIndex: number, setIndex: number, field: keyof ExerciseSet, value: number | boolean) => {
    const updatedExercises = [...activeExercises];
    const exercise = updatedExercises[exerciseIndex];
    if (exercise.setsDetails) {
        const updatedSets = [...exercise.setsDetails];
        updatedSets[setIndex] = { ...updatedSets[setIndex], [field]: value };
        exercise.setsDetails = updatedSets;
    }
    setActiveExercises(updatedExercises);
  };

  const handleAddSet = (exerciseIndex: number) => {
      const updatedExercises = [...activeExercises];
      const exercise = updatedExercises[exerciseIndex];
      const lastSet = exercise.setsDetails && exercise.setsDetails.length > 0 
        ? exercise.setsDetails[exercise.setsDetails.length - 1] 
        : { weight: exercise.weight, reps: exercise.reps, completed: false };
      
      exercise.setsDetails = [...(exercise.setsDetails || []), { ...lastSet, completed: false }];
      exercise.sets = exercise.setsDetails.length; // Update total count
      setActiveExercises(updatedExercises);
  };

  const handleRemoveSet = (exerciseIndex: number, setIndex: number) => {
      const updatedExercises = [...activeExercises];
      const exercise = updatedExercises[exerciseIndex];
      if (exercise.setsDetails) {
          exercise.setsDetails = exercise.setsDetails.filter((_, i) => i !== setIndex);
          exercise.sets = exercise.setsDetails.length;
          setActiveExercises(updatedExercises);
      }
  };

  const handleAddExerciseToActive = () => {
    if (tempExercise.name) {
      const newEx: Exercise = {
          ...tempExercise,
          setsDetails: Array.from({ length: tempExercise.sets }).map(() => ({
              weight: tempExercise.weight,
              reps: tempExercise.reps,
              completed: false
          }))
      };
      setActiveExercises([...activeExercises, newEx]);
      setTempExercise({ name: '', sets: 3, reps: 10, weight: 0 });
    }
  };

  const handleFinishWorkout = () => {
    if (activeExercises.length === 0) return;
    
    const workout: Workout = {
      id: Date.now().toString(),
      name: activeWorkoutName,
      date: new Date(),
      exercises: activeExercises
    };
    
    onUpdateWorkouts([...workouts, workout]);
    
    // Reset state
    setIsWorkoutActive(false);
    setActiveWorkoutName('');
    setActiveExercises([]);
    setShowCancelConfirm(false);
    localStorage.removeItem('activeWorkoutSession');
    
    setHistoryViewMode('day');
    setHistoryDate(new Date());
    setActiveTab('history');
  };

  const handleCancelActive = () => {
      setIsWorkoutActive(false);
      setActiveWorkoutName('');
      setActiveExercises([]);
      setShowCancelConfirm(false);
      localStorage.removeItem('activeWorkoutSession');
      setActiveTab('plans');
  };

  // --- Manual Log Logic ---

  const handleStartLogFromPlan = (plan: WorkoutPlan) => {
      setLogName(plan.name);
      // Deep copy
      setLogExercises(plan.exercises.map(ex => ({
          ...ex,
          setsDetails: Array.from({ length: ex.sets }).map(() => ({
              weight: ex.weight,
              reps: ex.reps,
              completed: true // Assume completed for past logs
          }))
      })));
      setIsPlanSelectorOpen(false);
  };

  const handleAddExerciseToLog = () => {
      if (tempExercise.name) {
          const newEx: Exercise = {
              ...tempExercise,
              setsDetails: Array.from({ length: tempExercise.sets }).map(() => ({
                  weight: tempExercise.weight,
                  reps: tempExercise.reps,
                  completed: true
              }))
          };
          setLogExercises([...logExercises, newEx]);
          setTempExercise({ name: '', sets: 3, reps: 10, weight: 0 });
      }
  };

  const handleUpdateLogSet = (exerciseIndex: number, setIndex: number, field: keyof ExerciseSet, value: number) => {
      const updated = [...logExercises];
      const ex = updated[exerciseIndex];
      if (ex.setsDetails) {
          ex.setsDetails[setIndex] = { ...ex.setsDetails[setIndex], [field]: value };
          setLogExercises(updated);
      }
  };

  const handleSaveLog = () => {
      if (!logName || logExercises.length === 0) return;
      const workout: Workout = {
          id: Date.now().toString(),
          name: logName,
          date: new Date(logDate),
          exercises: logExercises
      };
      onUpdateWorkouts([...workouts, workout]);
      setIsLogModalOpen(false);
      // Reset
      setLogName('');
      setLogExercises([]);
  };

  return (
    <div className="pb-20 relative">
      {/* Warning Toast */}
      {warningMessage && (
        <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 bg-zinc-800 dark:bg-white text-white dark:text-zinc-900 px-6 py-3 rounded-full shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-4 duration-300 flex items-center gap-3 border border-white/10 max-w-[90vw]">
            {warningMessage.type === 'warning' ? (
                 <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0" />
            ) : (
                 <Lightbulb className="w-5 h-5 text-boss-primary flex-shrink-0" />
            )}
            <span className="font-bold text-sm">{warningMessage.text}</span>
        </div>
      )}

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-boss-dark dark:text-white">{t.title}</h2>
        
        {/* Navigation Tabs */}
        <div className="flex space-x-1 bg-boss-secondary/20 dark:bg-zinc-800 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-[240px]">
          <button 
            onClick={() => setActiveTab('plans')}
            className={`px-2.5 py-2 rounded-lg text-xs font-medium transition-all flex items-center space-x-1 whitespace-nowrap flex-shrink-0 ${activeTab === 'plans' ? 'bg-white dark:bg-zinc-700 shadow-sm text-boss-primary dark:text-boss-darkaccent' : 'text-boss-muted'}`}
          >
            <List size={14} />
            <span>{t.plans}</span>
          </button>
          <button 
            onClick={() => setActiveTab('active')}
            className={`px-2.5 py-2 rounded-lg text-xs font-medium transition-all flex items-center space-x-1 whitespace-nowrap flex-shrink-0 ${activeTab === 'active' ? 'bg-white dark:bg-zinc-700 shadow-sm text-boss-primary dark:text-boss-darkaccent' : 'text-boss-muted'}`}
          >
            <Play size={14} />
            <span>{t.active}</span>
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={`px-2.5 py-2 rounded-lg text-xs font-medium transition-all flex items-center space-x-1 whitespace-nowrap flex-shrink-0 ${activeTab === 'history' ? 'bg-white dark:bg-zinc-700 shadow-sm text-boss-primary dark:text-boss-darkaccent' : 'text-boss-muted'}`}
          >
            <History size={14} />
            <span>{t.history}</span>
          </button>
        </div>
      </div>

      {/* --- PLANS TAB (Workouts) --- */}
      {activeTab === 'plans' && (
        <div className="space-y-6 animate-in slide-in-from-left duration-300">
          
          {/* Sub Tabs: My Plans vs Templates */}
          <div className="flex bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl mb-4">
               <button 
                  onClick={() => setPlansView('custom')}
                  className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${plansView === 'custom' ? 'bg-white dark:bg-zinc-700 shadow text-boss-primary dark:text-white' : 'text-boss-muted'}`}
               >
                   <User size={14} />
                   {t.myPlans}
               </button>
               <button 
                  onClick={() => setPlansView('templates')}
                  className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${plansView === 'templates' ? 'bg-white dark:bg-zinc-700 shadow text-boss-primary dark:text-white' : 'text-boss-muted'}`}
               >
                   <LayoutTemplate size={14} />
                   {t.templates}
               </button>
          </div>

          {plansView === 'custom' ? (
            /* --- CUSTOM PLANS VIEW --- */
            <>
              {!isCreatingPlan ? (
                <>
                  <button 
                    onClick={() => { 
                        setIsCreatingPlan(true); 
                        setEditingPlanId(null); 
                        setNewPlanName(''); 
                        setNewPlanExercises([]); 
                    }}
                    className="w-full py-4 bg-white dark:bg-boss-darkcard border-2 border-dashed border-boss-secondary dark:border-zinc-700 rounded-2xl flex flex-col items-center justify-center text-boss-muted hover:border-boss-primary hover:text-boss-primary transition-colors"
                  >
                    <Plus className="w-8 h-8 mb-2" />
                    <span className="font-semibold">{t.createPlan}</span>
                  </button>

                  {workoutPlans.length === 0 ? (
                    <p className="text-center text-zinc-400 mt-8">{t.noPlans}</p>
                  ) : (
                    <div className="space-y-4">
                      {workoutPlans.map((plan, index) => (
                        <div key={plan.id} className="bg-white dark:bg-boss-darkcard p-5 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800">
                          <div className="flex justify-between items-start mb-3">
                             <div className="flex-1">
                                <h3 className="font-bold text-lg text-boss-dark dark:text-white">{plan.name}</h3>
                                <span className="text-xs bg-boss-secondary/20 dark:bg-zinc-800 text-boss-primary px-2 py-1 rounded-md">{plan.exercises.length} Exercises</span>
                             </div>
                             <div className="flex items-center gap-2">
                                <div className="flex flex-col gap-0.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg p-0.5">
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); handleMovePlan(index, 'up'); }}
                                        disabled={index === 0}
                                        className="p-1 text-boss-muted hover:text-boss-primary hover:bg-white dark:hover:bg-zinc-700 rounded transition-colors disabled:opacity-30"
                                    >
                                        <ArrowUp size={12} strokeWidth={3} />
                                    </button>
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); handleMovePlan(index, 'down'); }}
                                        disabled={index === workoutPlans.length - 1}
                                        className="p-1 text-boss-muted hover:text-boss-primary hover:bg-white dark:hover:bg-zinc-700 rounded transition-colors disabled:opacity-30"
                                    >
                                        <ArrowDown size={12} strokeWidth={3} />
                                    </button>
                                </div>

                                <button onClick={() => handleEditPlan(plan)} className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-boss-muted hover:text-boss-primary transition-colors">
                                    <Pencil size={16}/>
                                </button>
                                <button onClick={() => handleDeletePlan(plan.id)} className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg text-red-500 hover:bg-red-100 transition-colors">
                                    <Trash2 size={16}/>
                                </button>
                             </div>
                          </div>
                          <div className="space-y-1 mb-4">
                            {plan.exercises.slice(0, 3).map((ex, i) => (
                              <p key={i} className="text-sm text-boss-muted dark:text-zinc-400">{ex.sets} x {ex.reps} {ex.name}</p>
                            ))}
                            {plan.exercises.length > 3 && <p className="text-xs text-zinc-400">...</p>}
                          </div>
                          <button 
                            onClick={() => handleStartPlan(plan)}
                            className="w-full py-3 bg-boss-primary text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-boss-dark transition-colors shadow-md shadow-boss-primary/20 dark:shadow-none"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            <span>{t.start}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                /* Create/Edit Plan Form */
                <div className="bg-white dark:bg-boss-darkcard p-6 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800">
                  <div className="flex justify-between items-center mb-4">
                     <h3 className="font-bold text-boss-dark dark:text-white">{editingPlanId ? t.editPlan : t.createPlan}</h3>
                     <button onClick={() => { setIsCreatingPlan(false); setEditingPlanId(null); setNewPlanName(''); setNewPlanExercises([]); }}>
                         <X className="w-5 h-5 text-zinc-400" />
                     </button>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-boss-muted uppercase mb-1">{t.planName}</label>
                      <input 
                        type="text"
                        value={newPlanName}
                        onChange={(e) => setNewPlanName(e.target.value)}
                        className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800 text-boss-dark dark:text-white border-none focus:ring-2 focus:ring-boss-primary"
                        placeholder="e.g. Glute Focus"
                      />
                    </div>

                    {/* Add Exercise to Plan Mini-Form */}
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900 rounded-xl">
                        <h4 className="text-sm font-semibold mb-3 text-boss-dark dark:text-zinc-300">{t.addEx}</h4>
                        <input 
                          type="text" 
                          value={tempExercise.name}
                          onChange={(e) => setTempExercise({...tempExercise, name: e.target.value})}
                          placeholder={t.placeholderEx}
                          className="w-full p-2 mb-2 rounded-lg bg-white dark:bg-zinc-800 dark:text-white border border-zinc-200 dark:border-zinc-700 text-sm"
                        />
                        <div className="flex space-x-2 mb-2">
                            <input 
                              type="number" 
                              value={tempExercise.sets || ''} 
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => setTempExercise({...tempExercise, sets: Number(e.target.value)})} 
                              className="w-1/2 p-2 rounded-lg bg-white dark:bg-zinc-800 dark:text-white border border-zinc-200 dark:border-zinc-700 text-sm" 
                              placeholder="Sets" 
                            />
                            <input 
                              type="number" 
                              value={tempExercise.reps || ''} 
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => setTempExercise({...tempExercise, reps: Number(e.target.value)})} 
                              className="w-1/2 p-2 rounded-lg bg-white dark:bg-zinc-800 dark:text-white border border-zinc-200 dark:border-zinc-700 text-sm" 
                              placeholder="Reps" 
                            />
                        </div>
                        <button onClick={handleAddExerciseToNewPlan} className="w-full py-2 bg-boss-dark dark:bg-zinc-700 text-white rounded-lg text-sm font-medium">{t.addExToPlan}</button>
                    </div>

                    {/* List of added exercises */}
                    {newPlanExercises.length > 0 && (
                        <div className="space-y-2">
                            {newPlanExercises.map((ex, idx) => (
                                <div key={idx} className="flex justify-between items-center text-sm p-2 bg-boss-secondary/10 dark:bg-zinc-800/50 rounded-lg border border-boss-secondary/20 dark:border-zinc-800">
                                    <div className="flex flex-col">
                                        <span className="text-boss-dark dark:text-zinc-300 font-medium">{ex.name}</span>
                                        <span className="text-boss-muted text-xs">{ex.sets} x {ex.reps}</span>
                                    </div>
                                    <button onClick={() => handleRemoveExerciseFromNewPlan(idx)} className="text-red-400 p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded">
                                        <Trash2 size={14}/>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <button 
                      onClick={handleSavePlan}
                      className="w-full py-3 bg-boss-primary text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-boss-dark transition-colors"
                    >
                      <Save className="w-5 h-5" />
                      <span>{editingPlanId ? t.updatePlan : t.savePlan}</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* --- TEMPLATES VIEW --- */
            <div className="space-y-4 animate-in fade-in duration-300">
              
              {/* FILTER UI */}
              <div className="bg-white dark:bg-boss-darkcard p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 space-y-3">
                 <div className="flex items-center gap-2 text-xs font-bold text-boss-muted mb-1">
                    <Filter size={12} />
                    <span>Focus Area</span>
                 </div>
                 <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {(['all', 'upper', 'lower', 'abs', 'full'] as const).map(cat => (
                        <button
                            key={cat}
                            onClick={() => setFilterCategory(cat)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors border ${
                                filterCategory === cat 
                                ? 'bg-boss-primary text-white border-boss-primary' 
                                : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'
                            }`}
                        >
                            {t.filters[cat]}
                        </button>
                    ))}
                 </div>

                 <div className="flex items-center gap-2 text-xs font-bold text-boss-muted mb-1">
                    <Dumbbell size={12} />
                    <span>Equipment</span>
                 </div>
                 <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {(['all', 'none', 'dumbbells', 'band'] as const).map(eq => (
                        <button
                            key={eq}
                            onClick={() => setFilterEquipment(eq)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors border ${
                                filterEquipment === eq 
                                ? 'bg-boss-secondary text-white border-boss-secondary' 
                                : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'
                            }`}
                        >
                            {t.filters[eq]}
                        </button>
                    ))}
                 </div>
              </div>

              {/* LIST */}
              {filteredTemplates.length === 0 ? (
                  <div className="text-center py-12 text-boss-muted">
                      <p>No templates match these filters.</p>
                  </div>
              ) : (
                  filteredTemplates.map(plan => (
                    <div key={plan.id} className="bg-white dark:bg-boss-darkcard p-5 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 group hover:border-boss-primary/50 transition-all">
                    <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                            <div className="p-2 bg-boss-secondary/10 rounded-lg">
                                <LayoutTemplate size={20} className="text-boss-secondary" />
                            </div>
                            <div>
                                <h3 className="font-bold text-lg text-boss-dark dark:text-white leading-tight">{plan.name}</h3>
                                {plan.equipment && (
                                    <span className="text-[10px] uppercase font-bold text-boss-muted bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded mt-1 inline-block">
                                        {t.filters[plan.equipment]}
                                    </span>
                                )}
                            </div>
                        </div>
                        <span className="text-xs bg-zinc-100 dark:bg-zinc-800 text-boss-muted px-2 py-1 rounded-md whitespace-nowrap">{plan.exercises.length} Exercises</span>
                    </div>
                    
                    <div className="space-y-1.5 mb-4 pl-1">
                        {plan.exercises.slice(0, 5).map((ex, i) => (
                        <div key={i} className="flex justify-between items-center text-sm">
                            <span className="text-boss-dark dark:text-zinc-300 truncate pr-2">{ex.name}</span>
                            <span className="text-boss-muted dark:text-zinc-500 text-xs font-medium whitespace-nowrap">{ex.sets} x {ex.reps}</span>
                        </div>
                        ))}
                        {plan.exercises.length > 5 && <p className="text-xs text-zinc-400 pl-1">+{plan.exercises.length - 5} more...</p>}
                    </div>
                    
                    <button 
                        onClick={() => handleStartPlan(plan)}
                        className="w-full py-3 bg-zinc-900 dark:bg-white dark:text-zinc-900 text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:opacity-90 transition-opacity"
                    >
                        <Play className="w-4 h-4 fill-current" />
                        <span>{t.start}</span>
                    </button>
                    </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* --- ACTIVE TAB --- */}
      {activeTab === 'active' && (
        <div className="space-y-6 animate-in slide-in-from-right duration-300">
          {!isWorkoutActive ? (
            <div className="text-center py-10">
              <Dumbbell className="w-16 h-16 text-boss-secondary dark:text-zinc-700 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-boss-dark dark:text-white mb-2">{t.emptyActive}</h3>
              <p className="text-boss-muted mb-6">{t.startFromPlan}</p>
            </div>
          ) : (
            <>
              {/* Active Session Header */}
              <div className="bg-boss-primary text-white p-6 rounded-2xl shadow-lg shadow-boss-primary/20 dark:shadow-none mb-4 relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full translate-x-10 -translate-y-10 blur-2xl"></div>
                 <h3 className="text-sm opacity-80 uppercase tracking-wider font-semibold mb-1">{t.activeTitle}</h3>
                 <div className="flex justify-between items-end">
                    <input 
                        type="text" 
                        value={activeWorkoutName}
                        onChange={(e) => setActiveWorkoutName(e.target.value)}
                        className="text-2xl font-bold bg-transparent border-none focus:ring-0 p-0 w-full text-white placeholder-white/70"
                    />
                 </div>
              </div>

              {/* Exercise List */}
              <div className="space-y-4">
                {activeExercises.map((ex, exIdx) => {
                  // Determine if all sets are completed for visual indicator
                  const allSetsDone = ex.setsDetails?.every(s => s.completed) && ex.setsDetails.length > 0;

                  return (
                    <div key={exIdx} className={`bg-white dark:bg-boss-darkcard p-4 rounded-2xl shadow-sm border transition-all ${allSetsDone ? 'border-green-400/50 shadow-green-100 dark:shadow-none' : 'border-boss-secondary/30 dark:border-zinc-800'}`}>
                       <div className="flex justify-between items-center mb-3">
                          <h4 className={`font-bold text-lg ${allSetsDone ? 'text-green-600 dark:text-green-400' : 'text-boss-dark dark:text-white'}`}>{ex.name}</h4>
                          {allSetsDone && <CheckCircle className="w-6 h-6 text-green-500" />}
                       </div>
                       
                       {/* Sets Header */}
                       <div className="grid grid-cols-10 gap-2 text-[10px] font-bold text-boss-muted uppercase mb-2 text-center">
                           <div className="col-span-1">Set</div>
                           <div className="col-span-3">{t.kg}</div>
                           <div className="col-span-3">{t.reps}</div>
                           <div className="col-span-2">Done</div>
                           <div className="col-span-1"></div>
                       </div>

                       {/* Sets Rows */}
                       <div className="space-y-2 mb-3">
                           {ex.setsDetails?.map((set, setIdx) => (
                               <div key={setIdx} className={`grid grid-cols-10 gap-2 items-center ${set.completed ? 'opacity-50' : ''}`}>
                                   <div className="col-span-1 flex justify-center">
                                       <span className="w-6 h-6 flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 rounded-full text-xs font-bold text-boss-muted">
                                           {setIdx + 1}
                                       </span>
                                   </div>
                                   <div className="col-span-3">
                                       <input 
                                           type="number"
                                           value={set.weight}
                                           onChange={(e) => handleUpdateSet(exIdx, setIdx, 'weight', Number(e.target.value))}
                                           onFocus={(e) => e.target.select()}
                                           className="w-full p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-center font-bold text-boss-dark dark:text-white focus:ring-2 focus:ring-boss-primary focus:border-transparent text-sm"
                                       />
                                   </div>
                                   <div className="col-span-3">
                                       <input 
                                           type="number"
                                           value={set.reps}
                                           onChange={(e) => handleUpdateSet(exIdx, setIdx, 'reps', Number(e.target.value))}
                                           onFocus={(e) => e.target.select()}
                                           className="w-full p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-center font-bold text-boss-dark dark:text-white focus:ring-2 focus:ring-boss-primary focus:border-transparent text-sm"
                                       />
                                   </div>
                                   <div className="col-span-2 flex justify-center">
                                       <button 
                                           onClick={() => handleUpdateSet(exIdx, setIdx, 'completed', !set.completed)}
                                           className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                                               set.completed 
                                               ? 'bg-green-500 text-white shadow-sm' 
                                               : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                                           }`}
                                       >
                                           <Check size={18} strokeWidth={3} />
                                       </button>
                                   </div>
                                   <div className="col-span-1 flex justify-center">
                                       <button 
                                           onClick={() => handleRemoveSet(exIdx, setIdx)}
                                           className="p-1 text-zinc-300 hover:text-red-500 transition-colors"
                                       >
                                           <Trash2 size={14} />
                                       </button>
                                   </div>
                               </div>
                           ))}
                       </div>

                       <button 
                           onClick={() => handleAddSet(exIdx)}
                           className="w-full py-2 bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-xs font-bold text-boss-primary uppercase transition-colors dashed border border-zinc-200 dark:border-zinc-700 border-dashed"
                       >
                           {t.addSet}
                       </button>
                    </div>
                  );
                })}

                {/* Add Ad-hoc Exercise */}
                <div className="bg-white dark:bg-boss-darkcard p-4 rounded-2xl border border-dashed border-boss-muted/50 dark:border-zinc-700">
                   <div className="flex space-x-2 mb-2">
                      <input 
                        className="flex-1 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 dark:text-white border-none text-sm" 
                        placeholder={t.exerciseName}
                        value={tempExercise.name}
                        onChange={(e) => setTempExercise({...tempExercise, name: e.target.value})}
                      />
                      <button onClick={handleAddExerciseToActive} className="bg-boss-dark dark:bg-zinc-700 text-white p-2 rounded-lg"><Plus size={20}/></button>
                   </div>
                   <div className="flex space-x-2">
                       <input 
                         type="number" 
                         placeholder="Sets" 
                         value={tempExercise.sets || ''} 
                         onFocus={(e) => e.target.select()}
                         onChange={(e) => setTempExercise({...tempExercise, sets: Number(e.target.value)})} 
                         className="w-1/3 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-sm dark:text-white" 
                       />
                       <input 
                         type="number" 
                         placeholder="Reps" 
                         value={tempExercise.reps || ''} 
                         onFocus={(e) => e.target.select()}
                         onChange={(e) => setTempExercise({...tempExercise, reps: Number(e.target.value)})} 
                         className="w-1/3 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-sm dark:text-white" 
                       />
                       <input 
                         type="number" 
                         placeholder="Kg" 
                         value={tempExercise.weight || ''} 
                         onFocus={(e) => e.target.select()}
                         onChange={(e) => setTempExercise({...tempExercise, weight: Number(e.target.value)})} 
                         className="w-1/3 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-sm dark:text-white" 
                       />
                   </div>
                </div>

                <div className="pt-4 space-y-3">
                    <button 
                        onClick={handleFinishWorkout}
                        className="w-full py-4 bg-green-600 text-white rounded-2xl font-bold flex items-center justify-center space-x-2 shadow-lg shadow-green-200 dark:shadow-none hover:bg-green-700 transition-all"
                    >
                        <Save className="w-5 h-5" />
                        <span>{t.finish}</span>
                    </button>
                    
                    {/* Robust Cancel UI */}
                    {!showCancelConfirm ? (
                        <button 
                            type="button"
                            onClick={() => setShowCancelConfirm(true)}
                            className="w-full py-3 text-boss-muted hover:text-red-500 text-sm font-medium transition-colors"
                        >
                            {t.cancel}
                        </button>
                    ) : (
                        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl border border-red-100 dark:border-red-800/30 text-center animate-in fade-in duration-200">
                            <p className="text-red-500 dark:text-red-400 font-medium mb-3 text-sm">{t.confirmCancel}</p>
                            <div className="flex space-x-3">
                                <button 
                                    type="button"
                                    onClick={() => setShowCancelConfirm(false)} 
                                    className="flex-1 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-600 dark:text-zinc-300 text-xs font-bold"
                                >
                                    {t.noKeep}
                                </button>
                                <button 
                                    type="button"
                                    onClick={handleCancelActive} 
                                    className="flex-1 py-2 bg-red-500 text-white rounded-lg text-xs font-bold shadow-sm hover:bg-red-600"
                                >
                                    {t.yesCancel}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* --- HISTORY TAB --- */}
      {activeTab === 'history' && (
        <div 
            className="space-y-4 min-h-[60vh] animate-in slide-in-from-right duration-300"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
        >
          
          {/* View Mode Toggle & Log Button */}
          <div className="flex justify-between items-center mb-2">
             <div className="flex bg-boss-secondary/20 dark:bg-zinc-800 p-1 rounded-lg flex-1 max-w-[200px]">
                {(['day', 'week', 'month'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setHistoryViewMode(mode)}
                    className={`flex-1 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${historyViewMode === mode ? 'bg-white dark:bg-zinc-700 shadow-sm text-boss-primary' : 'text-boss-muted hover:text-boss-dark'}`}
                  >
                    {t.tabs[mode]}
                  </button>
                ))}
             </div>
             <button 
                onClick={() => setIsLogModalOpen(true)}
                className="flex items-center space-x-1 px-3 py-1.5 bg-boss-primary text-white rounded-lg text-xs font-bold shadow-sm hover:bg-boss-dark transition-colors"
             >
                 <Plus size={14} />
                 <span>Log Past</span>
             </button>
          </div>

          {/* Date Navigator */}
          <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-2 rounded-xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800">
                <button onClick={handlePrev} className="p-2 hover:bg-boss-secondary/20 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                    <ChevronLeft className="w-5 h-5 text-boss-muted dark:text-zinc-400" />
                </button>
                <div className="flex flex-col items-center cursor-pointer" onClick={() => setHistoryDate(new Date())}>
                    <span className="font-bold text-boss-dark dark:text-white text-lg">{getDateTitle()}</span>
                    {!isSameDay(historyDate, new Date()) && historyViewMode === 'day' && (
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

          {/* Stats Cards (Visible in Week/Month) */}
          {historyViewMode !== 'day' && (
             <>
                <div className="grid grid-cols-3 gap-3">
                    <div className="bg-white dark:bg-boss-darkcard p-3 rounded-2xl border border-boss-secondary/30 dark:border-zinc-800 flex flex-col items-center justify-center">
                        <Trophy className="w-5 h-5 text-yellow-500 mb-1" />
                        <span className="text-xl font-bold text-boss-dark dark:text-white">{stats.totalWorkouts}</span>
                        <span className="text-[10px] text-boss-muted uppercase font-bold">{t.totalWorkouts}</span>
                    </div>
                    <div className="bg-white dark:bg-boss-darkcard p-3 rounded-2xl border border-boss-secondary/30 dark:border-zinc-800 flex flex-col items-center justify-center">
                        <Dumbbell className="w-5 h-5 text-boss-primary mb-1" />
                        <span className="text-xl font-bold text-boss-dark dark:text-white">{(stats.totalVolume / 1000).toFixed(1)}k</span>
                        <span className="text-[10px] text-boss-muted uppercase font-bold">{t.totalVolume}</span>
                    </div>
                    <div className="bg-white dark:bg-boss-darkcard p-3 rounded-2xl border border-boss-secondary/30 dark:border-zinc-800 flex flex-col items-center justify-center">
                        <List className="w-5 h-5 text-blue-500 mb-1" />
                        <span className="text-xl font-bold text-boss-dark dark:text-white">{stats.totalSets}</span>
                        <span className="text-[10px] text-boss-muted uppercase font-bold">{t.totalSets}</span>
                    </div>
                </div>

                {/* Activity Chart */}
                <div className="bg-white dark:bg-boss-darkcard p-4 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800 h-48">
                    <div className="flex items-center gap-2 mb-2">
                        <BarChart2 size={16} className="text-boss-muted" />
                        <h4 className="text-xs font-bold uppercase text-boss-muted">Training Volume (kg)</h4>
                    </div>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                            <XAxis 
                                dataKey="name" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{fontSize: 10, fill: '#64748B'}} 
                            />
                            <RechartsTooltip 
                                cursor={{fill: 'transparent'}}
                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            />
                            <Bar dataKey="volume" radius={[4, 4, 0, 0]}>
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.workouts > 0 ? '#2563EB' : '#F1F5F9'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
             </>
          )}

          {/* Workouts List */}
          <div className="space-y-4">
             {filteredWorkouts.length === 0 && (
                <div className="text-center py-12 text-boss-muted flex flex-col items-center">
                    <CalIcon className="w-12 h-12 mb-3 opacity-20" />
                    <p>{historyViewMode === 'day' ? t.noHistoryForDay : t.noHistoryForPeriod}</p>
                </div>
             )}
             
             {filteredWorkouts.map(w => (
               <div key={w.id} className="bg-white dark:bg-boss-darkcard p-5 rounded-2xl shadow-sm border-l-4 border-boss-primary animate-in fade-in slide-in-from-bottom-2 duration-300 relative group">
                 <button 
                    onClick={() => handleDeleteLog(w.id)}
                    className="absolute top-3 right-3 p-2 text-zinc-300 hover:text-red-500 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                 >
                     <Trash2 size={16}/>
                 </button>
                 <div className="flex justify-between items-start mb-3 pr-8">
                   <div>
                     <h3 className="font-bold text-lg text-boss-dark dark:text-white">{w.name}</h3>
                     <p className="text-xs text-boss-muted flex items-center mt-1">
                       <History className="w-3 h-3 mr-1" />
                       {format(new Date(w.date), 'P')} • {format(new Date(w.date), 'p')}
                     </p>
                   </div>
                   {historyViewMode !== 'day' && (
                       <div className="bg-boss-secondary/20 dark:bg-zinc-800 px-2 py-1 rounded text-xs font-bold text-boss-primary">
                           {w.exercises.reduce((acc, curr) => {
                               if (curr.setsDetails) {
                                   return acc + curr.setsDetails.reduce((sAcc, s) => s.completed ? sAcc + (s.reps * s.weight) : sAcc, 0);
                               }
                               return acc + (curr.weight * curr.sets * curr.reps);
                           }, 0)} kg {t.vol}
                       </div>
                   )}
                 </div>
                 
                 <div className="space-y-3">
                   {w.exercises.slice(0, historyViewMode === 'day' ? undefined : 2).map((ex, i) => (
                     <div key={i} className="text-sm border-b border-boss-secondary/20 dark:border-zinc-800 pb-2 last:border-0">
                       <div className="flex justify-between items-center mb-1">
                           <span className="text-boss-dark dark:text-zinc-300 font-medium">{ex.name}</span>
                           {!ex.setsDetails && (
                               <span className="font-medium text-boss-muted dark:text-zinc-400">{ex.sets}x{ex.reps} • {ex.weight}kg</span>
                           )}
                       </div>
                       {/* Detailed History View for Exercises with Set Details */}
                       {ex.setsDetails && (
                           <div className="flex flex-wrap gap-1.5">
                               {ex.setsDetails.map((set, sIdx) => (
                                   set.completed && (
                                       <span key={sIdx} className="inline-flex items-center text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 px-1.5 py-0.5 rounded">
                                           {set.weight}kg x {set.reps}
                                       </span>
                                   )
                               ))}
                           </div>
                       )}
                     </div>
                   ))}
                   {historyViewMode !== 'day' && w.exercises.length > 2 && (
                       <p className="text-xs text-boss-muted pt-1 italic">+{w.exercises.length - 2} more exercises...</p>
                   )}
                 </div>
               </div>
             ))}
          </div>

        </div>
      )}

      {/* --- LOG PAST WORKOUT MODAL --- */}
      {isLogModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-3xl shadow-2xl flex flex-col max-h-[90vh]">
                <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
                    <h3 className="font-bold text-lg dark:text-white">{t.logPast}</h3>
                    <button onClick={() => setIsLogModalOpen(false)} className="p-1 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800">
                        <X size={20} className="text-zinc-500" />
                    </button>
                </div>
                
                <div className="p-4 overflow-y-auto space-y-4 flex-1">
                    {/* Date & Name Inputs */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-boss-muted uppercase mb-1">{t.date}</label>
                            <input 
                                type="date" 
                                value={logDate} 
                                onChange={(e) => setLogDate(e.target.value)}
                                className="w-full p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800 dark:text-white text-sm border-none"
                            />
                        </div>
                         <div>
                            <label className="block text-xs font-bold text-boss-muted uppercase mb-1">{t.planName}</label>
                            <input 
                                type="text" 
                                value={logName} 
                                onChange={(e) => setLogName(e.target.value)}
                                placeholder="Leg Day..."
                                className="w-full p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800 dark:text-white text-sm border-none"
                            />
                        </div>
                    </div>

                    {/* Template Selector Button */}
                    {logExercises.length === 0 && (
                        <button 
                            onClick={() => setIsPlanSelectorOpen(true)}
                            className="w-full py-3 border-2 border-dashed border-boss-primary/30 text-boss-primary rounded-xl font-bold text-sm hover:bg-boss-primary/5"
                        >
                            {t.selectTemplate}
                        </button>
                    )}

                    {/* Plan Selector Overlay */}
                    {isPlanSelectorOpen && (
                        <div className="absolute inset-0 bg-white dark:bg-zinc-900 z-10 flex flex-col">
                            <div className="p-4 flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800">
                                <button onClick={() => setIsPlanSelectorOpen(false)}><ChevronLeft size={20}/></button>
                                <h3 className="font-bold dark:text-white">{t.selectTemplate}</h3>
                            </div>
                            <div className="flex-1 overflow-y-auto p-4 space-y-2">
                                {/* Combine custom plans and templates */}
                                {[...workoutPlans, ...TEMPLATE_PLANS].map((plan, idx) => (
                                    <button 
                                        key={`${plan.id}-${idx}`}
                                        onClick={() => handleStartLogFromPlan(plan)}
                                        className="w-full text-left p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 hover:border-boss-primary"
                                    >
                                        <div className="font-bold text-sm text-boss-dark dark:text-white">{plan.name}</div>
                                        <div className="text-xs text-boss-muted">{plan.exercises.length} exercises</div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Exercise List for Log */}
                    <div className="space-y-3">
                        {logExercises.map((ex, exIdx) => (
                             <div key={exIdx} className="bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                <div className="flex justify-between items-center mb-2">
                                    <h4 className="font-bold text-sm dark:text-white">{ex.name}</h4>
                                    <button onClick={() => setLogExercises(logExercises.filter((_, i) => i !== exIdx))} className="text-red-400"><Trash2 size={14}/></button>
                                </div>
                                <div className="space-y-1">
                                    {ex.setsDetails?.map((set, setIdx) => (
                                        <div key={setIdx} className="grid grid-cols-6 gap-2 items-center">
                                            <span className="text-xs text-boss-muted col-span-1 text-center">{setIdx+1}</span>
                                            <input 
                                                type="number"
                                                value={set.weight}
                                                onChange={(e) => handleUpdateLogSet(exIdx, setIdx, 'weight', Number(e.target.value))}
                                                className="col-span-2 p-1 rounded bg-white dark:bg-zinc-900 text-center text-xs font-bold"
                                                placeholder="kg"
                                            />
                                            <input 
                                                type="number"
                                                value={set.reps}
                                                onChange={(e) => handleUpdateLogSet(exIdx, setIdx, 'reps', Number(e.target.value))}
                                                className="col-span-2 p-1 rounded bg-white dark:bg-zinc-900 text-center text-xs font-bold"
                                                placeholder="reps"
                                            />
                                        </div>
                                    ))}
                                </div>
                             </div>
                        ))}
                    </div>
                    
                    {/* Add Exercise to Log */}
                    <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-700">
                        <div className="flex gap-2 mb-2">
                            <input 
                                className="flex-1 p-2 rounded bg-white dark:bg-zinc-900 text-xs" 
                                placeholder="Add Exercise..."
                                value={tempExercise.name}
                                onChange={(e) => setTempExercise({...tempExercise, name: e.target.value})}
                            />
                            <button onClick={handleAddExerciseToLog} className="bg-boss-dark text-white p-2 rounded"><Plus size={14}/></button>
                        </div>
                        <div className="flex gap-2">
                             <input type="number" placeholder="Sets" className="w-1/3 p-1.5 rounded bg-white dark:bg-zinc-900 text-xs" value={tempExercise.sets || ''} onChange={e => setTempExercise({...tempExercise, sets: Number(e.target.value)})} />
                             <input type="number" placeholder="Reps" className="w-1/3 p-1.5 rounded bg-white dark:bg-zinc-900 text-xs" value={tempExercise.reps || ''} onChange={e => setTempExercise({...tempExercise, reps: Number(e.target.value)})} />
                             <input type="number" placeholder="Kg" className="w-1/3 p-1.5 rounded bg-white dark:bg-zinc-900 text-xs" value={tempExercise.weight || ''} onChange={e => setTempExercise({...tempExercise, weight: Number(e.target.value)})} />
                        </div>
                    </div>
                </div>

                <div className="p-4 border-t border-zinc-100 dark:border-zinc-800">
                    <button 
                        onClick={handleSaveLog}
                        disabled={!logName || logExercises.length === 0}
                        className="w-full py-3 bg-boss-primary text-white rounded-xl font-bold shadow-lg shadow-boss-primary/20 disabled:opacity-50"
                    >
                        {t.saveLog}
                    </button>
                </div>
            </div>
        </div>
      )}

    </div>
  );
};

export default Fitness;