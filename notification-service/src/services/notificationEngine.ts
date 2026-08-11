import { notificationDb } from '../db/notificationLog';
import {
  UserRegisteredEvent,
  UserLoginAlertEvent,
  UserProfileUpdatedEvent,
  NotificationItem,
} from '@microservices/shared';

export class NotificationEngine {
  public static async processWelcomeEmail(event: UserRegisteredEvent): Promise<void> {
    const title = `Welcome to Pulse Platform, ${event.fullName}!`;
    const body = `Hi ${event.fullName},\n\nThank you for registering with us (${event.email}). Your account has been successfully created.`;
    
    console.log(`\n📧 [NOTIFICATION ENGINE - EMAIL SIMULATOR] Sending Welcome Email...`);
    console.log(`To: ${event.email}`);
    console.log(`Subject: ${title}`);
    console.log(`Body:\n${body}\n-----------------------------------`);

    const notification: NotificationItem = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId: event.userId,
      email: event.email,
      type: 'WELCOME_EMAIL',
      title,
      body,
      status: 'DELIVERED',
      attempts: 1,
      timestamp: new Date().toISOString(),
    };

    await notificationDb.saveNotification(notification);
  }

  public static async processLoginSecurityAlert(event: UserLoginAlertEvent): Promise<void> {
    const title = `Security Alert: New Sign-In Detected`;
    const body = `Hi,\n\nA new sign-in to your account (${event.email}) was detected at ${event.loginTime}. If this was you, no action is needed.`;

    console.log(`\n🚨 [NOTIFICATION ENGINE - SECURITY ALERT] Sending Security Notice...`);
    console.log(`To: ${event.email}`);
    console.log(`Subject: ${title}`);
    console.log(`Body:\n${body}\n-----------------------------------`);

    const notification: NotificationItem = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId: event.userId,
      email: event.email,
      type: 'SECURITY_ALERT',
      title,
      body,
      status: 'DELIVERED',
      attempts: 1,
      timestamp: new Date().toISOString(),
    };

    await notificationDb.saveNotification(notification);
  }

  public static async processProfileUpdateNotice(event: UserProfileUpdatedEvent): Promise<void> {
    const title = `Your Account Profile Has Been Updated`;
    const body = `Hi,\n\nThe following profile details were recently updated: ${event.updatedFields.join(', ')}.`;

    console.log(`\nℹ️ [NOTIFICATION ENGINE - NOTICE] Sending Profile Update Notice...`);
    console.log(`To: ${event.email}`);
    console.log(`Subject: ${title}`);
    console.log(`Body:\n${body}\n-----------------------------------`);

    const notification: NotificationItem = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId: event.userId,
      email: event.email,
      type: 'PROFILE_UPDATE_NOTICE',
      title,
      body,
      status: 'DELIVERED',
      attempts: 1,
      timestamp: new Date().toISOString(),
    };

    await notificationDb.saveNotification(notification);
  }
}
