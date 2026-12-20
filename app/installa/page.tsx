import Install from "./install";
import "./install.css";

export const metadata = {
  title: "Installa MasterCess",
  description: "Porta la squadra sulla schermata Home di iPhone o Android.",
};

export default function Page() {
  return (
    <main className="installer">
      <script
        dangerouslySetInnerHTML={{
          __html: `
        window.addEventListener('beforeinstallprompt', e => {
          e.preventDefault();
          window.mcPrompt = e;
          window.dispatchEvent(new Event('mc-ready'));
        });
      `,
        }}
      />
      <img src="/mastercess.webp" alt="MasterCess" width="360" height="240" />
      <Install />
    </main>
  );
}
