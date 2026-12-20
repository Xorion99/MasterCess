"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Download, Share, ArrowRight, Copy } from "lucide-react";

declare global {
  interface Window {
    mcPrompt?: Event & {
      prompt(): Promise<unknown>;
      userChoice: Promise<{ outcome: string }>;
    };
  }
}
export default function Install() {
  const detected = useSyncExternalStore(
    () => () => {},
    () =>
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    () => false,
  );
  const [choice, setIos] = useState<boolean>(),
    ios = choice ?? detected,
    [ready, setReady] = useState(false),
    [done, setDone] = useState(false),
    [copy, setCopy] = useState("");
  useEffect(() => {
    if (
      matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone
    ) {
      location.replace("/");
      return;
    }
    const sync = () => setReady(Boolean(window.mcPrompt));
    const installed = () => setDone(true);
    sync();
    window.addEventListener("mc-ready", sync);
    window.addEventListener("appinstalled", installed);
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    return () => {
      window.removeEventListener("mc-ready", sync);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  async function install() {
    const prompt = window.mcPrompt;
    if (!prompt) return;
    delete window.mcPrompt;
    setReady(false);
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === "accepted") setDone(true);
    } catch {
      setReady(false);
    }
  }
  async function copyLink() {
    const url = location.origin + "/installa";
    try {
      await navigator.clipboard.writeText(url);
      setCopy("Link copiato");
    } catch {
      setCopy(url);
    }
  }
  return (
    <>
      <h1>{done ? "Ci siamo!" : "Installa MasterCess"}</h1>
      {done ? (
        <p>
          Cerca l’icona di MasterCess sulla schermata Home o tra le app del
          telefono.
        </p>
      ) : (
        <>
          {ready && !ios && (
            <button className="primary" onClick={install}>
              <Download /> Installa app
            </button>
          )}
          <div className="phones">
            <button aria-pressed={ios} onClick={() => setIos(true)}>
              iPhone
            </button>
            <button aria-pressed={!ios} onClick={() => setIos(false)}>
              Android
            </button>
          </div>
          {ios ? (
            <ol>
              <li>
                Apri questo link in <b>Safari</b>.
              </li>
              <li>
                Tocca <Share size={18} /> <b>Condividi</b>, poi{" "}
                <b>Aggiungi alla schermata Home</b>.
              </li>
              <li>
                Se disponibile, attiva <b>Apri come app web</b>. Tocca{" "}
                <b>Aggiungi</b>.
              </li>
            </ol>
          ) : (
            <ol>
              <li>
                Apri questo link in <b>Chrome</b>.
              </li>
              <li>
                Tocca <b>⋮</b> e scegli <b>Aggiungi a schermata Home</b> o{" "}
                <b>Installa app</b>.
              </li>
              <li>
                Conferma con <b>Installa</b> o <b>Aggiungi</b>.
              </li>
            </ol>
          )}
          <p>
            Se sei dentro WhatsApp, copia il link e incollalo in{" "}
            {ios ? "Safari" : "Chrome"}.
          </p>
          <button onClick={copyLink}>
            <Copy size={17} /> Copia link
          </button>
          <div role="status">{copy}</div>
        </>
      )}
      <Link href="/">
        Apri MasterCess <ArrowRight size={18} />
      </Link>
    </>
  );
}
