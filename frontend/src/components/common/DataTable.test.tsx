import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DataTable, type DataTableColumn } from './DataTable';

interface Row {
  id: number;
  name: string;
}

const columns: DataTableColumn<Row>[] = [{ id: 'name', header: 'Name', cell: (row) => row.name }];

describe('DataTable', () => {
  it('renders a captioned table with headers and rows', () => {
    render(
      <DataTable
        columns={columns}
        data={[{ id: 1, name: 'Example row' }]}
        getRowId={(row) => row.id}
        caption="Example records"
      />,
    );

    expect(screen.getByRole('table', { name: 'Example records' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /name/i })).toBeInTheDocument();
    expect(screen.getByText('Example row')).toBeInTheDocument();
  });

  it('renders an empty state when no rows exist', () => {
    render(
      <DataTable
        columns={columns}
        data={[]}
        getRowId={(row) => row.id}
        caption="Empty records"
        emptyMessage="No examples are available."
      />,
    );

    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
    expect(screen.getByText('No examples are available.')).toBeInTheDocument();
  });
});
