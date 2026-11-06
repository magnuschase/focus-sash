import type { Meta, StoryObj } from '@storybook/react-vite';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useState } from 'react';
import { DataTable } from './DataTable';

interface IUsageRow {
	name: string;
	games: number;
	winPct: number;
}

const ROWS: IUsageRow[] = [
	{ name: 'Incineroar', games: 48, winPct: 58 },
	{ name: 'Amoonguss', games: 41, winPct: 61 },
	{ name: 'Basculegion', games: 37, winPct: 54 },
	{ name: 'Gholdengo', games: 33, winPct: 49 },
	{ name: 'Garchomp', games: 21, winPct: 52 },
	{ name: 'Kingambit', games: 18, winPct: 44 },
];

const columnHelper = createColumnHelper<IUsageRow>();
const COLUMNS = [
	columnHelper.accessor('name', { header: 'Pokémon' }),
	columnHelper.accessor('games', { header: 'Games' }),
	columnHelper.accessor('winPct', { header: 'Win %', cell: ({ getValue }) => `${getValue()}%` }),
] as ColumnDef<IUsageRow, unknown>[];

/** A table paged on the server: it shows one page and asks for the next. */
const ServerPaged = ({ pageSize }: { pageSize: number }) => {
	const [page, setPage] = useState(1);
	return (
		<DataTable
			columns={COLUMNS}
			data={ROWS.slice((page - 1) * pageSize, page * pageSize)}
			pagination={{ page, pageSize, total: ROWS.length, onPageChange: setPage }}
			getRowId={(row) => row.name}
		/>
	);
};

const meta = {
	title: 'UI/DataTable',
	component: DataTable<IUsageRow>,
	args: { columns: COLUMNS, data: ROWS, getRowId: (row) => row.name },
} satisfies Meta<typeof DataTable<IUsageRow>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Rows: Story = {};
export const Loading: Story = { args: { data: [], isLoading: true } };
export const Empty: Story = { args: { data: [], emptyMessage: 'No games yet.' } };
export const Paged: Story = { render: () => <ServerPaged pageSize={4} /> };
