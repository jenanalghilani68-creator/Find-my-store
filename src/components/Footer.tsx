interface FooterProps {
  onNavigateSection: (id: string) => void;
  onOpenAssistant: () => void;
}

export function Footer({ onNavigateSection, onOpenAssistant }: FooterProps) {
  return (
    <footer className="border-t border-hairline bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-display text-lg font-semibold text-ink">
              Find My Store
            </p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Visitor wayfinding guide for Oman Mall. All shop locations, opening hours, and floorplan routes shown here are illustrative sample data — not official blueprints or real-time indoor positioning.
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold text-ink">Explore</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {[
                { id: 'home', label: 'Home' },
                { id: 'map-explorer', label: 'Interactive Map' },
                { id: 'directory', label: 'Shop Directory' },
                { id: 'wings', label: 'Mall Wings' },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onNavigateSection(link.id)}
                    className="hover:text-ink transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={onOpenAssistant}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Store Assistant
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold text-ink">Sample Mall Hours</p>
            <dl className="mt-3 space-y-1.5 text-sm text-muted">
              <div className="flex justify-between gap-4">
                <dt>Retail &amp; Fashion</dt>
                <dd className="font-mono text-xs text-ink tabular-nums">10:00 AM – 10:00 PM</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Dining &amp; Cafés</dt>
                <dd className="font-mono text-xs text-ink tabular-nums">8:00 AM – 12:00 AM</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>VOX Cinemas</dt>
                <dd className="font-mono text-xs text-ink tabular-nums">10:00 AM – 1:30 AM</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-hairline pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Find My Store — Oman Mall Demonstration</p>
          <p>Illustrative sample data only · No live indoor tracking</p>
        </div>
      </div>
    </footer>
  );
}
