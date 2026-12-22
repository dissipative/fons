import { render } from "preact";
import { App } from "./App.tsx";
import "./styles.css";

const container = document.getElementById("app");
if (!container) throw new Error("The page has no element #app");
render(<App />, container);
