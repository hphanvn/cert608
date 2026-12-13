'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Flame, Headphones, ShieldAlert, Thermometer } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { AudioCramMode } from '@/components/drills/AudioCramMode';
import { Myths2027Drill } from '@/components/drills/Myths2027Drill';
import { PtChartTool } from '@/components/drills/PtChartTool';
import { Table1SpeedDrill } from '@/components/drills/Table1SpeedDrill';
import { getMessages } from '@/lib/i18n/messages';

type DrillTab = 'table1' | 'pt' | 'myths' | 'audio';

function DrillsWorkspace() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get('tab');
  const initialTab: DrillTab =
    initialParam === 'pt' ||
    initialParam === 'myths' ||
    initialParam === 'audio'
      ? initialParam
      : 'table1';

  const { locale } = useApp();
  const msg = getMessages(locale);
  const [activeTab, setActiveTab] = useState<DrillTab>(initialTab);

  const tabs = [
    { id: 'table1' as const, label: msg.drills.tabTable1, icon: Flame },
    { id: 'pt' as const, label: msg.drills.tabPt, icon: Thermometer },
    { id: 'myths' as const, label: msg.drills.tabMyths, icon: ShieldAlert },
    { id: 'audio' as const, label: msg.drills.tabAudio, icon: Headphones },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
          {msg.drills.title}
        </h1>
        <p className="mt-1 text-xs text-[var(--ink-secondary)] sm:text-sm">
          {msg.drills.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`tactile-press flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold sm:text-sm ${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-hairline)] bg-[var(--card)] text-[var(--ink-primary)] hover-surface'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'table1' && <Table1SpeedDrill />}
      {activeTab === 'pt' && <PtChartTool />}
      {activeTab === 'myths' && <Myths2027Drill />}
      {activeTab === 'audio' && <AudioCramMode />}
    </div>
  );
}

export default function DrillsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center text-sm text-[var(--ink-muted)]">
          Loading Interactive Drills...
        </div>
      }
    >
      <DrillsWorkspace />
    </Suspense>
  );
}
