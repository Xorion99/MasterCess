import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import {
  athleteIds,
  money,
  when,
  local,
  type Account,
  type Game,
  type Season,
} from "../domain";

type Props = { s: Season; g: Game; list: Account[]; test?: boolean };
async function render(canvas: HTMLCanvasElement, { s, g, list, test }: Props) {
  const logo = new Image();
  logo.src = "/logo.svg";
  await Promise.race([
    Promise.allSettled([
      document.fonts.load("64px Anton"),
      document.fonts.load('700 30px "Inter Variable"'),
      logo.decode(),
    ]),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);
  const rows = list.flatMap((a) => {
    const result = a.results[g.id];
    if (!result) return [];
    const lines = new Map<string, number>();
    for (const f of result.fines) {
      const discounts = f.steps.map((step) => step.bonus).join(" + ");
      const text =
        f.label +
        (discounts ? " · " + discounts : "") +
        "   " +
        (f.base !== f.net ? money(f.base) + " → " : "") +
        money(f.net) +
        (s.food[g.id + ":" + a.uid + ":" + f.id] ? " · cibo" : "");
      lines.set(text, (lines.get(text) || 0) + 1);
    }
    const verdict = g.rows[a.uid].clown;
    if (verdict && verdict !== "Multa") lines.set("Pagliaccio · " + verdict, 1);
    if ([4, 8, 12].includes(result.streak))
      lines.set("Fedeltà · " + result.streak + "ª presenza", 1);
    if (!lines.size) return [];
    return [
      {
        name: s.members[a.uid].name,
        total: result.fines.reduce((v, f) => v + f.net, 0),
        lines: [...lines].map(([label, n]) =>
          n === 1 ? label : n + " × " + label,
        ),
      },
    ];
  });
  const total = rows.reduce((v, r) => v + r.total, 0);
  const athletes = athleteIds(g);
  const present = athletes.filter(
    (id) => g.rows[id].status === "Presente",
  ).length;
  const height =
    910 +
    Math.max(
      100,
      rows.reduce((h, r) => h + 96 + r.lines.length * 46, 0),
    );
  const scale = Math.min(1, 15000 / height);
  canvas.width = Math.floor(1080 * scale);
  canvas.height = Math.ceil(height * scale);
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  const ink = "#0c1017",
    gold = "#f8cd4a",
    red = "#ff6964",
    paper = "#f5f2e9";
  function rect(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function text(
    str: string,
    x: number,
    y: number,
    size: number,
    color = paper,
    width = 960,
    display = false,
    right = false,
  ) {
    c.fillStyle = color;
    c.textAlign = right ? "right" : "left";
    c.font = display
      ? size + "px Anton"
      : "700 " + size + 'px "Inter Variable"';
    c.fillText(str, x, y, width);
  }
  rect(0, 0, 1080, height, ink);
  rect(0, 0, 1080, 276, gold);
  for (let i = 0; i < 1080; i += 14)
    for (let j = 0; j < 276; j += 14) {
      c.fillStyle = "#0c10172e";
      c.beginPath();
      c.arc(i, j, 2, 0, Math.PI * 2);
      c.fill();
    }
  if (logo.complete && logo.naturalWidth) {
    c.fillStyle = "#080d17";
    c.beginPath();
    c.moveTo(736, 0);
    c.lineTo(1080, 0);
    c.lineTo(1080, 276);
    c.lineTo(700, 276);
    c.fill();
    c.drawImage(logo, 736, 28, 330, 220);
  }
  text(
    "MASTERCESS   /   " + (test ? "SIMULAZIONE" : "MASTERBALL"),
    55,
    58,
    29,
    ink,
    680,
  );
  c.save();
  c.transform(1, -0.04, -0.09, 1, 0, 0);
  text(
    test ? "SESSIONE TEST" : "FINE ALLENAMENTO",
    66,
    194,
    88,
    ink,
    630,
    true,
  );
  c.restore();
  text(when(g.t), 55, 247, 31, ink, 625);
  text(
    present +
      (present === 1 ? " PRESENTE   /   " : " PRESENTI   /   ") +
      (athletes.length - present) +
      (athletes.length - present === 1 ? " ASSENTE" : " ASSENTI"),
    55,
    345,
    30,
  );
  for (const [i, k] of (["mvp", "hero"] as const).entries()) {
    const x = 55 + i * 494;
    rect(x, 393, 474, 162, "#1b2431");
    rect(x, 393, 474, 7, i ? red : gold);
    text(i ? "EROE" : "MVP", x + 22, 454, 38, i ? red : gold, 420, true);
    text(s.members[g[k]]?.name || "Non assegnato", x + 22, 520, 39, paper, 423);
  }
  text("PENITENZE E PREMI", 55, 650, 54, gold, 900, true);
  let y = 706;
  if (!rows.length)
    text("Nessuna penitenza. La cena può aspettare!", 55, y + 54, 32);
  for (const r of rows) {
    rect(55, y, 970, 2, "#445165");
    text(r.name, 55, y + 53, 36, paper, 690);
    text(money(r.total), 1025, y + 53, 36, gold, 255, false, true);
    y += 60;
    for (const line of r.lines) {
      y += 46;
      text(line, 70, y, 30, "#d1dbe5", 935);
    }
    y += 36;
  }
  rect(0, height - 163, 1080, 163, test ? red : gold);
  text(
    test ? "TEST · NESSUN ADDEBITO" : "MULTE NETTE DEL GIORNO",
    55,
    height - 80,
    45,
    ink,
    650,
    true,
  );
  text(money(total), 1025, height - 80, 54, ink, 310, true, true);
  text(
    test
      ? "Simulazione privata · dati non salvati"
      : "Dopo gli sconti · esclusi debiti precedenti e maggiorazioni",
    55,
    height - 30,
    24,
    ink,
  );
}
export function Recap(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [file, set] = useState<File>(),
    [error, say] = useState("");
  const { s, g, list, test } = props;
  useEffect(() => {
    let active = true;
    const el = canvas.current!;
    render(el, { s, g, list, test })
      .then(() =>
        el.toBlob((blob) => {
          if (!active) return;
          if (!blob) {
            say("Immagine non disponibile");
            return;
          }
          set(
            new File(
              [blob],
              "MasterCess-" +
                (test ? "TEST-" : "") +
                local(g.t).toISODate() +
                ".png",
              { type: "image/png" },
            ),
          );
        }, "image/png"),
      )
      .catch(() => {
        if (active)
          say(
            "Impossibile creare il resoconto. Riprova riaprendo la sessione.",
          );
      });
    return () => {
      active = false;
    };
  }, [s, g, list, test]);
  return (
    <section>
      <h3>Resoconto {test ? "di prova" : "della sessione"}</h3>
      <canvas
        className="recap"
        ref={canvas}
        aria-label="Riepilogo illustrato di premi e penitenze"
      />
      {file && (
        <div className="row">
          <button
            className="primary"
            onClick={() => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(file);
              a.download = file.name;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 30000);
            }}
          >
            <Download />
            Scarica PNG
          </button>
          {navigator.canShare?.({ files: [file] }) && (
            <button
              onClick={async () => {
                try {
                  await navigator.share({ files: [file] });
                } catch (e) {
                  if (!(e instanceof Error && e.name === "AbortError"))
                    say("Usa Scarica PNG per salvare il file.");
                }
              }}
            >
              <Share2 />
              Condividi
            </button>
          )}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <small>Contiene dati personali. Condividi solo nel gruppo.</small>
    </section>
  );
}
