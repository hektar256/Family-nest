export type AppearanceMode = 'light' | 'dark' | 'system';

export type ThemeId =
  | 'aegean-blue'
  | 'santorini-white'
  | 'mediterranean-olive'
  | 'amalfi-coast'
  | 'mykonos-midnight'
  | 'cyprus-sand'
  | 'coastal-azure'
  | 'terra-cotta'
  | 'galley-classic'
  | 'galley-midnight';

export interface ThemePalette {
  bg: string;
  bgElevated: string;
  surface: string;
  surface2: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentFg: string;
  glass: string;
  privateSurface: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  subtitle: string;
  group: 'Mediterranean' | 'Galley';
  defaultMode?: 'light' | 'dark';
  light: ThemePalette;
  dark: ThemePalette;
}

export type PrimaryTab = 'home' | 'memories' | 'family' | 'activity' | 'more';

export type RouteId =
  | 'home'
  | 'memories'
  | 'family'
  | 'activity'
  | 'more'
  | 'map'
  | 'weight-loss'
  | 'tasks'
  | 'diary'
  | 'events'
  | 'household'
  | 'notifications'
  | 'settings';

export type FamilyRole = 'admin' | 'member';

export interface FamilyMember {
  id: string;
  name: string;
  firstName: string;
  initials: string;
  role: FamilyRole;
  relationship: string;
  email: string;
  birthday: string; // YYYY-MM-DD
  avatarTone: string;
  lastActive: string;
  isOnline: boolean;
  isCurrentUser?: boolean;
  permissions: {
    sharedMemories: boolean;
    manageAlbums: boolean;
    familyEvents: boolean;
    locationSharing: boolean;
    activitySharing: boolean;
  };
  location: {
    enabled: boolean;
    temporaryUntil?: string;
    backgroundPermission: 'granted' | 'while-using' | 'denied';
    label: string;
    address: string;
    updatedAt: string;
    isStale: boolean;
    x: number; // schematic map 0-100
    y: number; // schematic map 0-100
    lat?: number;
    lng?: number;
  };
  activitySummary?: {
    steps: number;
    stepsGoal: number;
    distanceKm: number;
    activeMinutes: number;
    activeGoal: number;
    calories: number;
    caloriesGoal: number;
    weeklySteps: number[];
  };
}

export interface FamilyInvitation {
  id: string;
  email: string;
  name: string;
  relationship: string;
  role: FamilyRole;
  status: 'pending' | 'accepted' | 'revoked';
  sentAt: string;
  link: string;
}

export type OfflineStatus = 'downloaded' | 'downloading' | 'pending';

export interface MemoryComment {
  id: string;
  memberId: string;
  text: string;
  createdAt: string;
}

export interface MemoryReaction {
  memberId: string;
  emoji: string;
}

export interface MemoryViewerRecord {
  memberId: string;
  firstViewedAt: string;
  lastViewedAt: string;
  viewCount: number;
}

export interface MemoryItem {
  id: string;
  type: 'photo' | 'video';
  src: string;
  aspect: 'landscape' | 'portrait' | 'wide';
  title: string;
  caption: string;
  uploadedBy: string;
  uploadedAt: string; // ISO
  originalDate: string; // ISO
  fileType: string;
  fileSizeMb: number;
  durationSec?: number;
  albumIds: string[];
  isFavorite: boolean;
  offlineStatus: OfflineStatus;
  viewers: MemoryViewerRecord[];
  reactions: MemoryReaction[];
  comments: MemoryComment[];
  locationLabel?: string;
  featured?: boolean;
}

export interface Album {
  id: string;
  name: string;
  description: string;
  coverMemoryId: string;
  createdAt: string;
  createdBy: string;
}

export type TaskCategory =
  | 'Household'
  | 'Shopping'
  | 'Maintenance'
  | 'Personal'
  | 'Family'
  | 'Finance'
  | 'Other';

export type TaskPriority = 'low' | 'medium' | 'high';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  priority: TaskPriority;
  category: TaskCategory;
  scope: 'shared' | 'personal';
  createdBy: string;
  assignedTo: string;
  reminder?: string;
  repeat?: 'none' | 'daily' | 'weekly' | 'monthly';
  completed: boolean;
  completedAt?: string;
  subtasks: Subtask[];
  history: string[];
}

export type RsvpStatus = 'going' | 'maybe' | 'declined' | 'pending';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  location: string;
  description: string;
  participants: string[];
  createdBy: string;
  reminder: string;
  repeat: 'none' | 'weekly' | 'monthly' | 'yearly';
  rsvpByMember: Record<string, RsvpStatus>;
  isBirthday?: boolean;
  birthdayMemberId?: string;
}

export interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  date: string; // ISO date
  tags: string[];
  isFavorite: boolean;
  imageSrc?: string;
  moodLabel?: string;
}

export type WorkoutType = 'Walking' | 'Running' | 'Cycling' | 'Gym' | 'Swimming' | 'Other';

export interface WorkoutSession {
  id: string;
  memberId: string;
  type: WorkoutType;
  title: string;
  date: string; // YYYY-MM-DD
  durationMin: number;
  distanceKm?: number;
  calories?: number;
  notes?: string;
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export interface FitnessProgrammeItem {
  id: string;
  day: string;
  title: string;
  durationMin: number;
  focus: string;
  instructions: string;
  completed: boolean;
}

export interface MealLog {
  id: string;
  date: string;
  mealType: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  description: string;
  calories: number;
}

export interface MaintenanceItem {
  id: string;
  item: string;
  category: string;
  description: string;
  lastCompleted: string;
  nextDue: string;
  assignedTo: string;
  notes: string;
  completed: boolean;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  location: string;
  purchaseDate: string;
  warrantyUntil?: string;
  notes: string;
  imageSrc?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timestamp: string; // ISO
  group: 'Today' | 'Yesterday' | 'Earlier';
  type: 'memory' | 'comment' | 'invite' | 'task' | 'birthday' | 'event' | 'maintenance' | 'activity';
  read: boolean;
  targetRoute: RouteId;
  targetId?: string;
}

export interface HomeConfig {
  showDailyOverview: boolean;
  showQuickActions: boolean;
  showRecentMemories: boolean;
  showSchedule: boolean;
  showHouseholdReminders: boolean;
}

export interface NotificationPrefs {
  memories: boolean;
  comments: boolean;
  tasks: boolean;
  events: boolean;
  birthdays: boolean;
  maintenance: boolean;
  activity: boolean;
}
