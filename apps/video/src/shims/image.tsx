import type { ComponentProps } from 'react';
import logo from '../../../web/public/focus-sash-sprite-sv.png';

/** Stands in for `next/image`; the logo is the only image the app shows with it. */
const Image = ({
	alt,
	priority: _priority,
	...props
}: ComponentProps<'img'> & { priority?: boolean }) => <img {...props} src={logo} alt={alt} />;

export default Image;
