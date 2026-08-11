// NATS Subjects Constants
export const NATS_SUBJECTS = {
  // RPC Request-Reply Subjects (API Gateway <-> User Service / Notification Service)
  USER_REQ_REGISTER: 'user.req.register',
  USER_REQ_LOGIN: 'user.req.login',
  USER_REQ_PROFILE: 'user.req.profile',
  USER_REQ_UPDATE: 'user.req.update',
  NOTIFICATION_REQ_LIST: 'notification.req.list',

  // JetStream Event Subjects (User Service -> NATS -> Notification Service)
  STREAM_USER_EVENTS: 'USER_EVENTS',
  EVENT_USER_REGISTERED: 'user.events.registered',
  EVENT_USER_LOGIN_ALERT: 'user.events.login_alert',
  EVENT_USER_PROFILE_UPDATED: 'user.events.profile_updated',
} as const;

// NATS RPC Request & Response Standard Wrapper
export interface NatsRPCRequest<T = any> {
  id: string;
  timestamp: string;
  payload: T;
  userContext?: {
    userId: string;
    email: string;
  };
}

export interface NatsRPCResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

// User DTOs
export interface UserDTO {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterUserPayload {
  email: string;
  password: string;
  fullName: string;
}

export interface LoginUserPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: UserDTO;
  token: string;
}

// JetStream Event Payloads
export interface UserRegisteredEvent {
  userId: string;
  email: string;
  fullName: string;
  registeredAt: string;
}

export interface UserLoginAlertEvent {
  userId: string;
  email: string;
  loginTime: string;
  ipAddress?: string;
}

export interface UserProfileUpdatedEvent {
  userId: string;
  email: string;
  updatedFields: string[];
  updatedAt: string;
}

// Notification Data Structures
export interface NotificationItem {
  id: string;
  userId: string;
  email: string;
  type: 'WELCOME_EMAIL' | 'SECURITY_ALERT' | 'PROFILE_UPDATE_NOTICE';
  title: string;
  body: string;
  status: 'DELIVERED' | 'FAILED' | 'PENDING';
  attempts: number;
  timestamp: string;
}
