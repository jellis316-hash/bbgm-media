import { LeagueProvider } from "./components/league-context";
import { LeagueHeader } from "./components/league-header";

export default function LeagueLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LeagueProvider>
      <div className="flex flex-col h-full">
        <LeagueHeader />
        <div className="flex-1 overflow-auto">{children}</div>
      </div>
    </LeagueProvider>
  );
}
