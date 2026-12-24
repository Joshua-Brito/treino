import { BarChart3, ClipboardList, Dumbbell, Home } from 'lucide-react';
import type { TabKey } from '../types/workout';

interface BottomNavProps {
  activeTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
  hasActiveWorkout: boolean;
}

const NAV_ITEMS: Array<{ key: TabKey; label: string; Icon: typeof Home }> = [
  { key: 'home', label: 'Home', Icon: Home },
  { key: 'workout', label: 'Treino', Icon: Dumbbell },
  { key: 'history', label: 'Histórico', Icon: BarChart3 },
  { key: 'routines', label: 'Fichas', Icon: ClipboardList },
];

export function BottomNav({
  activeTab,
  onChangeTab,
  hasActiveWorkout,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800/90 bg-zinc-950/95 backdrop-blur-md safe-pb-nav"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 px-1 pt-1.5">
        {NAV_ITEMS.map(({ key, label, Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChangeTab(key)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-13 flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors touch-manipulation ${
                isActive
                  ? 'text-emerald-400'
                  : 'text-zinc-400 active:bg-zinc-900 active:text-zinc-200'
              }`}
            >
              <div className="relative">
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 2} />
                {key === 'workout' && hasActiveWorkout && (
                  <span
                    aria-label="Treino em andamento"
                    className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-zinc-950"
                  />
                )}
              </div>
              <span className="text-[11px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
