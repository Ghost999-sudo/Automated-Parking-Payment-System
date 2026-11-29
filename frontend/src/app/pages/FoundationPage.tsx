import { Card } from '@/components/common/Card';
import { PageHeader } from '@/components/common/PageHeader';
import { API_BASE_URL } from '@/lib/api/client';

const readinessItems = [
  { label: 'React + Vite + TypeScript', detail: 'Build foundation configured' },
  { label: 'API client', detail: `Base path: ${API_BASE_URL}` },
  { label: 'Design system', detail: 'Shared shell and components available' },
  { label: 'Authentication', detail: 'Backend-backed login and role-aware access' },
];

export function FoundationPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Parking operations"
        title="Automated Parking System"
        description="Your session is active. Operational dashboards and feature workflows will appear here in the following phases."
      />
      <Card title="System status" description="Technical checks completed so far">
        <ul className="divide-y divide-border">
          {readinessItems.map((item) => (
            <li
              key={item.label}
              className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="text-sm font-medium text-ink-900">{item.label}</span>
              <span className="text-sm text-slate-500">{item.detail}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
