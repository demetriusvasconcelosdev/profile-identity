import express, { type ErrorRequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { Unauthorized } from "../domain/profile.ts";
import type { profiles } from "../application/profiles.ts";
import { decode } from "../infrastructure/decode.ts";
export function app(service: ReturnType<typeof profiles>) {
  const api = express();
  api.disable("x-powered-by");
  api.use((_req, res, next) => {
    res.set({
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    next();
  });
  api.use(rateLimit({ limit: 30, windowMs: 60000 }));
  api.post(
    "/login/facebook",
    express.json({ limit: "8kb" }),
    async (req, res) => {
      const token = req.body?.accessToken;
      if (typeof token !== "string" || !token) return res.sendStatus(400);
      return res.json(await service.login(token));
    },
  );
  api.use("/me", (req, res, next) => {
    const match = /^Bearer ([a-zA-Z0-9_-]{43})$/.exec(
      req.get("authorization") ?? "",
    );
    if (!match) throw new Unauthorized();
    res.locals.id = service.owner(match[1]);
    next();
  });
  api.get("/me", (_req, res) => res.json(service.profile(res.locals.id)));
  api.get("/me/picture", (_req, res) => {
    const picture = service.picture(res.locals.id);
    if (!picture) return res.sendStatus(404);
    return res.type(picture.type).send(Buffer.from(picture.bytes));
  });
  api.put(
    "/me/picture",
    express.raw({ limit: "2mb", type: ["image/jpeg", "image/png"] }),
    async (req, res) => {
      if (!Buffer.isBuffer(req.body)) return res.sendStatus(415);
      const photo = await decode(req.body).catch(() => null);
      if (!photo || photo.type !== req.get("content-type"))
        return res.sendStatus(422);
      return res.json(service.change(res.locals.id, photo));
    },
  );
  api.delete("/me/picture", (_req, res) =>
    res.json(service.change(res.locals.id, null)),
  );
  const errors: ErrorRequestHandler = (err, _req, res, _next) => {
    res.sendStatus(
      err instanceof Unauthorized
        ? 401
        : [400, 413, 415].includes(err.status)
          ? err.status
          : 500,
    );
  };
  api.use(errors);
  return api;
}
