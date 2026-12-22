import { existsSync, readFileSync } from "node:fs";

const BROWSER_MODE = '<meta name="renderer" content="browser"';
const SERVER_MODE = '<meta name="renderer" content="server"';

/** Reads the built page, and tells it to get the PNG from this server. */
export function readPage(file: URL): string {
  if (!existsSync(file)) {
    throw new Error("The page does not exist. Run npm run build first");
  }
  return selectServerRenderer(readFileSync(file, "utf8"));
}

export function selectServerRenderer(page: string): string {
  if (!page.includes(BROWSER_MODE)) {
    throw new Error(`The page does not contain ${BROWSER_MODE}`);
  }
  return page.replace(BROWSER_MODE, SERVER_MODE);
}
