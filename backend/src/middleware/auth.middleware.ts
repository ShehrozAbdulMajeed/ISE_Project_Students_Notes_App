import { Request, Response, NextFunction } from "express";

export interface AuthenticatedUser {
  id: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const headerUserId = req.header("x-dev-user-id");
  const authHeader = req.header("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : undefined;

  const candidateId = (headerUserId || bearerToken || "").trim();

  if (!candidateId || !UUID_REGEX.test(candidateId)) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: valid authenticated user session required.",
    });
    return;
  }

  req.user = { id: candidateId };
  next();
}