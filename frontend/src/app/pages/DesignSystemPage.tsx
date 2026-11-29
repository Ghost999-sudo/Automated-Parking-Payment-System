import { Badge, type BadgeTone } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { Drawer } from '@/components/common/Drawer';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { IconButton } from '@/components/common/IconButton';
import { Input } from '@/components/common/Input';
import { MetricCard } from '@/components/common/MetricCard';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { SearchField } from '@/components/common/SearchField';
import { Select } from '@/components/common/Select';
import { AlertCircle, Bell, Car, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

interface SampleRow {
  id: number;
  label: string;
  state: string;
}

const sampleRows: SampleRow[] = [
  { id: 1, label: 'Example row 1', state: 'Ready' },
  { id: 2, label: 'Example row 2', state: 'Pending' },
];

const sampleColumns: DataTableColumn<SampleRow>[] = [
  { id: 'label', header: 'Label', cell: (row) => row.label },
  {
    id: 'state',
    header: 'State',
    cell: (row) => (
      <Badge tone={row.state === 'Ready' ? 'success' : 'warning'} dot>
        {row.state}
      </Badge>
    ),
  },
];

const tones: BadgeTone[] = ['neutral', 'success', 'warning', 'danger', 'info'];

export function DesignSystemPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [page, setPage] = useState(1);

  return (
    <div>
      <PageHeader
        eyebrow="Design system"
        title="Interface preview"
        description="Static component examples for visual review. No live parking, payment, or account data is shown."
        actions={
          <Badge tone="info" dot>
            Preview only
          </Badge>
        }
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Actions" description="Primary, secondary and contextual controls">
          <div className="flex flex-wrap items-center gap-2">
            <Button>Primary action</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button loading>Loading</Button>
            <IconButton
              label="Example notification control"
              variant="secondary"
              icon={<Bell className="h-4 w-4" />}
            />
          </div>
        </Card>

        <Card title="Status" description="Text labels are always paired with colour">
          <div className="flex flex-wrap gap-2">
            {tones.map((tone) => (
              <Badge key={tone} tone={tone} dot>
                {tone}
              </Badge>
            ))}
          </div>
        </Card>

        <Card title="Form controls" description="Labels, hints, validation and search fields">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Example input"
              placeholder="Enter value"
              hint="Helper text appears here"
            />
            <Input
              label="Input with error"
              defaultValue="Invalid value"
              error="Correct this value"
            />
            <Select
              label="Example select"
              placeholder="Choose an option"
              options={[
                { value: 'one', label: 'Option one' },
                { value: 'two', label: 'Option two' },
              ]}
            />
            <SearchField label="Example search" placeholder="Search records" />
          </div>
        </Card>

        <Card title="Metrics" description="Consistent summary presentation">
          <div className="grid gap-3 sm:grid-cols-2">
            <MetricCard label="Sample metric" value="—" hint="Example hint" icon={Car} />
            <MetricCard
              label="Sample metric"
              value="—"
              hint="Example hint"
              icon={CheckCircle2}
              tone="success"
            />
          </div>
        </Card>

        <Card title="Data table" description="Responsive table with statuses and pagination">
          <div className="-mx-5 -my-5">
            <DataTable
              columns={sampleColumns}
              data={sampleRows}
              getRowId={(row) => row.id}
              caption="Sample component rows"
            />
            <Pagination page={page} pageSize={2} total={4} onPageChange={setPage} />
          </div>
        </Card>

        <Card title="Feedback" description="Empty and error presentation without live data">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-control border border-border">
              <EmptyState title="No records" description="This is how an empty state appears." />
            </div>
            <div className="rounded-control border border-border">
              <ErrorState message="This is how a recoverable error appears." />
            </div>
          </div>
        </Card>

        <Card title="Overlays" description="Accessible dialog and drawer behaviour">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setModalOpen(true)}>Open modal</Button>
            <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
              Open drawer
            </Button>
          </div>
          <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" />
            Dialogs support Escape, focus return and keyboard focus trapping.
          </p>
        </Card>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Example dialog"
        description="Static example content for design review."
        footer={
          <div className="flex justify-end">
            <Button onClick={() => setModalOpen(false)}>Close</Button>
          </div>
        }
      >
        <p className="text-sm text-slate-600">This dialog does not perform any business action.</p>
      </Modal>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Example drawer"
        className="max-w-md"
      >
        <div className="p-5">
          <h2 className="text-base font-semibold text-ink-900">Example drawer</h2>
          <p className="mt-2 text-sm text-slate-500">Static example content for design review.</p>
          <Button className="mt-4" variant="secondary" onClick={() => setDrawerOpen(false)}>
            Close drawer
          </Button>
        </div>
      </Drawer>
    </div>
  );
}
