import React from "react";
import { Link, useLocation } from "wouter";
import { FileEdit, Map, LayoutDashboard, BrainCircuit, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/saisie", label: "Saisie Patient", icon: FileEdit },
  { href: "/carte", label: "Carte Epidémiologique", icon: Map },
  { href: "/tableau-de-bord", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/predictions", label: "Prédictions IA", icon: BrainCircuit },
];

function Banner() {
  return (
    <div className="bg-primary/5 text-primary text-xs font-medium py-1.5 px-4 flex items-center justify-center gap-2 border-b border-primary/10 w-full fixed top-0 z-50">
      <ShieldAlert className="w-3.5 h-3.5" />
      Données anonymisées — usage médical restreint — Programme National de Lutte Antituberculeuse
    </div>
  );
}

function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="w-64 flex-shrink-0 border-r border-border bg-sidebar h-full flex flex-col pt-12">
      <div className="p-6">
        <h1 className="text-xl font-bold tracking-tight text-primary flex items-center gap-2">
          Suivi TB Maroc
        </h1>
        <p className="text-xs text-muted-foreground mt-1 font-mono">v1.2.0-secure</p>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
              )}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      
      <div className="p-4 border-t border-border/50">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
            MD
          </div>
          <div>
            <p className="text-sm font-medium">Dr. M. Dalia</p>
            <p className="text-xs text-muted-foreground">Centre Rabat</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[100dvh] bg-background w-full overflow-hidden">
      <Banner />
      <Sidebar />
      <main className="flex-1 h-full pt-[28px] overflow-auto">
        <div className="p-8 max-w-7xl mx-auto h-full w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
