import { readPage } from "./page.ts";
import { createFonsServer } from "./server.ts";

const page = readPage(new URL("../../dist/index.html", import.meta.url));
const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || "127.0.0.1";

const server = createFonsServer(page);
server.listen(port, host, () => {
  console.log("Fons Studio", server.address());
});
