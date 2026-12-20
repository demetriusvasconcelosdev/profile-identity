import { Unauthorized, type Identity } from "../domain/profile.ts";
export function facebook(
  appId: string,
  appToken: string,
  version: string,
  request = fetch,
) {
  if (!appId || !appToken || !/^v\d+\.\d+$/.test(version))
    throw Error("Configure META_APP_ID, META_APP_TOKEN and META_VERSION");
  async function get(path: string, token: string) {
    const response = await request(
      "https://graph.facebook.com/" + version + "/" + path,
      {
        headers: { Authorization: "Bearer " + token },
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) throw new Unauthorized();
    return response.json();
  }
  return async (token: string): Promise<Identity> => {
    const { data } = await get(
      "debug_token?input_token=" + encodeURIComponent(token),
      appToken,
    );
    if (
      data?.is_valid !== true ||
      data.type !== "USER" ||
      data.app_id !== appId ||
      !data.user_id ||
      !(data.expires_at > Date.now() / 1000)
    )
      throw new Unauthorized();
    const user = await get("me?fields=id,name,email", token);
    if (
      user.id !== data.user_id ||
      typeof user.name !== "string" ||
      typeof user.email !== "string" ||
      !user.email.trim()
    )
      throw new Unauthorized();
    return {
      id: user.id,
      name: user.name,
      email: user.email.trim().toLowerCase(),
    };
  };
}
