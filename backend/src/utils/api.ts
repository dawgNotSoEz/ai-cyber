import type { Response } from "express";

export function ok(res: Response, data: unknown, message = "OK") {
  return res.json({ success: true, data, message, timestamp: new Date().toISOString() });
}

export function created(res: Response, data: unknown, message = "Created") {
  return res.status(201).json({ success: true, data, message, timestamp: new Date().toISOString() });
}

export class ApiError extends Error {
  constructor(public statusCode: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}
