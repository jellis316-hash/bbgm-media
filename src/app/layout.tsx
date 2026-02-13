import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Basketball GM Media",
  description: "Grounded sports journalism for your Basketball GM league",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-neutral-950 text-neutral-100 min-h-screen antialiased">
        <div className="flex min-h-screen">
          <aside className="w-56 bg-neutral-900 border-r border-neutral-800 flex flex-col shrink-0">
            <div className="p-4 border-b border-neutral-800">
              <h1 className="text-sm font-bold tracking-widest text-amber-400 uppercase">
                BGM Media
              </h1>
            </div>
            <nav className="flex-1 p-2 space-y-0.5">
              <NavItem href="/" label="Leagues" icon="🏟" />
              <NavItem href="/season-setup" label="Season Setup" icon="📅" disabled />
              <NavItem href="/ingest" label="Data Ingest" icon="📊" disabled />
              <NavItem href="/events" label="Events" icon="⚡" disabled />
              <NavItem href="/generate" label="Generate" icon="✍️" disabled />
              <NavItem href="/memory" label="League Memory" icon="🧠" disabled />
              <NavItem href="/outputs" label="Outputs Library" icon="📁" disabled />
            </nav>
            <div className="p-3 border-t border-neutral-800 text-[11px] text-neutral-600">
              MVP v0.1 · Sonnet 4.5
            </div>
          </aside>
          <main className="flex-1 overflow-auto">{children}</main>
        </div>
      </body>
    </html>
  );
}

function NavItem({
  href,
  label,
  icon,
  disabled,
}: {
  href: string;
  label: string;
  icon: string;
  disabled?: boolean;
}) {
  if (disabled) {
    return (
      <div className="flex items-center gap-2.5 px-3 py-2 rounded text-neutral-600 text-sm cursor-not-allowed">
        <span className="text-base">{icon}</span>
        <span>{label}</span>
      </div>
    );
  }
  return (
    <a
      href={href}
      className="flex items-center gap-2.5 px-3 py-2 rounded text-neutral-300 text-sm hover:bg-neutral-800 hover:text-neutral-100 transition-colors"
    >
      <span className="text-base">{icon}</span>
      <span>{label}</span>
    </a>
  );
}
