import {
  type Identity,
  type Picture,
  Unauthorized,
  initials,
} from "../domain/profile.ts";
import { randomBytes, createHash } from "node:crypto";
export interface Profiles {
  login(user: Identity, digest: string, expiry: number): boolean;
  owner(digest: string, now: number): string | undefined;
  set(id: string, image: Picture | null): void;
  get(id: string): { name: string; picture: Picture | null; revision: string };
}
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export function profiles(
  store: Profiles,
  verify: (token: string) => Promise<Identity>,
  clock = Date.now,
) {
  function owner(token: string) {
    const id = store.owner(digest(token), clock());
    if (!id) throw new Unauthorized();
    return id;
  }
  function profile(id: string) {
    const { name, picture, revision } = store.get(id);
    return {
      name,
      initials: picture ? null : initials(name),
      url: picture ? "/me/picture?v=" + revision : null,
    };
  }
  return {
    async login(token: string) {
      const identity = await verify(token);
      const accessToken = randomBytes(32).toString("base64url");
      const expiresAt = clock() + 30 * 60 * 1000;
      if (!store.login(identity, digest(accessToken), expiresAt))
        throw new Unauthorized();
      return { accessToken, expiresAt };
    },
    owner,
    profile,
    change(id: string, image: Picture | null) {
      store.set(id, image);
      return profile(id);
    },
    picture(id: string) {
      return store.get(id).picture;
    },
  };
}
