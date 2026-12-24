import { NextFunction, Request, Response } from "express";
import * as auth from "../services/auth.service";
import { AuthedRequest } from "../types/auth";

type Handler = (req: Request, res: Response) => Promise<unknown>;
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) =>
  fn(req, res).catch(next);

export const lookup = wrap(async (req, res) => {
  res.json(await auth.lookupAccount(req.body.meterOrAccount));
});

export const requestOtp = wrap(async (req, res) => {
  await auth.requestOtp(req.body);
  res.json({ ok: true });
});

export const verifyOtp = wrap(async (req, res) => {
  res.json(await auth.verifyOtp(req.body));
});

export const me = wrap(async (req, res) => {
  const { userId, accountId } = (req as AuthedRequest).auth!;
  res.json(await auth.getProfile(userId, accountId));
});
