import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

console.log("Starting React app...");

const rootElement = document.getElementById("root");
if (!rootElement) {
  console.error("Root element not found!");
} else {
  console.log("Root element found, rendering full app...");
  createRoot(rootElement).render(<App />);
}
