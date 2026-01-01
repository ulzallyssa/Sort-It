
export interface Workout {
  id: string;
  name: string;
  date: Date;
  exercises: Exercise[];
}

export interface WorkoutPlan {
  id: string;
  name: string;
  exercises: Exercise[];
  category?: 'full' | 'upper' | 'lower' | 'abs';
  equipment?: 'none' | 'dumbbells' | 'band';
}

export interface ExerciseSet {
  weight: number;
  reps: number;
  completed: boolean;
}

export interface Exercise {
  name: string;
  sets: number;
  reps: number;
  weight: number;
  setsDetails?: ExerciseSet[];
}

export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'water';

export interface Meal {
  id: string;
  name: string;
  date: Date;
  category: MealCategory;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  imageUrl?: string;
}

export interface DailyStats {
  date: string; // YYYY-MM-DD
  caloriesIn: number;
  caloriesBurned: number;
  protein?: number;
  carbs?: number;
  fats?: number;
}

export interface MealPrep {
  id: string;
  date: string; // YYYY-MM-DD
  breakfast?: string;
  lunch?: string;
  dinner?: string;
  snack?: string;
}

export interface NutritionGoals {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface ShoppingItem {
  id: string;
  name: string;
  completed: boolean;
}

export type RepeatFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export type ReminderOption = 'none' | 'at_event' | '1h_before' | '1d_before';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  completedDates?: string[]; // Array of ISO Date strings (YYYY-MM-DD) for recurring task completion
  deletedDates?: string[]; // Array of ISO Date strings (YYYY-MM-DD) for recurring instances that were deleted
  date: Date; // Acts as Start Date
  endDate?: Date;
  allDay?: boolean;
  time?: string;
  repeat?: RepeatFrequency;
  reminder?: ReminderOption;
  isRecurring?: boolean;
  translations?: {
    en?: string;
    de?: string;
  };
}

export interface Goal {
  id: string;
  title: string;
  deadline: Date;
  steps: Task[];
  progress: number;
  translations?: {
    en?: string;
    de?: string;
  };
}

export interface MoodEntry {
  date: string; // ISO Date string YYYY-MM-DD
  rating: 1 | 2 | 3 | 4 | 5; // 1 = Bad, 5 = Great
}

export interface Friend {
  id: string;
  name: string;
  avatar: string;
  status: string;
}

export interface Post {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  type: 'workout' | 'nutrition' | 'milestone';
  content: string;
  timestamp: Date;
  likes: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  joinedAt: string;
}

export type Language = 'en' | 'de';
export type Theme = 'light' | 'dark';

export interface AppContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: Theme;
  toggleTheme: () => void;
}
