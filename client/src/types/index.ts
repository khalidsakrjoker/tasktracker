export interface Project {
  id: number;
  name: string;
  code: string;
  color: string;
  icon: string;
  description?: string;
  status: string;
  totalTasks: number;
  openTasks: number;
  urgentTasks: number;
  completedTasks: number;
  totalClients: number;
}

export interface Client {
  id: number;
  name: string;
  phone?: string;
  company?: string;
  notes?: string;
  defaultProjectId?: number;
  defaultProject?: {
    id: number;
    name: string;
    code: string;
    color: string;
  };
  _count?: {
    tasks: number;
  };
}

export type TaskType = "bug" | "feature" | "tweak" | "support";
export type TaskPriority = "P1" | "P2" | "P3";
export type TaskStatus = "backlog" | "today" | "in_progress" | "done";
export type FocusStatusFilter = "active" | TaskStatus | "all";
export type ActiveAppView = "focus" | "project" | "clients" | "completed";

export interface Task {
  id: number;
  title: string;
  details?: string;
  imageUrl?: string | null;
  audioUrl?: string | null;
  type: TaskType;
  priority: TaskPriority;
  status: TaskStatus;
  sortOrder?: number;
  estimatedMinutes?: number;
  dueDate?: string;
  completedAt?: string;
  updatedAt?: string;
  projectId: number;
  clientId?: number;
  project?: {
    id: number;
    name: string;
    code: string;
    color: string;
    icon: string;
  };
  client?: {
    id: number;
    name: string;
    phone?: string;
  };
  createdAt: string;
}

export interface TodayFocusData {
  p1Urgent: Task[];
  p2Features: Task[];
  p3Tweaks: Task[];
  backlogTasks?: Task[];
  stats: {
    urgentCount: number;
    todayCount: number;
    completedTodayCount: number;
    backlogCount?: number;
  };
}
