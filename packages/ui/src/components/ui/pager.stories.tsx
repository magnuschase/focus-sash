import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Pager } from './pager';

/** A pager holding its page, as a list screen does. */
const PagedList = ({ total, pageSize }: { total: number; pageSize: number }) => {
	const [page, setPage] = useState(1);
	return <Pager page={page} pageSize={pageSize} total={total} onPageChange={setPage} />;
};

const meta = {
	title: 'UI/Pager',
	component: PagedList,
	args: { total: 137, pageSize: 20 },
} satisfies Meta<typeof PagedList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SeveralPages: Story = {};

/** One page: nothing to page through. */
export const OnePage: Story = { args: { total: 12 } };
