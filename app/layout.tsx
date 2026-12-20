import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/inter/index.css";
import "./style.css";
export const metadata = {
  title: "MasterCess · Masterball",
  description: "Il gruppo intermedio maschile di beach volley",
  robots: { index: false, follow: false },
  icons: { icon: "/192.png?v=2", apple: "/180.png" },
  manifest: "/manifest.webmanifest",
};
export const viewport = { themeColor: "#0c1017", viewportFit: "cover" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
