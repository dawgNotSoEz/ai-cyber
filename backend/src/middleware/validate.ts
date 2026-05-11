import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";
import { ApiError } from "../utils/api.js";

export const validate =
  (schema: ZodSchema) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse({ body: req.body, query: req.query, params: req.params });
    if (!result.success) throw new ApiError(422, "VALIDATION_ERROR", "Request validation failed", result.error.flatten());
    const data = result.data as { body?: unknown; query?: unknown; params?: unknown };
    req.body = data.body ?? req.body;
    req.params = (data.params as Request["params"]) ?? req.params;
    next();
  };
