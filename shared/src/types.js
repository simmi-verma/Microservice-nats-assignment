"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NATS_SUBJECTS = void 0;
// NATS Subjects Constants
exports.NATS_SUBJECTS = {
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
};
