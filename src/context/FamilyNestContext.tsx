import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import { SocialLogin, type GoogleLoginResponseOnline } from '@capgo/capacitor-social-login';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  Album,
  AppearanceMode,
  CalendarEvent,
  DiaryEntry,
  FamilyInvitation,
  FamilyMember,
  FitnessProgrammeItem,
  HomeConfig,
  InventoryItem,
  MaintenanceItem,
  MealLog,
  MemoryComment,
  MemoryItem,
  MemoryReaction,
  MemoryViewerRecord,
  NotificationItem,
  NotificationPrefs,
  OfflineStatus,
  PrimaryTab,
  RouteId,
  RsvpStatus,
  TaskItem,
  ThemeId,
  WeightEntry,
  WorkoutSession,
} from '../types/familyNest';
import { MEDIA_ASSETS } from '../data/seedData';
import { getThemeById } from '../data/themes';
import {
  auth,
  db,
  extractInviteCode,
  googleProvider,
  handleFirestoreError,
  firebaseConfig,
  makeId,
  OperationType,
  storage,
  testConnection,
} from '../lib/firebase';
import { inferContentType, isVideoFile } from '../lib/mediaUtils';

const PREFS_KEY = 'family_nest_ui_prefs_v2';

interface ToastState {
  id: number;
  message: string;
  tone?: 'default' | 'success' | 'error';
}

const DEFAULT_HOME_CONFIG: HomeConfig = {
  showDailyOverview: true,
  showQuickActions: true,
  showRecentMemories: true,
  showSchedule: true,
  showHouseholdReminders: true,
};

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  memories: true,
  comments: true,
  tasks: true,
  events: true,
  birthdays: true,
  maintenance: true,
  activity: false,
};

const AVATAR_TONES = ['#1d5d8f', '#4d6141', '#9c523b', '#186478', '#7a5f3e', '#2b4570'];

function pickTone(uid: string): string {
  let sum = 0;
  for (let i = 0; i < uid.length; i += 1) sum += uid.charCodeAt(i);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name.trim().slice(0, 2) || 'FN').toUpperCase();
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

function groupForDate(iso: string): NotificationItem['group'] {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now.setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return 'Earlier';
}

function loadLocalUiPrefs(): { themeId: ThemeId; appearanceMode: AppearanceMode } {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        themeId: parsed.themeId ?? 'aegean-blue',
        appearanceMode: parsed.appearanceMode ?? 'light',
      };
    }
  } catch {
    // ignore
  }
  return { themeId: 'aegean-blue', appearanceMode: 'light' };
}

function saveLocalUiPrefs(themeId: ThemeId, appearanceMode: AppearanceMode) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ themeId, appearanceMode }));
  } catch {
    // ignore
  }
}

export interface FamilyMeta {
  id: string;
  name: string;
  motto: string;
  homeAddress: string;
  coverImage: string;
  createdYear: number;
  ownerId: string;
}

interface FamilyNestContextValue {
  // Auth & Workspace
  authUser: User | null;
  authLoading: boolean;
  familyId: string | null;
  familyMeta: FamilyMeta | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  createFamily: (name: string, motto: string, homeAddress: string, relationship: string) => Promise<void>;
  joinFamilyByCode: (codeInput: string, relationship: string) => Promise<void>;
  leaveFamily: () => Promise<void>;
  uploadMediaFile: (file: File, onProgress?: (pct: number) => void) => Promise<string>;
  updateLiveLocation: (enable: boolean, temporaryUntil?: string) => Promise<void>;

  // Preferences
  themeId: ThemeId;
  appearanceMode: AppearanceMode;
  resolvedMode: 'light' | 'dark';
  familyName: string;
  homeConfig: HomeConfig;
  notificationPrefs: NotificationPrefs;
  diaryLocked: boolean;
  biometricEnabled: boolean;
  weightShareEnabled: boolean;
  weightTargetKg: number;
  weightStartKg: number;
  weeklyGoalKg: number;
  hydrationGlasses: number;
  hydrationGoal: number;
  calorieGoal: number;
  autoOfflineEnabled: boolean;

  // Live collections
  members: FamilyMember[];
  invitations: FamilyInvitation[];
  albums: Album[];
  memories: MemoryItem[];
  tasks: TaskItem[];
  events: CalendarEvent[];
  diaryEntries: DiaryEntry[];
  workouts: WorkoutSession[];
  weightEntries: WeightEntry[];
  programme: FitnessProgrammeItem[];
  meals: MealLog[];
  maintenance: MaintenanceItem[];
  inventory: InventoryItem[];
  notifications: NotificationItem[];

  // UI Navigation
  activeRoute: RouteId;
  activeTab: PrimaryTab;
  routeHistory: RouteId[];
  currentUser: FamilyMember;
  unreadNotificationsCount: number;
  selectedMemoryId: string | null;
  toast: ToastState | null;
  navigate: (route: RouteId, targetId?: string) => void;
  goBack: () => void;
  openMemoryViewer: (memoryId: string) => void;
  closeMemoryViewer: () => void;
  showToast: (message: string, tone?: 'default' | 'success' | 'error') => void;
  dismissToast: () => void;

  // Appearance & Settings
  setThemeId: (id: ThemeId) => void;
  setAppearanceMode: (mode: AppearanceMode) => void;
  setHomeConfig: (partial: Partial<HomeConfig>) => void;
  setNotificationPrefs: (partial: Partial<NotificationPrefs>) => void;
  setFamilyName: (name: string) => void;
  setAutoOfflineEnabled: (val: boolean) => void;
  setBiometricEnabled: (val: boolean) => void;
  setDiaryLocked: (val: boolean) => void;
  updateCurrentUserProfile: (updates: Partial<Pick<FamilyMember, 'name' | 'email' | 'relationship'>>) => void;
  resetDemoData: () => void;

  // Memories & Albums
  toggleFavoriteMemory: (id: string) => void;
  toggleMemoryReaction: (memoryId: string, emoji: string) => void;
  addMemoryComment: (memoryId: string, text: string) => void;
  recordMemoryView: (memoryId: string) => void;
  updateMemoryOfflineStatus: (memoryId: string, status: OfflineStatus) => void;
  addUploadedMemory: (item: Omit<MemoryItem, 'id' | 'uploadedAt' | 'originalDate' | 'uploadedBy' | 'viewers' | 'reactions' | 'comments'>) => Promise<void>;
  deleteMemory: (memoryId: string) => void;
  toggleMemoryInAlbum: (memoryId: string, albumId: string) => void;
  createAlbum: (name: string, description: string, coverMemoryId: string) => void;
  renameAlbum: (albumId: string, name: string, description: string, coverMemoryId?: string) => void;
  deleteAlbum: (albumId: string) => void;

  // Family & Privacy
  updateMemberPermissions: (memberId: string, key: keyof FamilyMember['permissions'], value: boolean) => void;
  updateLocationPrivacy: (memberId: string, enabled: boolean, temporaryUntil?: string) => void;
  sendInvitation: (name: string, email: string, relationship: string, role: 'admin' | 'member') => void;
  revokeInvitation: (id: string) => void;
  resendInvitation: (id: string) => void;

