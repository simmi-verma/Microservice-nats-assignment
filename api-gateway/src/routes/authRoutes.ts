import { Router, Response } from 'express';
import { z } from 'zod';
import { natsClient } from '../services/natsClient';
import { NATS_SUBJECTS, NatsRPCRequest, NatsRPCResponse, AuthResponse } from '@microservices/shared';

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters long'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

authRouter.post('/register', async (req: any, res: Response) => {
  try {
    const parseResult = registerSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input parameters',
          details: parseResult.error.flatten().fieldErrors,
        },
      });
    }

    const natsPayload: NatsRPCRequest = {
      id: `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      payload: parseResult.data,
    };

    const response = await natsClient.request<NatsRPCRequest, NatsRPCResponse<AuthResponse>>(
      NATS_SUBJECTS.USER_REQ_REGISTER,
      natsPayload
    );

    if (!response.success) {
      return res.status(400).json(response);
    }

    return res.status(201).json(response);
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'GATEWAY_ERROR',
        message: error.message || 'An error occurred while processing registration',
      },
    });
  }
});

authRouter.post('/login', async (req: any, res: Response) => {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid login parameters',
          details: parseResult.error.flatten().fieldErrors,
        },
      });
    }

    const natsPayload: NatsRPCRequest = {
      id: `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      payload: parseResult.data,
    };

    const response = await natsClient.request<NatsRPCRequest, NatsRPCResponse<AuthResponse>>(
      NATS_SUBJECTS.USER_REQ_LOGIN,
      natsPayload
    );

    if (!response.success) {
      return res.status(401).json(response);
    }

    return res.status(200).json(response);
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'GATEWAY_ERROR',
        message: error.message || 'An error occurred while processing login',
      },
    });
  }
});
