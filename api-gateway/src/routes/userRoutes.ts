import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateJWT, AuthenticatedRequest } from '../middleware/auth';
import { natsClient } from '../services/natsClient';
import { NATS_SUBJECTS, NatsRPCRequest, NatsRPCResponse, UserDTO } from '@microservices/shared';

export const userRouter = Router();

userRouter.use(authenticateJWT);

const updateProfileSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters long').optional(),
  password: z.string().min(6, 'Password must be at least 6 characters long').optional(),
});

userRouter.get('/profile', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const natsPayload: NatsRPCRequest = {
      id: `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      payload: {},
      userContext: req.userContext,
    };

    const response = await natsClient.request<NatsRPCRequest, NatsRPCResponse<UserDTO>>(
      NATS_SUBJECTS.USER_REQ_PROFILE,
      natsPayload
    );

    if (!response.success) {
      return res.status(404).json(response);
    }

    return res.status(200).json(response);
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'GATEWAY_ERROR',
        message: error.message || 'An error occurred while retrieving user profile',
      },
    });
  }
});

userRouter.put('/profile', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parseResult = updateProfileSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid update parameters',
          details: parseResult.error.flatten().fieldErrors,
        },
      });
    }

    const natsPayload: NatsRPCRequest = {
      id: `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      payload: parseResult.data,
      userContext: req.userContext,
    };

    const response = await natsClient.request<NatsRPCRequest, NatsRPCResponse<UserDTO>>(
      NATS_SUBJECTS.USER_REQ_UPDATE,
      natsPayload
    );

    if (!response.success) {
      return res.status(400).json(response);
    }

    return res.status(200).json(response);
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'GATEWAY_ERROR',
        message: error.message || 'An error occurred while updating profile',
      },
    });
  }
});
