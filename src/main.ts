import { DatabaseSync } from "node:sqlite";
import { facebook } from "./infrastructure/facebook.ts";
import { sqlite } from "./infrastructure/sqlite.ts";
import { profiles } from "./application/profiles.ts";
import { app } from "./http/app.ts";
process.umask(0o077);
const verify = facebook(
  process.env.META_APP_ID ?? "",
  process.env.META_APP_TOKEN ?? "",
  process.env.META_VERSION ?? "",
);
const store = sqlite(new DatabaseSync("profiles.db"));
app(profiles(store, verify)).listen(4102, "127.0.0.1", () =>
  console.log("Listening on http://127.0.0.1:4102"),
);
