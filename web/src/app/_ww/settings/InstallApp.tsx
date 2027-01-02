"use client";

import { useSyncExternalStore } from "react";
import Button from "../kit/Button";
import PixelPanel from "../kit/PixelPanel";

/** The browser's install offer (Chrome, Edge, Android). The layout keeps the event in window.__wwInstall until this panel is on screen. */
type InstallOffer = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global {
  interface Window {
    __wwInstall?: InstallOffer;
  }
}

type Mode = "offer" | "installed" | "menu";

const watchers = new Set<() => void>();
const notify = () => watchers.forEach((w) => w());
let justInstalled = false;

function subscribe(onChange: () => void) {
  watchers.add(onChange);
  const onOffer = (e: Event) => {
    e.preventDefault();
    window.__wwInstall = e as InstallOffer;
    notify();
  };
  const onInstalled = () => {
    window.__wwInstall = undefined;
    justInstalled = true;
    notify();
  };
  window.addEventListener("beforeinstallprompt", onOffer);
  window.addEventListener("appinstalled", onInstalled);
  return () => {
    watchers.delete(onChange);
    window.removeEventListener("beforeinstallprompt", onOffer);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

const getOffer = () => window.__wwInstall;
const getInstalled = () => justInstalled || (typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches);
const noOffer = () => undefined;
const notInstalled = () => false;

/** Install WeatherWarden as an app. The button shows only when the browser offers it; other browsers install from their own menu. */
export default function InstallApp() {
  const offer = useSyncExternalStore(subscribe, getOffer, noOffer);
  const installed = useSyncExternalStore(subscribe, getInstalled, notInstalled);
  const mode: Mode = installed ? "installed" : offer ? "offer" : "menu";

  const install = async () => {
    if (!offer) return;
    await offer.prompt();
    await offer.userChoice;
    // An offer can be used once. If it was dismissed, the browser offers again later.
    window.__wwInstall = undefined;
    notify();
  };

  return (
    <PixelPanel as="section" title="install">
      <div className="ww-install" data-testid="install-app" data-mode={mode}>
        {mode === "installed" ? <p>WeatherWarden is installed on this device.</p> : null}
        {mode === "offer" ? (
          <>
            <p>Install WeatherWarden as an app on this device. It opens in its own window, and pages you have opened stay available when you are offline.</p>
            <Button variant="ghost" onClick={install}>
              Install app
            </Button>
          </>
        ) : null}
        {mode === "menu" ? (
          <p>
            Your browser installs WeatherWarden from its own menu: look for Install app, or Add to Home Screen on a phone. Pages you have opened stay available when you are
            offline.
          </p>
        ) : null}
      </div>
    </PixelPanel>
  );
}
