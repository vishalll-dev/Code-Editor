import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

window.__deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  window.__deferredInstallPrompt = e;
  window.dispatchEvent(new Event("vcode-install-available"));
});
window.addEventListener("appinstalled", () => {
  window.__deferredInstallPrompt = null;
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);

if ("serviceWorker" in navigator) {
  const registerSw = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
  if (document.readyState === "complete") registerSw();
  else window.addEventListener("load", registerSw);
}