  // Tasks
  addTask: (task: Omit<TaskItem, 'id' | 'history' | 'completed' | 'subtasks'> & { subtasks?: { title: string }[] }) => void;
  updateTask: (id: string, updates: Partial<TaskItem>) => void;
  toggleTaskCompleted: (id: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  deleteTask: (id: string) => void;

  // Events
  addEvent: (event: Omit<CalendarEvent, 'id' | 'createdBy' | 'rsvpByMember'>) => void;
  updateEvent: (id: string, updates: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;
  setEventRsvp: (eventId: string, status: RsvpStatus) => void;

  // Diary
  addDiaryEntry: (entry: Omit<DiaryEntry, 'id'>) => void;
  updateDiaryEntry: (id: string, updates: Partial<DiaryEntry>) => void;
  deleteDiaryEntry: (id: string) => void;
  toggleDiaryFavorite: (id: string) => void;

  // Wellness
  addWorkout: (workout: Omit<WorkoutSession, 'id' | 'memberId'>) => void;
  addWeightEntry: (weightKg: number, date: string, note?: string) => void;
  setWeightGoals: (targetKg: number, weeklyKg: number) => void;
  setWeightShareEnabled: (val: boolean) => void;
  toggleProgrammeItem: (id: string) => void;
  setHydrationGlasses: (val: number) => void;
  addMealLog: (meal: Omit<MealLog, 'id'>) => void;
  deleteMealLog: (id: string) => void;

  // Household
  addMaintenance: (item: Omit<MaintenanceItem, 'id'>) => void;
  toggleMaintenanceCompleted: (id: string) => void;
  deleteMaintenance: (id: string) => void;
  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => void;
  updateInventoryItem: (id: string, updates: Partial<InventoryItem>) => void;
  deleteInventoryItem: (id: string) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
}

const FamilyNestContext = createContext<FamilyNestContextValue | null>(null);

const PRIMARY_TABS: PrimaryTab[] = ['home', 'memories', 'family', 'activity', 'more'];

function mapRouteToTab(route: RouteId): PrimaryTab {
  if ((PRIMARY_TABS as string[]).includes(route)) return route as PrimaryTab;
  return 'more';
}

const OFFLINE_CACHE_KEY = 'family_nest_offline_ids_v1';

// Initialize the native Google provider once per app process.
let nativeGoogleLoginInitialization: Promise<void> | null = null;

function loadOfflineIds(): Record<string, OfflineStatus> {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const FamilyNestProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialUi = loadLocalUiPrefs();
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [familyMeta, setFamilyMeta] = useState<FamilyMeta | null>(null);

  // Theme & user preferences
  const [themeId, setThemeIdState] = useState<ThemeId>(initialUi.themeId);
  const [appearanceMode, setAppearanceModeState] = useState<AppearanceMode>(initialUi.appearanceMode);
  const [homeConfig, setHomeConfigState] = useState<HomeConfig>(DEFAULT_HOME_CONFIG);
  const [notificationPrefs, setNotificationPrefsState] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [biometricEnabled, setBiometricEnabledState] = useState(false);
  const [diaryLocked, setDiaryLockedState] = useState(false);
  const [autoOfflineEnabled, setAutoOfflineEnabledState] = useState(true);
  const [weightShareEnabled, setWeightShareEnabledState] = useState(false);
  const [weightStartKg, setWeightStartKg] = useState(75);
  const [weightTargetKg, setWeightTargetKg] = useState(70);
  const [weeklyGoalKg, setWeeklyGoalKg] = useState(0.5);
  const [hydrationGlasses, setHydrationGlassesState] = useState(0);
  const [hydrationGoal, setHydrationGoal] = useState(8);
  const [calorieGoal, setCalorieGoal] = useState(2000);
  const [userEmail, setUserEmail] = useState('');
  const [userProfileDoc, setUserProfileDoc] = useState<{
    displayName: string;
    firstName: string;
    initials: string;
    avatarTone: string;
    relationship: string;
    birthday: string;
  } | null>(null);

  // Live collections
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [invitations, setInvitations] = useState<FamilyInvitation[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [rawMemories, setRawMemories] = useState<MemoryItem[]>([]);
  const [offlineMap, setOfflineMap] = useState<Record<string, OfflineStatus>>(() => loadOfflineIds());
  const [activeViewers, setActiveViewers] = useState<Record<string, MemoryViewerRecord[]>>({});
  const [activeComments, setActiveComments] = useState<Record<string, MemoryComment[]>>({});
  const [activeReactions, setActiveReactions] = useState<Record<string, MemoryReaction[]>>({});
  const [sharedTasks, setSharedTasks] = useState<TaskItem[]>([]);
  const [personalTasks, setPersonalTasks] = useState<TaskItem[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>([]);
  const [programme, setProgramme] = useState<FitnessProgrammeItem[]>([]);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceItem[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Navigation
  const [activeRoute, setActiveRoute] = useState<RouteId>('home');
  const [routeHistory, setRouteHistory] = useState<RouteId[]>(['home']);
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  // Startup connection validation
  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedMode: 'light' | 'dark' =
    appearanceMode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : appearanceMode;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedMode === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');

    const theme = getThemeById(themeId);
    const palette = resolvedMode === 'dark' ? theme.dark : theme.light;
    root.style.setProperty('--fn-bg', palette.bg);
    root.style.setProperty('--fn-bg-elevated', palette.bgElevated);
    root.style.setProperty('--fn-surface', palette.surface);
    root.style.setProperty('--fn-surface-2', palette.surface2);
    root.style.setProperty('--fn-border', palette.border);
    root.style.setProperty('--fn-border-strong', palette.borderStrong);
    root.style.setProperty('--fn-text', palette.text);
    root.style.setProperty('--fn-text-secondary', palette.textSecondary);
    root.style.setProperty('--fn-text-muted', palette.textMuted);
    root.style.setProperty('--fn-accent', palette.accent);
    root.style.setProperty('--fn-accent-hover', palette.accentHover);
    root.style.setProperty('--fn-accent-soft', palette.accentSoft);
    root.style.setProperty('--fn-accent-fg', palette.accentFg);
    root.style.setProperty('--fn-glass', palette.glass);
    root.style.setProperty('--fn-private-surface', palette.privateSurface);
    saveLocalUiPrefs(themeId, appearanceMode);
  }, [themeId, appearanceMode, resolvedMode]);

  const showToast = useCallback((message: string, tone: 'default' | 'success' | 'error' = 'default') => {
    const id = Date.now();
    setToast({ id, message, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  // Auth readiness listener + ensure user profile doc exists
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setFamilyId(null);
        setFamilyMeta(null);
        setMembers([]);
        setInvitations([]);
        setAlbums([]);
        setRawMemories([]);
        setSharedTasks([]);
        setPersonalTasks([]);
        setEvents([]);
        setDiaryEntries([]);
        setWorkouts([]);
        setWeightEntries([]);
        setProgramme([]);
        setMeals([]);
        setMaintenance([]);
        setInventory([]);
        setNotifications([]);
        setUserProfileDoc(null);
        setAuthLoading(false);
        return;
      }

      const userRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const displayName = (user.displayName || user.email?.split('@')[0] || 'Family Member').slice(0, 120);
          const firstName = (displayName.split(/\s+/)[0] || 'Member').slice(0, 60);
          const initials = getInitials(displayName);
          const tone = pickTone(user.uid);
          const prefs = loadLocalUiPrefs();
          await setDoc(userRef, {
            uid: user.uid,
            email: (user.email || '').slice(0, 200),
            displayName,
            firstName,
            initials,
            avatarTone: tone,
            relationship: 'Member',
            birthday: '',
            familyId: '',
            themeId: prefs.themeId,
            appearanceMode: prefs.appearanceMode,
            biometricEnabled: false,
            diaryLocked: false,
            autoOfflineEnabled: true,
            weightShareEnabled: false,
            weightStartKg: 75,
            weightTargetKg: 70,
            weeklyGoalKg: 0.5,
            hydrationGlasses: 0,
            hydrationGoal: 8,
            calorieGoal: 2000,
            homeConfig: DEFAULT_HOME_CONFIG,
            notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to current user profile doc
  const uid = authUser?.uid;
  useEffect(() => {
    if (!uid) return;
    const path = `users/${uid}`;
    const unsub = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        setUserEmail(String(d.email ?? authUser?.email ?? ''));
        setFamilyId(d.familyId ? String(d.familyId) : null);
        if (d.themeId) setThemeIdState(d.themeId as ThemeId);
        if (d.appearanceMode) setAppearanceModeState(d.appearanceMode as AppearanceMode);
        if (d.homeConfig) setHomeConfigState({ ...DEFAULT_HOME_CONFIG, ...d.homeConfig });
        if (d.notificationPrefs) setNotificationPrefsState({ ...DEFAULT_NOTIFICATION_PREFS, ...d.notificationPrefs });
        setBiometricEnabledState(Boolean(d.biometricEnabled));
        setDiaryLockedState(Boolean(d.diaryLocked));
        setAutoOfflineEnabledState(d.autoOfflineEnabled !== false);
        setWeightShareEnabledState(Boolean(d.weightShareEnabled));
        setWeightStartKg(typeof d.weightStartKg === 'number' ? d.weightStartKg : 75);
        setWeightTargetKg(typeof d.weightTargetKg === 'number' ? d.weightTargetKg : 70);
        setWeeklyGoalKg(typeof d.weeklyGoalKg === 'number' ? d.weeklyGoalKg : 0.5);
        setHydrationGlassesState(typeof d.hydrationGlasses === 'number' ? d.hydrationGlasses : 0);
        setHydrationGoal(typeof d.hydrationGoal === 'number' ? d.hydrationGoal : 8);
        setCalorieGoal(typeof d.calorieGoal === 'number' ? d.calorieGoal : 2000);
        setUserProfileDoc({
          displayName: String(d.displayName ?? authUser?.displayName ?? 'Member'),
          firstName: String(d.firstName ?? 'Member'),
          initials: String(d.initials ?? 'FN'),
          avatarTone: String(d.avatarTone ?? pickTone(uid)),
          relationship: String(d.relationship ?? 'Member'),
          birthday: String(d.birthday ?? ''),
        });
      },
      (err) => handleFirestoreError(err, OperationType.GET, path)
    );
    return unsub;
  }, [uid, authUser]);

  // Subscribe to strictly PRIVATE user subcollections
  useEffect(() => {
    if (!uid) return;
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'diary'), where('ownerId', '==', uid), limit(100)),
        (snap) => {
          const items: DiaryEntry[] = snap.docs.map((ds) => {
            const d = ds.data();
            return {
              id: ds.id,
              title: String(d.title ?? ''),
              content: String(d.content ?? ''),
              date: String(d.date ?? tsToIso(d.createdAt)),
              tags: Array.isArray(d.tags) ? d.tags : [],
              isFavorite: Boolean(d.isFavorite),
              moodLabel: d.moodLabel ? String(d.moodLabel) : undefined,
              imageSrc: d.imageSrc ? String(d.imageSrc) : undefined,
            };
          });
          items.sort((a, b) => b.date.localeCompare(a.date));
          setDiaryEntries(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/diary`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'workouts'), where('ownerId', '==', uid), limit(100)),
        (snap) => {
          const items: WorkoutSession[] = snap.docs.map((ds) => {
            const d = ds.data();
            return {
              id: ds.id,
              memberId: uid,
              type: d.type,
              title: String(d.title ?? ''),
              date: String(d.date ?? ''),
              durationMin: Number(d.durationMin ?? 0),
              distanceKm: typeof d.distanceKm === 'number' ? d.distanceKm : undefined,
              calories: typeof d.calories === 'number' ? d.calories : undefined,
            };
          });
          items.sort((a, b) => b.date.localeCompare(a.date));
          setWorkouts(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/workouts`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'weightEntries'), where('ownerId', '==', uid), limit(100)),
        (snap) => {
          const items: WeightEntry[] = snap.docs.map((ds) => {
            const d = ds.data();
            return {
              id: ds.id,
              date: String(d.date ?? ''),
              weightKg: Number(d.weightKg ?? 0),
              note: d.note ? String(d.note) : undefined,
            };
          });
          items.sort((a, b) => a.date.localeCompare(b.date));
          setWeightEntries(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/weightEntries`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'meals'), where('ownerId', '==', uid), limit(100)),
        (snap) => {
          const items: MealLog[] = snap.docs.map((ds) => {
            const d = ds.data();
            return {
              id: ds.id,
              date: String(d.date ?? ''),
              mealType: d.mealType,
              description: String(d.description ?? ''),
              calories: Number(d.calories ?? 0),
            };
          });
          items.sort((a, b) => b.date.localeCompare(a.date));
          setMeals(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/meals`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'programme'), where('ownerId', '==', uid), limit(50)),
        (snap) => {
          setProgramme(
            snap.docs.map((ds) => {
              const d = ds.data();
              return {
                id: ds.id,
                day: String(d.day ?? ''),
                title: String(d.title ?? ''),
                durationMin: Number(d.durationMin ?? 30),
                focus: String(d.focus ?? ''),
                instructions: String(d.instructions ?? ''),
                completed: Boolean(d.completed),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/programme`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'personalTasks'), where('createdBy', '==', uid), limit(100)),
        (snap) => {
          setPersonalTasks(
            snap.docs.map((ds) => {
              const d = ds.data();
              return {
                id: ds.id,
                title: String(d.title ?? ''),
                description: String(d.description ?? ''),
                dueDate: String(d.dueDate ?? ''),
                dueTime: d.dueTime ? String(d.dueTime) : undefined,
                priority: d.priority ?? 'medium',
                category: d.category ?? 'Personal',
                scope: 'personal',
                createdBy: String(d.createdBy ?? uid),
                assignedTo: String(d.assignedTo ?? uid),
                repeat: d.repeat ?? 'none',
                completed: Boolean(d.completed),
                subtasks: Array.isArray(d.subtasks) ? d.subtasks : [],
                history: Array.isArray(d.history) ? d.history : [],
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/personalTasks`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'notifications'), where('ownerId', '==', uid), limit(60)),
        (snap) => {
          const items: NotificationItem[] = snap.docs.map((ds) => {
            const d = ds.data();
            const ts = tsToIso(d.createdAt);
            return {
              id: ds.id,
              title: String(d.title ?? ''),
              body: String(d.body ?? ''),
              timestamp: ts,
              group: groupForDate(ts),
              type: d.type ?? 'event',
              read: Boolean(d.read),
              targetRoute: d.targetRoute ?? 'home',
              targetId: d.targetId ? String(d.targetId) : undefined,
            };
          });
          items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
          setNotifications(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`)
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [uid]);

  // Subscribe to SHARED family workspace collections
  useEffect(() => {
    if (!uid || !familyId) {
      setFamilyMeta(null);
      setMembers([]);
      setInvitations([]);
      setAlbums([]);
      setRawMemories([]);
      setSharedTasks([]);
      setEvents([]);
      setMaintenance([]);
      setInventory([]);
      return;
    }

    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'families', familyId),
        (snap) => {
          if (!snap.exists()) {
            setFamilyMeta(null);
            return;
          }
          const d = snap.data();
          setFamilyMeta({
            id: snap.id,
            name: String(d.name ?? 'Family Nest'),
            motto: String(d.motto ?? ''),
            homeAddress: String(d.homeAddress ?? ''),
            coverImage: String(d.coverImage ?? MEDIA_ASSETS.terrace),
            createdYear: Number(d.createdYear ?? new Date().getFullYear()),
            ownerId: String(d.ownerId ?? ''),
          });
        },
        (err) => handleFirestoreError(err, OperationType.GET, `families/${familyId}`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'members'), limit(50)),
        (snap) => {
          setMembers(
            snap.docs.map((ds) => {
              const d = ds.data();
              const isMe = ds.id === uid;
              const loc = d.location ?? {};
              const perms = d.permissions ?? {};
              return {
                id: ds.id,
                name: String(d.name ?? 'Member'),
                firstName: String(d.firstName ?? 'Member'),
                initials: String(d.initials ?? 'FN'),
                role: d.role === 'admin' ? 'admin' : 'member',
                relationship: String(d.relationship ?? 'Member'),
                email: isMe ? userEmail : '',
                birthday: String(d.birthday ?? ''),
                avatarTone: String(d.avatarTone ?? pickTone(ds.id)),
                lastActive: isMe ? 'Active now' : 'Member',
                isOnline: isMe,
                isCurrentUser: isMe,
                permissions: {
                  sharedMemories: perms.sharedMemories !== false,
                  manageAlbums: Boolean(perms.manageAlbums),
                  familyEvents: perms.familyEvents !== false,
                  locationSharing: Boolean(perms.locationSharing),
                  activitySharing: perms.activitySharing !== false,
                },
                location: {
                  enabled: Boolean(loc.enabled),
                  temporaryUntil: loc.temporaryUntil ? String(loc.temporaryUntil) : undefined,
                  backgroundPermission: loc.backgroundPermission ?? 'while-using',
                  label: String(loc.label ?? (loc.enabled ? 'Shared location' : 'Sharing paused')),
                  address: String(loc.address ?? (loc.enabled ? 'GPS coordinates shared' : 'Unavailable — sharing paused')),
                  updatedAt: String(loc.updatedAt ?? (loc.enabled ? 'Recently' : 'Off')),
                  isStale: !loc.enabled,
                  x: typeof loc.x === 'number' ? loc.x : 50,
                  y: typeof loc.y === 'number' ? loc.y : 50,
                  lat: typeof loc.lat === 'number' ? loc.lat : undefined,
                  lng: typeof loc.lng === 'number' ? loc.lng : undefined,
                },
                activitySummary: d.activitySummary ?? undefined,
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `families/${familyId}/members`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'invitations'), limit(50)),
        (snap) => {
          setInvitations(
            snap.docs.map((ds) => {
              const d = ds.data();
              return {
                id: ds.id,
                email: '',
                name: String(d.name ?? ''),
                relationship: String(d.relationship ?? ''),
                role: d.role === 'admin' ? 'admin' : 'member',
                status: d.status ?? 'pending',
                sentAt: tsToIso(d.createdAt).slice(0, 10),
                link: String(d.code ?? ds.id),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `families/${familyId}/invitations`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'albums'), limit(50)),
        (snap) => {
          setAlbums(
            snap.docs.map((ds) => {
              const d = ds.data();
              return {
                id: ds.id,
                name: String(d.name ?? ''),
                description: String(d.description ?? ''),
                coverMemoryId: String(d.coverMemoryId ?? ''),
                createdAt: tsToIso(d.createdAt).slice(0, 10),
                createdBy: String(d.createdBy ?? ''),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `families/${familyId}/albums`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'memories'), limit(100)),
        (snap) => {
          const items: MemoryItem[] = snap.docs.map((ds) => {
            const d = ds.data();
            const favs: string[] = Array.isArray(d.favoriteBy) ? d.favoriteBy : [];
            const createdIso = tsToIso(d.createdAt);
            return {
              id: ds.id,
              type: d.type === 'video' ? 'video' : 'photo',
              src: String(d.src ?? ''),
              aspect: d.aspect === 'portrait' || d.aspect === 'wide' ? d.aspect : 'landscape',
              title: String(d.title ?? ''),
              caption: String(d.caption ?? ''),
              uploadedBy: String(d.uploadedBy ?? ''),
              uploadedAt: createdIso,
              originalDate: createdIso,
              fileType: String(d.fileType ?? 'image/jpeg'),
              fileSizeMb: Number(d.fileSizeMb ?? 0),
              durationSec: typeof d.durationSec === 'number' ? d.durationSec : undefined,
              albumIds: Array.isArray(d.albumIds) ? d.albumIds : [],
              isFavorite: favs.includes(uid),
              offlineStatus: 'pending',
              locationLabel: d.locationLabel ? String(d.locationLabel) : undefined,
              viewers: [],
              reactions: [],
              comments: [],
            };
          });
          items.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
          setRawMemories(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `families/${familyId}/memories`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'tasks'), limit(100)),
        (snap) => {
          setSharedTasks(
            snap.docs.map((ds) => {
              const d = ds.data();
              return {
                id: ds.id,
                title: String(d.title ?? ''),
                description: String(d.description ?? ''),
                dueDate: String(d.dueDate ?? ''),
                dueTime: d.dueTime ? String(d.dueTime) : undefined,
                priority: d.priority ?? 'medium',
                category: d.category ?? 'Household',
                scope: 'shared',
                createdBy: String(d.createdBy ?? ''),
                assignedTo: String(d.assignedTo ?? ''),
                repeat: d.repeat ?? 'none',
                completed: Boolean(d.completed),
                subtasks: Array.isArray(d.subtasks) ? d.subtasks : [],
                history: Array.isArray(d.history) ? d.history : [],
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `families/${familyId}/tasks`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'events'), limit(100)),
        (snap) => {
          const items: CalendarEvent[] = snap.docs.map((ds) => {
            const d = ds.data();
            return {
              id: ds.id,
              title: String(d.title ?? ''),
              date: String(d.date ?? ''),
              startTime: String(d.startTime ?? '18:00'),
              endTime: String(d.endTime ?? '20:00'),
              location: String(d.location ?? ''),
              description: String(d.description ?? ''),
              participants: [],
              createdBy: String(d.createdBy ?? ''),
              reminder: String(d.reminder ?? '1 hour before'),
              repeat: d.repeat ?? 'none',
              isBirthday: Boolean(d.isBirthday),
              rsvpByMember: d.rsvpByMember ?? {},
            };
          });
          items.sort((a, b) => a.date.localeCompare(b.date));
          setEvents(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `families/${familyId}/events`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'maintenance'), limit(100)),
        (snap) => {
          setMaintenance(
            snap.docs.map((ds) => {
              const d = ds.data();
              return {
                id: ds.id,
                item: String(d.item ?? ''),
                category: String(d.category ?? 'General'),
                description: String(d.description ?? ''),
                lastCompleted: String(d.lastCompleted ?? ''),
                nextDue: String(d.nextDue ?? ''),
                assignedTo: String(d.assignedTo ?? ''),
                notes: String(d.notes ?? ''),
                completed: Boolean(d.completed),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `families/${familyId}/maintenance`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'inventory'), limit(100)),
        (snap) => {
          setInventory(
            snap.docs.map((ds) => {
              const d = ds.data();
              return {
                id: ds.id,
                name: String(d.name ?? ''),
                category: String(d.category ?? 'Home'),
                quantity: Number(d.quantity ?? 1),
                location: String(d.location ?? ''),
                purchaseDate: String(d.purchaseDate ?? ''),
                warrantyUntil: d.warrantyUntil ? String(d.warrantyUntil) : undefined,
                notes: String(d.notes ?? ''),
                imageSrc: d.imageSrc ? String(d.imageSrc) : undefined,
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `families/${familyId}/inventory`)
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [uid, familyId, userEmail]);

  // Subscribe to selected memory's viewers, comments, and reactions in real time
  useEffect(() => {
    if (!uid || !familyId || !selectedMemoryId) return;
    const base = `families/${familyId}/memories/${selectedMemoryId}`;
    const u1 = onSnapshot(
      query(collection(db, base, 'viewers'), limit(50)),
      (snap) => {
        setActiveViewers((prev) => ({
          ...prev,
          [selectedMemoryId]: snap.docs.map((ds) => {
            const d = ds.data();
            return {
              memberId: ds.id,
              firstViewedAt: tsToIso(d.firstViewedAt),
              lastViewedAt: tsToIso(d.lastViewedAt),
              viewCount: Number(d.viewCount ?? 1),
            };
          }),
        }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/viewers`)
    );
    const u2 = onSnapshot(
      query(collection(db, base, 'comments'), limit(100)),
      (snap) => {
        const list = snap.docs.map((ds) => {
          const d = ds.data();
          return {
            id: ds.id,
            memberId: String(d.memberId ?? ''),
            text: String(d.text ?? ''),
            createdAt: tsToIso(d.createdAt),
          };
        });
        list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        setActiveComments((prev) => ({ ...prev, [selectedMemoryId]: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/comments`)
    );
    const u3 = onSnapshot(
      query(collection(db, base, 'reactions'), limit(100)),
      (snap) => {
        setActiveReactions((prev) => ({
          ...prev,
          [selectedMemoryId]: snap.docs.map((ds) => {
            const d = ds.data();
            return {
              memberId: String(d.memberId ?? ''),
              emoji: String(d.emoji ?? '❤️'),
            };
          }),
        }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/reactions`)
    );
    return () => {
      u1();
      u2();
      u3();
    };
  }, [uid, familyId, selectedMemoryId]);

  const memories = useMemo<MemoryItem[]>(() => {
    return rawMemories.map((m) => ({
      ...m,
      offlineStatus: offlineMap[m.id] ?? m.offlineStatus,
      viewers: activeViewers[m.id] ?? [],
      comments: activeComments[m.id] ?? [],
      reactions: activeReactions[m.id] ?? [],
    }));
  }, [rawMemories, offlineMap, activeViewers, activeComments, activeReactions]);

  const tasks = useMemo(() => [...sharedTasks, ...personalTasks], [sharedTasks, personalTasks]);

  const currentUser = useMemo<FamilyMember>(() => {
    const found = members.find((m) => m.isCurrentUser);
    if (found) return found;
    const name = userProfileDoc?.displayName ?? authUser?.displayName ?? 'Member';
    return {
      id: uid ?? 'guest',
      name,
      firstName: userProfileDoc?.firstName ?? name.split(' ')[0] ?? 'Member',
      initials: userProfileDoc?.initials ?? getInitials(name),
      role: 'member',
      relationship: userProfileDoc?.relationship ?? 'Member',
      email: userEmail || authUser?.email || '',
      birthday: userProfileDoc?.birthday ?? '',
      avatarTone: userProfileDoc?.avatarTone ?? pickTone(uid ?? 'guest'),
      lastActive: 'Active now',
      isOnline: true,
      isCurrentUser: true,
      permissions: {
        sharedMemories: true,
        manageAlbums: false,
        familyEvents: true,
        locationSharing: false,
        activitySharing: true,
      },
      location: {
        enabled: false,
        backgroundPermission: 'denied',
        label: 'Sharing paused',
        address: 'Unavailable — sharing paused',
        updatedAt: 'Off',
        isStale: true,
        x: 50,
        y: 50,
      },
    };
  }, [members, userProfileDoc, authUser, uid, userEmail]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // --- Auth & Family Onboarding ---
  const signInWithGoogle = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      // Keep the existing browser sign-in behavior for the web app.
      await signInWithPopup(auth, googleProvider);
      return;
    }

    // Android/iOS must use the native account picker, not an OAuth popup
    // embedded in the Capacitor WebView.
    if (!nativeGoogleLoginInitialization) {
      nativeGoogleLoginInitialization = SocialLogin.initialize({
        google: {
          webClientId: firebaseConfig.oAuthClientId,
          mode: 'online',
        },
      });
    }
    await nativeGoogleLoginInitialization;

    const response = await SocialLogin.login({
      provider: 'google',
      // Email and basic profile are included by default on Android.
      // Do not pass scopes on the stock Capacitor BridgeActivity; custom scopes
      // require the plugin's modified MainActivity integration.
      options: {},
    });

    if (response.result.responseType !== 'online') {
      throw new Error('Google sign-in did not return an online ID token.');
    }

    const googleResult = response.result as GoogleLoginResponseOnline;
    if (!googleResult.idToken) {
      throw new Error('Google sign-in did not return an ID token. Check the Android OAuth client ID and signing certificate.');
    }

    const credential = GoogleAuthProvider.credential(googleResult.idToken);
    await signInWithCredential(auth, credential);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out', 'default');
  }, [showToast]);

  const createFamily = useCallback(
    async (name: string, motto: string, homeAddress: string, relationship: string) => {
      if (!auth.currentUser) throw new Error('Please sign in first.');
      const me = auth.currentUser;
      const newFamilyId = makeId('fam');
      const displayName = (userProfileDoc?.displayName || me.displayName || me.email?.split('@')[0] || 'Member').slice(0, 120);
      const firstName = (displayName.split(/\s+/)[0] || 'Member').slice(0, 60);
      const initials = getInitials(displayName);
      const tone = pickTone(me.uid);

      const batch = writeBatch(db);
      batch.set(doc(db, 'families', newFamilyId), {
        id: newFamilyId,
        name: name.slice(0, 100),
        motto: motto.slice(0, 140),
        homeAddress: homeAddress.slice(0, 200),
        coverImage: MEDIA_ASSETS.terrace,
        createdYear: new Date().getFullYear(),
        ownerId: me.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'families', newFamilyId, 'members', me.uid), {
        uid: me.uid,
        name: displayName,
        firstName,
        initials,
        role: 'admin',
        relationship: relationship.slice(0, 80),
        birthday: userProfileDoc?.birthday ?? '',
        avatarTone: tone,
        permissions: {
          sharedMemories: true,
          manageAlbums: true,
          familyEvents: true,
          locationSharing: false,
          activitySharing: true,
        },
        location: {
          enabled: false,
          backgroundPermission: 'denied',
          label: 'Sharing paused',
          address: 'Unavailable — sharing paused',
          updatedAt: 'Off',
          x: 50,
          y: 50,
        },
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', me.uid), {
        familyId: newFamilyId,
        relationship: relationship.slice(0, 80),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        showToast(`${name} workspace created`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `families/${newFamilyId}`);
      }
    },
    [userProfileDoc, showToast]
  );

  const joinFamilyByCode = useCallback(
    async (codeInput: string, relationship: string) => {
      if (!auth.currentUser) throw new Error('Please sign in first.');
      const me = auth.currentUser;
      const code = extractInviteCode(codeInput);
      const inviteSnap = await getDoc(doc(db, 'inviteCodes', code));
      if (!inviteSnap.exists()) {
        throw new Error('Invite code not found. Check the code with your family admin.');
      }
      const inv = inviteSnap.data();
      if (inv.status !== 'pending') {
        throw new Error(`This invite code is ${inv.status}. Request a fresh invite.`);
      }
      const targetFamilyId = String(inv.familyId);
      const displayName = (userProfileDoc?.displayName || me.displayName || me.email?.split('@')[0] || 'Member').slice(0, 120);
      const firstName = (displayName.split(/\s+/)[0] || 'Member').slice(0, 60);
      const initials = getInitials(displayName);
      const tone = pickTone(me.uid);

      const batch = writeBatch(db);
      batch.update(doc(db, 'inviteCodes', code), {
        status: 'accepted',
        acceptedBy: me.uid,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'families', targetFamilyId, 'invitations', code), {
        status: 'accepted',
        acceptedBy: me.uid,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'families', targetFamilyId, 'members', me.uid), {
        uid: me.uid,
        name: displayName,
        firstName,
        initials,
        role: 'member',
        relationship: (relationship || inv.relationship || 'Member').slice(0, 80),
        birthday: userProfileDoc?.birthday ?? '',
        avatarTone: tone,
        joinedWithInvite: code,
        permissions: {
          sharedMemories: true,
          manageAlbums: false,
          familyEvents: true,
          locationSharing: false,
          activitySharing: true,
        },
        location: {
          enabled: false,
          backgroundPermission: 'denied',
          label: 'Sharing paused',
          address: 'Unavailable — sharing paused',
          updatedAt: 'Off',
          x: 50,
          y: 50,
        },
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', me.uid), {
        familyId: targetFamilyId,
        relationship: (relationship || inv.relationship || 'Member').slice(0, 80),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        showToast(`Joined ${inv.familyName}`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `inviteCodes/${code}`);
      }
    },
    [userProfileDoc, showToast]
  );

  const leaveFamily = useCallback(async () => {
    if (!uid || !familyId) return;
    try {
      await updateDoc(doc(db, 'users', uid), { familyId: '', updatedAt: serverTimestamp() });
      showToast('Left family workspace', 'default');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  }, [uid, familyId, showToast]);

  // --- Helper: update user pref doc safely ---
  const patchUserDoc = useCallback(
    (payload: Record<string, unknown>) => {
      if (!uid) return;
      updateDoc(doc(db, 'users', uid), { ...payload, updatedAt: serverTimestamp() }).catch((err) =>
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`)
      );
    },
    [uid]
  );

  const pushPersonalNotification = useCallback(
    (title: string, body: string, type: NotificationItem['type'], targetRoute: RouteId, targetId?: string) => {
      if (!uid) return;
      const id = makeId('ntf');
      const payload: Record<string, unknown> = {
        id,
        ownerId: uid,
        title: title.slice(0, 160),
        body: body.slice(0, 400),
        type,
        read: false,
        targetRoute,
        createdAt: serverTimestamp(),
      };
      if (targetId) payload.targetId = targetId;
      setDoc(doc(db, 'users', uid, 'notifications', id), payload).catch(() => {});
    },
    [uid]
  );

  // --- Real Firebase Storage Media Upload ---
  const uploadMediaFile = useCallback(
    (file: File, onProgress?: (pct: number) => void): Promise<string> => {
      if (!uid || !familyId) return Promise.reject(new Error('No active family workspace.'));
      if (file.size === 0) return Promise.reject(new Error('This file appears to be empty.'));
      const kind: 'photo' | 'video' = isVideoFile(file) ? 'video' : 'photo';
      const contentType = inferContentType(file, kind);
      const fallbackExt = kind === 'video' ? 'mp4' : 'jpg';
      const cleaned = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60) || `memory.${fallbackExt}`;
      const hasExt = /\.[a-zA-Z0-9]{2,5}$/.test(cleaned);
      const safeName = hasExt ? cleaned : `${cleaned}.${fallbackExt}`;
      const storageRef = ref(storage, `families/${familyId}/memories/${Date.now()}_${safeName}`);
      const metadata = {
        contentType,
        cacheControl: 'public, max-age=31536000',
      };
      return new Promise((resolve, reject) => {
        const task = uploadBytesResumable(storageRef, file, metadata);
        task.on(
          'state_changed',
          (snap) => {
            const pct = Math.round((snap.bytesTransferred / Math.max(1, snap.totalBytes)) * 100);
            onProgress?.(pct);
          },
          (err) => reject(err),
          async () => {
            try {
              const url = await getDownloadURL(task.snapshot.ref);
              resolve(url);
            } catch (err) {
              reject(err);
            }
          }
        );
      });
    },
    [uid, familyId]
  );

  // --- Real Browser Geolocation ---
  const updateLiveLocation = useCallback(
    async (enable: boolean, temporaryUntil?: string) => {
      if (!uid || !familyId) return;
      if (!enable) {
        const me = members.find((m) => m.id === uid);
        await updateDoc(doc(db, 'families', familyId, 'members', uid), {
          permissions: { ...(me?.permissions ?? {}), locationSharing: false },
          location: {
            enabled: false,
            backgroundPermission: 'denied',
            label: 'Sharing paused',
            address: 'Unavailable — sharing paused',
            updatedAt: 'Off',
            x: me?.location.x ?? 50,
            y: me?.location.y ?? 50,
          },
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/members/${uid}`));
        showToast('Location sharing paused', 'success');
        return;
      }

      if (!('geolocation' in navigator)) {
        showToast('Geolocation is unavailable on this browser', 'error');
        return;
      }

      return new Promise<void>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const lat = Number(pos.coords.latitude.toFixed(5));
            const lng = Number(pos.coords.longitude.toFixed(5));
            const me = members.find((m) => m.id === uid);
            // Map lat/lng onto 15..85 grid for schematic backdrop readability
            const x = 15 + ((Math.abs(lng * 10) % 70));
            const y = 15 + ((Math.abs(lat * 10) % 70));
            const timeLabel = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit' }).format(new Date());
            await updateDoc(doc(db, 'families', familyId, 'members', uid), {
              permissions: { ...(me?.permissions ?? {}), locationSharing: true },
              location: {
                enabled: true,
                ...(temporaryUntil ? { temporaryUntil } : {}),
                backgroundPermission: 'while-using',
                label: 'Current GPS Position',
                address: `${lat}, ${lng}`,
                updatedAt: `Updated ${timeLabel}`,
                lat,
                lng,
                x,
                y,
              },
              updatedAt: serverTimestamp(),
            }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/members/${uid}`));
            showToast('Live GPS location shared', 'success');
            resolve();
          },
          (geoErr) => {
            showToast(`Location permission denied: ${geoErr.message}`, 'error');
            resolve();
          },
          { enableHighAccuracy: true, timeout: 10000 }
        );
      });
    },
    [uid, familyId, members, showToast]
  );

  // --- Viewer Recording ---
  const recordMemoryView = useCallback(
    (memoryId: string) => {
      if (!uid || !familyId) return;
      const viewerRef = doc(db, 'families', familyId, 'memories', memoryId, 'viewers', uid);
      void (async () => {
        try {
          const snap = await getDoc(viewerRef);
          if (snap.exists()) {
            await updateDoc(viewerRef, {
              name: currentUser.name.slice(0, 120),
              initials: currentUser.initials.slice(0, 4),
              avatarTone: currentUser.avatarTone.slice(0, 20),
              viewCount: increment(1),
              lastViewedAt: serverTimestamp(),
            });
          } else {
            await setDoc(viewerRef, {
              memberId: uid,
              name: currentUser.name.slice(0, 120),
              initials: currentUser.initials.slice(0, 4),
              avatarTone: currentUser.avatarTone.slice(0, 20),
              viewCount: 1,
              firstViewedAt: serverTimestamp(),
              lastViewedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `families/${familyId}/memories/${memoryId}/viewers/${uid}`);
        }
      })();
    },
    [uid, familyId, currentUser]
  );

  const openMemoryViewer = useCallback(
    (memoryId: string) => {
      setSelectedMemoryId(memoryId);
      recordMemoryView(memoryId);
    },
    [recordMemoryView]
  );

  const closeMemoryViewer = useCallback(() => setSelectedMemoryId(null), []);

  const navigate = useCallback(
    (route: RouteId, targetId?: string) => {
      setActiveRoute(route);
      setRouteHistory((prev) => {
        if ((PRIMARY_TABS as string[]).includes(route)) return [route];
        if (prev[prev.length - 1] === route) return prev;
        return [...prev.slice(-8), route];
      });
      if (route === 'memories' && targetId) openMemoryViewer(targetId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [openMemoryViewer]
  );

  const goBack = useCallback(() => {
    setRouteHistory((prev) => {
      if (prev.length <= 1) {
        setActiveRoute('more');
        return ['more'];
      }
      const next = prev.slice(0, -1);
      setActiveRoute(next[next.length - 1]);
      return next;
    });
  }, []);

  // --- Preferences Setters ---
  const setThemeId = useCallback(
    (id: ThemeId) => {
      setThemeIdState(id);
      patchUserDoc({ themeId: id });
      showToast(`Theme updated to ${getThemeById(id).name}`, 'success');
    },
    [patchUserDoc, showToast]
  );

  const setAppearanceMode = useCallback(
    (mode: AppearanceMode) => {
      setAppearanceModeState(mode);
      patchUserDoc({ appearanceMode: mode });
    },
    [patchUserDoc]
  );

  const setHomeConfig = useCallback(
    (partial: Partial<HomeConfig>) => {
      setHomeConfigState((prev) => {
        const next = { ...prev, ...partial };
        patchUserDoc({ homeConfig: next });
        return next;
      });
    },
    [patchUserDoc]
  );

  const setNotificationPrefs = useCallback(
    (partial: Partial<NotificationPrefs>) => {
      setNotificationPrefsState((prev) => {
        const next = { ...prev, ...partial };
        patchUserDoc({ notificationPrefs: next });
        return next;
      });
    },
    [patchUserDoc]
  );

  const setFamilyName = useCallback(
    (name: string) => {
      if (!familyId || !name.trim()) return;
      updateDoc(doc(db, 'families', familyId), {
        name: name.trim().slice(0, 100),
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}`));
    },
    [familyId]
  );

  const setAutoOfflineEnabled = useCallback((val: boolean) => {
    setAutoOfflineEnabledState(val);
    patchUserDoc({ autoOfflineEnabled: val });
  }, [patchUserDoc]);

  const setBiometricEnabled = useCallback((val: boolean) => {
    setBiometricEnabledState(val);
    patchUserDoc({ biometricEnabled: val });
  }, [patchUserDoc]);

  const setDiaryLocked = useCallback((val: boolean) => {
    setDiaryLockedState(val);
    patchUserDoc({ diaryLocked: val });
  }, [patchUserDoc]);

  const updateCurrentUserProfile = useCallback(
    (updates: Partial<Pick<FamilyMember, 'name' | 'email' | 'relationship'>>) => {
      if (!uid) return;
      const nextName = (updates.name ?? currentUser.name).trim().slice(0, 120);
      const firstName = (nextName.split(/\s+/)[0] || 'Member').slice(0, 60);
      const initials = getInitials(nextName);
      const rel = (updates.relationship ?? currentUser.relationship).slice(0, 80);
      patchUserDoc({ displayName: nextName, firstName, initials, relationship: rel });
      if (familyId) {
        updateDoc(doc(db, 'families', familyId, 'members', uid), {
          name: nextName,
          firstName,
          initials,
          relationship: rel,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/members/${uid}`));
      }
      showToast('Profile saved', 'success');
    },
    [uid, familyId, currentUser, patchUserDoc, showToast]
  );

  const resetDemoData = useCallback(() => {
    showToast('Live cloud workspace active — manage items directly in each module.', 'default');
  }, [showToast]);

  // --- Memories & Albums CRUD ---
  const toggleFavoriteMemory = useCallback(
    (id: string) => {
      if (!uid || !familyId) return;
      const mem = rawMemories.find((m) => m.id === id);
      if (!mem) return;
      updateDoc(doc(db, 'families', familyId, 'memories', id), {
        favoriteBy: mem.isFavorite ? arrayRemove(uid) : arrayUnion(uid),
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/memories/${id}`));
    },
    [uid, familyId, rawMemories]
  );

  const toggleMemoryReaction = useCallback(
    (memoryId: string, emoji: string) => {
      if (!uid || !familyId) return;
      const safeKey = `${uid}_${Array.from(emoji).map((c) => c.codePointAt(0)).join('_')}`;
      const rRef = doc(db, 'families', familyId, 'memories', memoryId, 'reactions', safeKey);
      const exists = (activeReactions[memoryId] ?? []).some((r) => r.memberId === uid && r.emoji === emoji);
      if (exists) {
        deleteDoc(rRef).catch((err) => handleFirestoreError(err, OperationType.DELETE, rRef.path));
      } else {
        setDoc(rRef, { memberId: uid, emoji: emoji.slice(0, 16), createdAt: serverTimestamp() }).catch((err) =>
          handleFirestoreError(err, OperationType.CREATE, rRef.path)
        );
      }
    },
    [uid, familyId, activeReactions]
  );

  const addMemoryComment = useCallback(
    (memoryId: string, text: string) => {
      if (!uid || !familyId || !text.trim()) return;
      const id = makeId('cmt');
      setDoc(doc(db, 'families', familyId, 'memories', memoryId, 'comments', id), {
        id,
        memberId: uid,
        memberName: currentUser.name.slice(0, 120),
        initials: currentUser.initials.slice(0, 4),
        avatarTone: currentUser.avatarTone.slice(0, 20),
        text: text.trim().slice(0, 600),
        createdAt: serverTimestamp(),
      })
        .then(() => showToast('Comment posted', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `families/${familyId}/memories/${memoryId}/comments/${id}`));
    },
    [uid, familyId, currentUser, showToast]
  );

  const updateMemoryOfflineStatus = useCallback((memoryId: string, status: OfflineStatus) => {
    setOfflineMap((prev) => {
      const next = { ...prev, [memoryId]: status };
      try { localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const addUploadedMemory = useCallback(
    async (item: Omit<MemoryItem, 'id' | 'uploadedAt' | 'originalDate' | 'uploadedBy' | 'viewers' | 'reactions' | 'comments'>) => {
      if (!uid || !familyId) throw new Error('No active family workspace.');
      const id = makeId('mem');
      try {
        await setDoc(doc(db, 'families', familyId, 'memories', id), {
          id,
          type: item.type,
          src: item.src.slice(0, 1200),
          aspect: item.aspect,
          title: item.title.slice(0, 140),
          caption: item.caption.slice(0, 1000),
          uploadedBy: uid,
          fileType: item.fileType.slice(0, 80),
          fileSizeMb: Number(item.fileSizeMb) || 0,
          ...(typeof item.durationSec === 'number' && Number.isFinite(item.durationSec)
            ? { durationSec: Math.max(1, Math.round(item.durationSec)) }
            : {}),
          albumIds: item.albumIds.slice(0, 20),
          locationLabel: (item.locationLabel ?? '').slice(0, 120),
          favoriteBy: item.isFavorite ? [uid] : [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushPersonalNotification(
          item.type === 'video' ? 'New video added' : 'New photo added',
          `${item.title} was saved to Family Memories.`,
          'memory',
          'memories',
          id
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `families/${familyId}/memories/${id}`);
      }
    },
    [uid, familyId, pushPersonalNotification]
  );

  const deleteMemory = useCallback(
    (memoryId: string) => {
      if (!familyId) return;
      deleteDoc(doc(db, 'families', familyId, 'memories', memoryId))
        .then(() => {
          setSelectedMemoryId((cur) => (cur === memoryId ? null : cur));
          showToast('Memory deleted', 'default');
        })
        .catch((err) => handleFirestoreError(err, OperationType.DELETE, `families/${familyId}/memories/${memoryId}`));
    },
    [familyId, showToast]
  );

  const toggleMemoryInAlbum = useCallback(
    (memoryId: string, albumId: string) => {
      if (!familyId) return;
      const mem = rawMemories.find((m) => m.id === memoryId);
      if (!mem) return;
      const has = mem.albumIds.includes(albumId);
      updateDoc(doc(db, 'families', familyId, 'memories', memoryId), {
        albumIds: has ? arrayRemove(albumId) : arrayUnion(albumId),
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/memories/${memoryId}`));
    },
    [familyId, rawMemories]
  );

  const createAlbum = useCallback(
    (name: string, description: string, coverMemoryId: string) => {
      if (!uid || !familyId) return;
      const id = makeId('alb');
      setDoc(doc(db, 'families', familyId, 'albums', id), {
        id,
        name: name.trim().slice(0, 100),
        description: description.trim().slice(0, 400),
        coverMemoryId: coverMemoryId.slice(0, 128),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
        .then(() => showToast('Album created', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `families/${familyId}/albums/${id}`));
    },
    [uid, familyId, showToast]
  );

  const renameAlbum = useCallback(
    (albumId: string, name: string, description: string, coverMemoryId?: string) => {
      if (!familyId) return;
      const payload: Record<string, unknown> = {
        name: name.trim().slice(0, 100),
        description: description.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      };
      if (coverMemoryId) payload.coverMemoryId = coverMemoryId.slice(0, 128);
      updateDoc(doc(db, 'families', familyId, 'albums', albumId), payload)
        .then(() => showToast('Album updated', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/albums/${albumId}`));
    },
    [familyId, showToast]
  );

  const deleteAlbum = useCallback(
    (albumId: string) => {
      if (!familyId) return;
      deleteDoc(doc(db, 'families', familyId, 'albums', albumId))
        .then(() => showToast('Album deleted', 'default'))
        .catch((err) => handleFirestoreError(err, OperationType.DELETE, `families/${familyId}/albums/${albumId}`));
    },
    [familyId, showToast]
  );

  // --- Family Permissions & Invites ---
  const updateMemberPermissions = useCallback(
    (memberId: string, key: keyof FamilyMember['permissions'], value: boolean) => {
      if (!familyId) return;
      const member = members.find((m) => m.id === memberId);
      if (!member) return;
      updateDoc(doc(db, 'families', familyId, 'members', memberId), {
        permissions: { ...member.permissions, [key]: value },
        updatedAt: serverTimestamp(),
      })
        .then(() => showToast('Permission updated', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/members/${memberId}`));
    },
    [familyId, members, showToast]
  );

  const updateLocationPrivacy = useCallback(
    (memberId: string, enabled: boolean, temporaryUntil?: string) => {
      if (memberId === uid) {
        void updateLiveLocation(enabled, temporaryUntil);
      }
    },
    [uid, updateLiveLocation]
  );

  const sendInvitation = useCallback(
    (name: string, _email: string, relationship: string, role: 'admin' | 'member') => {
      if (!uid || !familyId || !familyMeta) return;
      const code = `FN${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const batch = writeBatch(db);
      const data = {
        code,
        familyId,
        familyName: familyMeta.name.slice(0, 100),
        invitedBy: uid,
        name: name.trim().slice(0, 120),
        relationship: relationship.trim().slice(0, 80) || 'Member',
        role,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      batch.set(doc(db, 'inviteCodes', code), data);
      batch.set(doc(db, 'families', familyId, 'invitations', code), data);
      batch
        .commit()
        .then(() => showToast(`Invite code ${code} created`, 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `inviteCodes/${code}`));
    },
    [uid, familyId, familyMeta, showToast]
  );

  const revokeInvitation = useCallback(
    (code: string) => {
      if (!familyId) return;
      const batch = writeBatch(db);
      batch.update(doc(db, 'inviteCodes', code), { status: 'revoked', updatedAt: serverTimestamp() });
      batch.update(doc(db, 'families', familyId, 'invitations', code), { status: 'revoked', updatedAt: serverTimestamp() });
      batch.commit()
        .then(() => showToast('Invitation revoked', 'default'))
        .catch((err) => handleFirestoreError(err, OperationType.UPDATE, `inviteCodes/${code}`));
    },
    [familyId, showToast]
  );

  const resendInvitation = useCallback(
    (code: string) => {
      if (!familyId) return;
      const batch = writeBatch(db);
      batch.update(doc(db, 'inviteCodes', code), { status: 'pending', updatedAt: serverTimestamp() });
      batch.update(doc(db, 'families', familyId, 'invitations', code), { status: 'pending', updatedAt: serverTimestamp() });
      batch.commit()
        .then(() => showToast('Invitation re-opened', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.UPDATE, `inviteCodes/${code}`));
    },
    [familyId, showToast]
  );

  // --- Tasks CRUD (Shared vs Private) ---
  const addTask = useCallback(
    (task: Omit<TaskItem, 'id' | 'history' | 'completed' | 'subtasks'> & { subtasks?: { title: string }[] }) => {
      if (!uid) return;
      const id = makeId('tsk');
      const isPersonal = task.scope === 'personal';
      const targetCol = isPersonal
        ? collection(db, 'users', uid, 'personalTasks')
        : familyId
        ? collection(db, 'families', familyId, 'tasks')
        : null;
      if (!targetCol) return;

      setDoc(doc(targetCol, id), {
        id,
        title: task.title.slice(0, 180),
        description: task.description.slice(0, 1000),
        dueDate: task.dueDate.slice(0, 20),
        ...(task.dueTime ? { dueTime: task.dueTime.slice(0, 12) } : {}),
        priority: task.priority,
        category: task.category.slice(0, 40),
        scope: task.scope,
        createdBy: uid,
        assignedTo: isPersonal ? uid : task.assignedTo,
        repeat: task.repeat ?? 'none',
        completed: false,
        subtasks: (task.subtasks ?? []).map((st, idx) => ({ id: `st_${idx}_${Date.now()}`, title: st.title, done: false })),
        history: [`Created by ${currentUser.firstName}`],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
        .then(() => showToast('Task saved', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `${targetCol.path}/${id}`));
    },
    [uid, familyId, currentUser, showToast]
  );

  const taskDocRef = useCallback(
    (task: TaskItem) => {
      if (!uid) return null;
      if (task.scope === 'personal') return doc(db, 'users', uid, 'personalTasks', task.id);
      return familyId ? doc(db, 'families', familyId, 'tasks', task.id) : null;
    },
    [uid, familyId]
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<TaskItem>) => {
      const t = tasks.find((x) => x.id === id);
      if (!t) return;
      const refDoc = taskDocRef(t);
      if (!refDoc) return;
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (updates.title !== undefined) payload.title = updates.title.slice(0, 180);
      if (updates.description !== undefined) payload.description = updates.description.slice(0, 1000);
      if (updates.dueDate !== undefined) payload.dueDate = updates.dueDate;
      if (updates.priority !== undefined) payload.priority = updates.priority;
      if (updates.category !== undefined) payload.category = updates.category;
      if (updates.assignedTo !== undefined) payload.assignedTo = updates.assignedTo;
      if (updates.completed !== undefined) payload.completed = updates.completed;
      if (updates.subtasks !== undefined) payload.subtasks = updates.subtasks;
      updateDoc(refDoc, payload)
        .then(() => showToast('Task updated', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.UPDATE, refDoc.path));
    },
    [tasks, taskDocRef, showToast]
  );

  const toggleTaskCompleted = useCallback(
    (id: string) => {
      const t = tasks.find((x) => x.id === id);
      if (!t) return;
      const refDoc = taskDocRef(t);
      if (!refDoc) return;
      updateDoc(refDoc, {
        completed: !t.completed,
        history: [...t.history.slice(-20), `${!t.completed ? 'Completed' : 'Reopened'} by ${currentUser.firstName}`],
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, refDoc.path));
    },
    [tasks, taskDocRef, currentUser]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      const t = tasks.find((x) => x.id === taskId);
      if (!t) return;
      const refDoc = taskDocRef(t);
      if (!refDoc) return;
      updateDoc(refDoc, {
        subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)),
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, refDoc.path));
    },
    [tasks, taskDocRef]
  );

  const addSubtask = useCallback(
    (taskId: string, title: string) => {
      const t = tasks.find((x) => x.id === taskId);
      if (!t || !title.trim()) return;
      const refDoc = taskDocRef(t);
      if (!refDoc) return;
      updateDoc(refDoc, {
        subtasks: [...t.subtasks.slice(0, 29), { id: makeId('st'), title: title.trim(), done: false }],
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, refDoc.path));
    },
    [tasks, taskDocRef]
  );

  const deleteTask = useCallback(
    (id: string) => {
      const t = tasks.find((x) => x.id === id);
      if (!t) return;
      const refDoc = taskDocRef(t);
      if (!refDoc) return;
      deleteDoc(refDoc)
        .then(() => showToast('Task deleted', 'default'))
        .catch((err) => handleFirestoreError(err, OperationType.DELETE, refDoc.path));
    },
    [tasks, taskDocRef, showToast]
  );

  // --- Events CRUD ---
  const addEvent = useCallback(
    (event: Omit<CalendarEvent, 'id' | 'createdBy' | 'rsvpByMember'>) => {
      if (!uid || !familyId) return;
      const id = makeId('ev');
      setDoc(doc(db, 'families', familyId, 'events', id), {
        id,
        title: event.title.slice(0, 160),
        date: event.date.slice(0, 20),
        startTime: event.startTime.slice(0, 12),
        endTime: event.endTime.slice(0, 12),
        location: event.location.slice(0, 180),
        description: event.description.slice(0, 1000),
        createdBy: uid,
        reminder: event.reminder.slice(0, 60),
        repeat: event.repeat,
        isBirthday: Boolean(event.isBirthday),
        rsvpByMember: { [uid]: 'going' },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
        .then(() => showToast('Event added', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `families/${familyId}/events/${id}`));
    },
    [uid, familyId, showToast]
  );

  const updateEvent = useCallback(
    (id: string, updates: Partial<CalendarEvent>) => {
      if (!familyId) return;
      updateDoc(doc(db, 'families', familyId, 'events', id), { ...updates, updatedAt: serverTimestamp() })
        .catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/events/${id}`));
    },
    [familyId]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      if (!familyId) return;
      deleteDoc(doc(db, 'families', familyId, 'events', id))
        .then(() => showToast('Event deleted', 'default'))
        .catch((err) => handleFirestoreError(err, OperationType.DELETE, `families/${familyId}/events/${id}`));
    },
    [familyId, showToast]
  );

  const setEventRsvp = useCallback(
    (eventId: string, status: RsvpStatus) => {
      if (!uid || !familyId) return;
      const ev = events.find((e) => e.id === eventId);
      if (!ev) return;
      updateDoc(doc(db, 'families', familyId, 'events', eventId), {
        rsvpByMember: { ...ev.rsvpByMember, [uid]: status },
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/events/${eventId}`));
    },
    [uid, familyId, events]
  );

  // --- Strictly Private Diary CRUD ---
  const addDiaryEntry = useCallback(
    (entry: Omit<DiaryEntry, 'id'>) => {
      if (!uid) return;
      const id = makeId('dry');
      setDoc(doc(db, 'users', uid, 'diary', id), {
        id,
        ownerId: uid,
        title: entry.title.slice(0, 160),
        content: entry.content.slice(0, 5000),
        date: entry.date.slice(0, 40),
        tags: entry.tags.slice(0, 12),
        isFavorite: Boolean(entry.isFavorite),
        ...(entry.moodLabel ? { moodLabel: entry.moodLabel.slice(0, 60) } : {}),
        ...(entry.imageSrc && entry.imageSrc.length <= 1000 ? { imageSrc: entry.imageSrc } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
        .then(() => showToast('Private entry saved', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `users/${uid}/diary/${id}`));
    },
    [uid, showToast]
  );

  const updateDiaryEntry = useCallback(
    (id: string, updates: Partial<DiaryEntry>) => {
      if (!uid) return;
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (updates.title !== undefined) payload.title = updates.title.slice(0, 160);
      if (updates.content !== undefined) payload.content = updates.content.slice(0, 5000);
      if (updates.tags !== undefined) payload.tags = updates.tags.slice(0, 12);
      if (updates.moodLabel !== undefined) payload.moodLabel = updates.moodLabel.slice(0, 60);
      if (updates.isFavorite !== undefined) payload.isFavorite = updates.isFavorite;
      if (updates.imageSrc !== undefined && updates.imageSrc.length <= 1000) payload.imageSrc = updates.imageSrc;
      updateDoc(doc(db, 'users', uid, 'diary', id), payload)
        .then(() => showToast('Entry updated', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/diary/${id}`));
    },
    [uid, showToast]
  );

  const deleteDiaryEntry = useCallback(
    (id: string) => {
      if (!uid) return;
      deleteDoc(doc(db, 'users', uid, 'diary', id))
        .then(() => showToast('Entry deleted', 'default'))
        .catch((err) => handleFirestoreError(err, OperationType.DELETE, `users/${uid}/diary/${id}`));
    },
    [uid, showToast]
  );

  const toggleDiaryFavorite = useCallback(
    (id: string) => {
      if (!uid) return;
      const d = diaryEntries.find((x) => x.id === id);
      if (!d) return;
      updateDoc(doc(db, 'users', uid, 'diary', id), {
        isFavorite: !d.isFavorite,
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/diary/${id}`));
    },
    [uid, diaryEntries]
  );

  // --- Wellness CRUD ---
  const addWorkout = useCallback(
    (workout: Omit<WorkoutSession, 'id' | 'memberId'>) => {
      if (!uid) return;
      const id = makeId('wkt');
      setDoc(doc(db, 'users', uid, 'workouts', id), {
        id,
        ownerId: uid,
        type: workout.type,
        title: workout.title.slice(0, 140),
        date: workout.date.slice(0, 20),
        durationMin: Math.max(1, Math.min(1440, workout.durationMin)),
        ...(typeof workout.distanceKm === 'number' ? { distanceKm: workout.distanceKm } : {}),
        ...(typeof workout.calories === 'number' ? { calories: workout.calories } : {}),
        createdAt: serverTimestamp(),
      })
        .then(() => {
          if (familyId) {
            const me = members.find((m) => m.id === uid);
            const prev = me?.activitySummary ?? {
              steps: 0,
              stepsGoal: 10000,
              distanceKm: 0,
              activeMinutes: 0,
              activeGoal: 60,
              calories: 0,
              caloriesGoal: 600,
              weeklySteps: [0, 0, 0, 0, 0, 0, 0],
            };
            const estSteps = Math.round((workout.distanceKm ?? 0) * 1300);
            const nextWeekly = [...prev.weeklySteps];
            nextWeekly[nextWeekly.length - 1] = (nextWeekly[nextWeekly.length - 1] ?? 0) + estSteps;
            updateDoc(doc(db, 'families', familyId, 'members', uid), {
              activitySummary: {
                ...prev,
                steps: prev.steps + estSteps,
                distanceKm: Number((prev.distanceKm + (workout.distanceKm ?? 0)).toFixed(1)),
                activeMinutes: prev.activeMinutes + workout.durationMin,
                calories: prev.calories + (workout.calories ?? 0),
                weeklySteps: nextWeekly,
              },
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
          showToast('Workout saved', 'success');
        })
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `users/${uid}/workouts/${id}`));
    },
    [uid, familyId, members, showToast]
  );

  const addWeightEntry = useCallback(
    (weightKg: number, date: string, note?: string) => {
      if (!uid) return;
      const id = `wt_${date.replace(/[^0-9]/g, '')}`;
      setDoc(doc(db, 'users', uid, 'weightEntries', id), {
        id,
        ownerId: uid,
        date: date.slice(0, 20),
        weightKg: Math.max(20, Math.min(400, weightKg)),
        ...(note ? { note: note.slice(0, 240) } : {}),
        createdAt: serverTimestamp(),
      })
        .then(() => showToast('Weight saved privately', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `users/${uid}/weightEntries/${id}`));
    },
    [uid, showToast]
  );

  const setWeightGoals = useCallback(
    (targetKg: number, weeklyKg: number) => {
      setWeightTargetKg(targetKg);
      setWeeklyGoalKg(weeklyKg);
      patchUserDoc({ weightTargetKg: targetKg, weeklyGoalKg: weeklyKg });
      showToast('Fitness goals saved', 'success');
    },
    [patchUserDoc, showToast]
  );

  const setWeightShareEnabled = useCallback(
    (val: boolean) => {
      setWeightShareEnabledState(val);
      patchUserDoc({ weightShareEnabled: val });
    },
    [patchUserDoc]
  );

  const toggleProgrammeItem = useCallback(
    (id: string) => {
      if (!uid) return;
      const p = programme.find((x) => x.id === id);
      if (!p) return;
      updateDoc(doc(db, 'users', uid, 'programme', id), {
        completed: !p.completed,
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/programme/${id}`));
    },
    [uid, programme]
  );

  const setHydrationGlasses = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(20, val));
      setHydrationGlassesState(clamped);
      patchUserDoc({ hydrationGlasses: clamped });
    },
    [patchUserDoc]
  );

  const addMealLog = useCallback(
    (meal: Omit<MealLog, 'id'>) => {
      if (!uid) return;
      const id = makeId('ml');
      setDoc(doc(db, 'users', uid, 'meals', id), {
        id,
        ownerId: uid,
        date: meal.date.slice(0, 20),
        mealType: meal.mealType,
        description: meal.description.slice(0, 300),
        calories: Math.max(0, Math.min(10000, meal.calories)),
        createdAt: serverTimestamp(),
      })
        .then(() => showToast('Meal logged', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `users/${uid}/meals/${id}`));
    },
    [uid, showToast]
  );

  const deleteMealLog = useCallback(
    (id: string) => {
      if (!uid) return;
      deleteDoc(doc(db, 'users', uid, 'meals', id)).catch((err) =>
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/meals/${id}`)
      );
    },
    [uid]
  );

  // --- Household Maintenance & Inventory ---
  const addMaintenance = useCallback(
    (item: Omit<MaintenanceItem, 'id'>) => {
      if (!uid || !familyId) return;
      const id = makeId('mt');
      setDoc(doc(db, 'families', familyId, 'maintenance', id), {
        id,
        item: item.item.slice(0, 160),
        category: item.category.slice(0, 60),
        description: item.description.slice(0, 800),
        lastCompleted: item.lastCompleted.slice(0, 20),
        nextDue: item.nextDue.slice(0, 20),
        assignedTo: item.assignedTo,
        notes: item.notes.slice(0, 600),
        completed: Boolean(item.completed),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
        .then(() => showToast('Maintenance item saved', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `families/${familyId}/maintenance/${id}`));
    },
    [uid, familyId, showToast]
  );

  const toggleMaintenanceCompleted = useCallback(
    (id: string) => {
      if (!familyId) return;
      const m = maintenance.find((x) => x.id === id);
      if (!m) return;
      updateDoc(doc(db, 'families', familyId, 'maintenance', id), {
        completed: !m.completed,
        lastCompleted: !m.completed ? new Date().toISOString().slice(0, 10) : m.lastCompleted,
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/maintenance/${id}`));
    },
    [familyId, maintenance]
  );

  const deleteMaintenance = useCallback(
    (id: string) => {
      if (!familyId) return;
      deleteDoc(doc(db, 'families', familyId, 'maintenance', id))
        .then(() => showToast('Maintenance item deleted', 'default'))
        .catch((err) => handleFirestoreError(err, OperationType.DELETE, `families/${familyId}/maintenance/${id}`));
    },
    [familyId, showToast]
  );

  const addInventoryItem = useCallback(
    (item: Omit<InventoryItem, 'id'>) => {
      if (!uid || !familyId) return;
      const id = makeId('inv');
      setDoc(doc(db, 'families', familyId, 'inventory', id), {
        id,
        name: item.name.slice(0, 160),
        category: item.category.slice(0, 60),
        quantity: Math.max(0, item.quantity),
        location: item.location.slice(0, 120),
        purchaseDate: item.purchaseDate.slice(0, 20),
        ...(item.warrantyUntil ? { warrantyUntil: item.warrantyUntil.slice(0, 20) } : {}),
        notes: item.notes.slice(0, 600),
        ...(item.imageSrc && item.imageSrc.length <= 1000 ? { imageSrc: item.imageSrc } : {}),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
        .then(() => showToast('Inventory item saved', 'success'))
        .catch((err) => handleFirestoreError(err, OperationType.CREATE, `families/${familyId}/inventory/${id}`));
    },
    [uid, familyId, showToast]
  );

  const updateInventoryItem = useCallback(
    (id: string, updates: Partial<InventoryItem>) => {
      if (!familyId) return;
      updateDoc(doc(db, 'families', familyId, 'inventory', id), { ...updates, updatedAt: serverTimestamp() })
        .catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/inventory/${id}`));
    },
    [familyId]
  );

  const deleteInventoryItem = useCallback(
    (id: string) => {
      if (!familyId) return;
      deleteDoc(doc(db, 'families', familyId, 'inventory', id))
        .then(() => showToast('Inventory item removed', 'default'))
        .catch((err) => handleFirestoreError(err, OperationType.DELETE, `families/${familyId}/inventory/${id}`));
    },
    [familyId, showToast]
  );

  // --- Notifications ---
  const markNotificationRead = useCallback(
    (id: string) => {
      if (!uid) return;
      updateDoc(doc(db, 'users', uid, 'notifications', id), { read: true }).catch(() => {});
    },
    [uid]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!uid) return;
    const batch = writeBatch(db);
    notifications.filter((n) => !n.read).forEach((n) => {
      batch.update(doc(db, 'users', uid, 'notifications', n.id), { read: true });
    });
    batch.commit().then(() => showToast('All notifications marked read', 'success')).catch(() => {});
  }, [uid, notifications, showToast]);

  const clearNotifications = useCallback(() => {
    if (!uid) return;
    const batch = writeBatch(db);
    notifications.forEach((n) => batch.delete(doc(db, 'users', uid, 'notifications', n.id)));
    batch.commit().then(() => showToast('Notifications cleared', 'default')).catch(() => {});
  }, [uid, notifications, showToast]);

  const value: FamilyNestContextValue = {
    authUser,
    authLoading,
    familyId,
    familyMeta,
    signInWithGoogle,
    signOutUser,
    createFamily,
    joinFamilyByCode,
    leaveFamily,
    uploadMediaFile,
    updateLiveLocation,
    themeId,
    appearanceMode,
    resolvedMode,
    familyName: familyMeta?.name ?? 'Family Nest',
    homeConfig,
    notificationPrefs,
    diaryLocked,
    biometricEnabled,
    weightShareEnabled,
    weightTargetKg,
    weightStartKg,
    weeklyGoalKg,
    hydrationGlasses,
    hydrationGoal,
    calorieGoal,
    autoOfflineEnabled,
    members,
    invitations,
    albums,
    memories,
    tasks,
    events,
    diaryEntries,
    workouts,
    weightEntries,
    programme,
    meals,
    maintenance,
    inventory,
    notifications,
    activeRoute,
    activeTab: mapRouteToTab(activeRoute),
    routeHistory,
    currentUser,
    unreadNotificationsCount,
    selectedMemoryId,
    toast,
    navigate,
    goBack,
    openMemoryViewer,
    closeMemoryViewer,
    showToast,
    dismissToast,
    setThemeId,
    setAppearanceMode,
    setHomeConfig,
    setNotificationPrefs,
    setFamilyName,
    setAutoOfflineEnabled,
    setBiometricEnabled,
    setDiaryLocked,
    updateCurrentUserProfile,
    resetDemoData,
    toggleFavoriteMemory,
    toggleMemoryReaction,
    addMemoryComment,
    recordMemoryView,
    updateMemoryOfflineStatus,
    addUploadedMemory,
    deleteMemory,
    toggleMemoryInAlbum,
    createAlbum,
    renameAlbum,
    deleteAlbum,
    updateMemberPermissions,
    updateLocationPrivacy,
    sendInvitation,
    revokeInvitation,
    resendInvitation,
    addTask,
    updateTask,
    toggleTaskCompleted,
    toggleSubtask,
    addSubtask,
    deleteTask,
    addEvent,
    updateEvent,
    deleteEvent,
    setEventRsvp,
    addDiaryEntry,
    updateDiaryEntry,
    deleteDiaryEntry,
    toggleDiaryFavorite,
    addWorkout,
    addWeightEntry,
    setWeightGoals,
    setWeightShareEnabled,
    toggleProgrammeItem,
    setHydrationGlasses,
    addMealLog,
    deleteMealLog,
    addMaintenance,
    toggleMaintenanceCompleted,
    deleteMaintenance,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
  };

  return <FamilyNestContext.Provider value={value}>{children}</FamilyNestContext.Provider>;
};

export function useFamilyNest() {
  const ctx = useContext(FamilyNestContext);
  if (!ctx) throw new Error('useFamilyNest must be used within FamilyNestProvider');
  return ctx;
}
