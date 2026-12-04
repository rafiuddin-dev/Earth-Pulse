import React, {useEffect, useState} from 'react';
import {Keyboard, X} from 'lucide-react';

type SectionId = 'articles' | 'live-pulse' | 'footprint' | 'tips';

const shortcuts: Array<{key: string; label: string; section: SectionId}> = [
  {key: '1', label: 'Articles', section: 'articles'},
  {key: '2', label: 'Live environmental pulse', section: 'live-pulse'},
  {key: '3', label: 'Carbon footprint tracker', section: 'footprint'},
  {key: '4', label: 'Conservation tips', section: 'tips'},
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    target.closest('[role="dialog"]') !== null
  );
}

export const KeyboardShortcuts: React.FC = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return;

      const shortcut = shortcuts.find((item) => item.key === event.key);
      if (shortcut) {
        event.preventDefault();
        document.getElementById(shortcut.section)?.scrollIntoView({behavior: 'smooth'});
      } else if (event.key === '?') {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navigateTo = (section: SectionId) => {
    setOpen(false);
    document.getElementById(section)?.scrollIntoView({behavior: 'smooth'});
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Show keyboard shortcuts"
        title="Keyboard shortcuts (?)"
        className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-30 min-h-11 min-w-11 rounded-full border border-[#D4D0C5] bg-white text-[#1B4D3E] shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-[#F0EFEA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
      >
        <Keyboard className="mx-auto h-5 w-5" aria-hidden="true" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#132219]/55 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcut-dialog-title"
            className="w-full max-w-md rounded-3xl border border-[#D4D0C5] bg-[#F7F6F2] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4B6354]">Quick navigation</p>
                <h2 id="shortcut-dialog-title" className="mt-1 font-serif text-2xl font-semibold text-[#132219]">
                  Jump around Earth Pulse
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close keyboard shortcuts"
                className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[#D4D0C5] bg-white text-[#132219] hover:bg-[#F0EFEA]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#5D7366]">
              Use number keys to move between the dashboard sections. Shortcuts pause while you type.
            </p>
            <ul className="mt-5 space-y-2">
              {shortcuts.map(({key, label, section}) => (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => navigateTo(section)}
                    className="flex min-h-12 w-full items-center justify-between gap-4 rounded-xl border border-[#E4E1D8] bg-white px-4 text-left text-sm font-medium text-[#132219] transition-colors hover:border-[#B8DEC5] hover:bg-[#EAF2EB]"
                  >
                    <span>{label}</span>
                    <kbd className="rounded-md border border-[#D4D0C5] bg-[#F7F6F2] px-2 py-1 font-mono text-xs text-[#4B6354]">{key}</kbd>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-[#708578]">Press <kbd className="rounded border border-[#D4D0C5] px-1.5 py-0.5 font-mono">?</kbd> to toggle this guide, or <kbd className="rounded border border-[#D4D0C5] px-1.5 py-0.5 font-mono">Esc</kbd> to close.</p>
          </section>
        </div>
      )}
    </>
  );
};
