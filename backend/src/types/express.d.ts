declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        studentCode: string;
        role: "STUDENT" | "ADMIN";
      };
    }
  }
}

export {};
