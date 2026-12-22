import { formatQuery, type RenderOptions } from "../engine/index.ts";

/**
 * A link to a local file is useless to other people. They need only the code
 * after the file name.
 */
export function isOnWeb(): boolean {
  return location.protocol.startsWith("http");
}

/** Copies the link, and gives the message for the user. */
export async function copyLink(
  options: RenderOptions,
): Promise<string | undefined> {
  // The address bar can be out of date: a browser can refuse replaceState.
  const code = `#${formatQuery(options)}`;
  const text = isOnWeb() ? location.href.split("#")[0] + code : code;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    prompt(isOnWeb() ? "Copy the link" : "Copy the code", text);
    return undefined;
  }
  return isOnWeb()
    ? "Link copied"
    : "Code copied. Paste it after the file name in the address bar.";
}
