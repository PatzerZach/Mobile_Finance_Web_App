import { BarChart3, Home, Landmark, List, Settings } from "lucide-react";
import { ROUTES } from "../constants";

const icons = {
  "/": Home,
  "/history": List,
  "/buckets": Landmark,
  "/stats": BarChart3,
  "/settings": Settings
};

export function BottomNav({ route, navigate }: { route: string; navigate: (path: string) => void }) {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      {ROUTES.map((item) => {
        const Icon = icons[item.path as keyof typeof icons];
        const active = route === item.path;
        return (
          <button
            key={item.path}
            className={active ? "active" : ""}
            type="button"
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            onClick={() => navigate(item.path)}
          >
            <Icon size={21} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
