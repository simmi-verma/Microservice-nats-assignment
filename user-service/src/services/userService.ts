import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db/database';
import { ENV } from '../config/env';
import { NatsPublisher } from './natsPublisher';
import {
  RegisterUserPayload,
  LoginUserPayload,
  AuthResponse,
  UserDTO,
} from '@microservices/shared';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  created_at: string;
  updated_at: string;
}

export class UserService {
  public static async register(payload: RegisterUserPayload): Promise<AuthResponse> {
    const existingUser = await db.get<UserRow>('SELECT id FROM users WHERE email = ?', [payload.email.toLowerCase()]);
    if (existingUser) {
      throw new Error('USER_EXISTS: An account with this email address already exists.');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(payload.password, salt);
    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO users (id, email, password_hash, full_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, payload.email.toLowerCase(), passwordHash, payload.fullName, now, now]
    );

    const userDto: UserDTO = {
      id: userId,
      email: payload.email.toLowerCase(),
      fullName: payload.fullName,
      createdAt: now,
      updatedAt: now,
    };

    const token = jwt.sign(
      { userId: userDto.id, email: userDto.email },
      ENV.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Asynchronously publish JetStream event to NATS
    NatsPublisher.publishUserRegistered({
      userId: userDto.id,
      email: userDto.email,
      fullName: userDto.fullName,
      registeredAt: now,
    });

    return { user: userDto, token };
  }

  public static async login(payload: LoginUserPayload): Promise<AuthResponse> {
    const userRow = await db.get<UserRow>('SELECT * FROM users WHERE email = ?', [payload.email.toLowerCase()]);
    if (!userRow) {
      throw new Error('INVALID_CREDENTIALS: Invalid email or password.');
    }

    const isPasswordValid = await bcrypt.compare(payload.password, userRow.password_hash);
    if (!isPasswordValid) {
      throw new Error('INVALID_CREDENTIALS: Invalid email or password.');
    }

    const userDto: UserDTO = {
      id: userRow.id,
      email: userRow.email,
      fullName: userRow.full_name,
      createdAt: userRow.created_at,
      updatedAt: userRow.updated_at,
    };

    const token = jwt.sign(
      { userId: userDto.id, email: userDto.email },
      ENV.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Asynchronously publish login security event to NATS
    NatsPublisher.publishUserLoginAlert({
      userId: userDto.id,
      email: userDto.email,
      loginTime: new Date().toISOString(),
    });

    return { user: userDto, token };
  }

  public static async getProfile(userId: string): Promise<UserDTO> {
    const userRow = await db.get<UserRow>('SELECT * FROM users WHERE id = ?', [userId]);
    if (!userRow) {
      throw new Error('USER_NOT_FOUND: User profile not found.');
    }

    return {
      id: userRow.id,
      email: userRow.email,
      fullName: userRow.full_name,
      createdAt: userRow.created_at,
      updatedAt: userRow.updated_at,
    };
  }

  public static async updateProfile(
    userId: string,
    updates: { fullName?: string; password?: string }
  ): Promise<UserDTO> {
    const userRow = await db.get<UserRow>('SELECT * FROM users WHERE id = ?', [userId]);
    if (!userRow) {
      throw new Error('USER_NOT_FOUND: User profile not found.');
    }

    const updatedFields: string[] = [];
    let newFullName = userRow.full_name;
    let newPasswordHash = userRow.password_hash;

    if (updates.fullName && updates.fullName !== userRow.full_name) {
      newFullName = updates.fullName;
      updatedFields.push('fullName');
    }

    if (updates.password) {
      const salt = await bcrypt.genSalt(10);
      newPasswordHash = await bcrypt.hash(updates.password, salt);
      updatedFields.push('password');
    }

    if (updatedFields.length === 0) {
      return this.getProfile(userId);
    }

    const now = new Date().toISOString();
    await db.run(
      `UPDATE users SET full_name = ?, password_hash = ?, updated_at = ? WHERE id = ?`,
      [newFullName, newPasswordHash, now, userId]
    );

    const updatedUser: UserDTO = {
      id: userRow.id,
      email: userRow.email,
      fullName: newFullName,
      createdAt: userRow.created_at,
      updatedAt: now,
    };

    // Publish Profile Updated Event to NATS
    NatsPublisher.publishUserProfileUpdated({
      userId: updatedUser.id,
      email: updatedUser.email,
      updatedFields,
      updatedAt: now,
    });

    return updatedUser;
  }
}
