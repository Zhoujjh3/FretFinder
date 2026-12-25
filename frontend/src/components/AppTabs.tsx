import './AppTabs.css';

export type AppTab = 'menu' | 'exercises';

const TABS: { id: AppTab; label: string }[] = [
  { id: 'menu', label: 'Games' },
  { id: 'exercises', label: 'Exercises' },
];

interface AppTabsProps {
  current: AppTab;
  onSelect: (tab: AppTab) => void;
}

export default function AppTabs({ current, onSelect }: AppTabsProps) {
  return (
    <nav className="app-tabs" aria-label="Main">
      {TABS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          className="app-tabs__tab"
          aria-current={id === current ? 'page' : undefined}
          onClick={() => onSelect(id)}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
