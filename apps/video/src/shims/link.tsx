import type { ComponentProps } from 'react';

/** Stands in for `next/link`. */
const Link = ({ children, ...props }: ComponentProps<'a'>) => <a {...props}>{children}</a>;

export default Link;
