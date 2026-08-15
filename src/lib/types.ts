export type Role = "OWNER" | "MEMBER";
export type TaskStatus = "TODO" | "DOING" | "DONE";
export type Priority = "P0" | "P1" | "P2";

export type User = {
  id: string;
  name: string;
  email: string;
  color: string;
};

export type Member = {
  id: string;
  userId: string;
  name: string;
  email: string;
  color: string;
  role: Role;
};

export type Dependency = {
  id: string;
  taskId: string;
  title: string;
  status: TaskStatus;
};

export type Subtask = {
  id: string;
  title: string;
  done: boolean;
  order: number;
};

export type Comment = {
  id: string;
  text: string;
  createdAt: string;
  author: User;
};

export type Task = {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  owner: User | null;
  dueDate: string | null;
  order: number;
  subtasks: Subtask[];
  comments: Comment[];
  dependencies: Dependency[];
  dependedOnBy: Dependency[];
  createdAt: string;
  updatedAt: string;
};

export type Project = {
  id: string;
  name: string;
  description: string;
  color: string;
  role: Role;
  members: Member[];
  tasks: Task[];
};

export type NotificationItem = {
  id: string;
  taskId: string | null;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export type ActivityItem = {
  id: string;
  projectId: string | null;
  taskId: string | null;
  message: string;
  actor: User;
  createdAt: string;
};

export type BootstrapData = {
  user: User;
  projects: Project[];
  notifications: NotificationItem[];
  activities: ActivityItem[];
};

