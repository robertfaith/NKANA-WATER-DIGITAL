import { NextFunction, Request, Response } from "express";
import { HttpError } from "../types/errors";

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ message: "Not found." });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Please try again." });
}
