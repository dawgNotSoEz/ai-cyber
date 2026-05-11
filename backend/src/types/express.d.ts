import type { RoleName } from "@prisma/client";

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      role: RoleName;
    }
    interface Request {
      user?: User;
    }
  }
}
