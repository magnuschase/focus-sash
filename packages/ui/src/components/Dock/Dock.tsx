'use client';

import {
	AnimatePresence,
	motion,
	useMotionValue,
	useSpring,
	useTransform,
	type MotionValue,
	type SpringOptions,
} from 'motion/react';
import {
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
	type KeyboardEvent,
	type ReactNode,
} from 'react';
import { cn } from '../../lib/cn';

// TypeScript + Tailwind port of the motion-based React Bits Dock: original springs, sizes and colours,
// plus an active state for the current route, and a still dock that fits narrow and touch screens.

/**
 * Where the dock magnifies: a mouse or trackpad that hovers, with room for the grown items. On a
 * touch screen a tap would magnify the items and leave them so, and a phone has no room for them.
 */
const MAGNIFYING = '(hover: hover) and (pointer: fine) and (min-width: 640px)';

const subscribeToMagnifying = (onChange: () => void) => {
	const media = window.matchMedia(MAGNIFYING);
	media.addEventListener('change', onChange);
	return () => media.removeEventListener('change', onChange);
};

const isMagnifying = () => window.matchMedia(MAGNIFYING).matches;

// The server cannot tell the screen: the dock starts still, as it is on a phone.
const isMagnifyingOnServer = () => false;

/**
 * The gap between the items of a still dock below `sm` (`gap-2`), and the room left around it. From
 * `sm` it has the magnifying dock's gap, so a page that starts still looks the same.
 */
const STILL_GAP = '0.5rem';
const STILL_ROOM = '2rem';

export interface IDockItem {
	icon: ReactNode;
	label: string;
	onClick?: () => void;
	/** Highlights the item (current page). */
	active?: boolean;
	ariaLabel?: string;
	className?: string;
}

export interface IDockProps {
	items: IDockItem[];
	className?: string;
	spring?: SpringOptions;
	magnification?: number;
	distance?: number;
	panelHeight?: number;
	dockHeight?: number;
	baseItemSize?: number;
}

interface IDockItemProps {
	item: IDockItem;
	mouseX: MotionValue<number>;
	spring: SpringOptions;
	distance: number;
	magnification: number;
	baseItemSize: number;
	/** The width and height of a still dock's item, which neither grows nor shows its label. */
	stillSize: string | null;
}

const DockLabel = ({
	isHovered,
	children,
}: {
	isHovered: MotionValue<number>;
	children: ReactNode;
}) => {
	const [isVisible, setIsVisible] = useState(false);

	useEffect(() => {
		const unsubscribe = isHovered.on('change', (latest) => {
			setIsVisible(latest === 1);
		});
		return () => unsubscribe();
	}, [isHovered]);

	return (
		<AnimatePresence>
			{isVisible && (
				<motion.div
					initial={{ opacity: 0, y: 0 }}
					animate={{ opacity: 1, y: -10 }}
					exit={{ opacity: 0, y: 0 }}
					transition={{ duration: 0.2 }}
					className='absolute -top-6 left-1/2 w-fit rounded-md border border-[#222] bg-[#120F17] px-2 py-0.5 font-mono text-xs whitespace-pre text-white'
					role='tooltip'
					style={{ x: '-50%' }}
				>
					{children}
				</motion.div>
			)}
		</AnimatePresence>
	);
};

const DockItem = ({
	item,
	mouseX,
	spring,
	distance,
	magnification,
	baseItemSize,
	stillSize,
}: IDockItemProps) => {
	const ref = useRef<HTMLDivElement>(null);
	const isHovered = useMotionValue(0);

	const mouseDistance = useTransform(mouseX, (value) => {
		const rect = ref.current?.getBoundingClientRect() ?? { x: 0, width: baseItemSize };
		return value - rect.x - baseItemSize / 2;
	});
	const targetSize = useTransform(
		mouseDistance,
		[-distance, 0, distance],
		[baseItemSize, magnification, baseItemSize]
	);
	const size = useSpring(targetSize, spring);

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			item.onClick?.();
		}
	};

	return (
		<motion.div
			ref={ref}
			style={stillSize ? { width: stillSize, height: stillSize } : { width: size, height: size }}
			onHoverStart={() => isHovered.set(1)}
			onHoverEnd={() => isHovered.set(0)}
			onFocus={() => isHovered.set(1)}
			onBlur={() => isHovered.set(0)}
			onClick={item.onClick}
			onKeyDown={handleKeyDown}
			className={cn(
				'relative inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-[#222] bg-[#120F17] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-1px_rgba(0,0,0,0.06)] outline-none',
				'focus-visible:border-accent-soft',
				item.active && 'border-accent bg-[color-mix(in_oklch,var(--color-accent)_18%,#120F17)]',
				item.className
			)}
			tabIndex={0}
			role='button'
			aria-label={item.ariaLabel ?? item.label}
			aria-current={item.active ? 'page' : undefined}
		>
			<div
				className={cn(
					'flex items-center justify-center text-neutral-200',
					item.active && 'text-white'
				)}
			>
				{item.icon}
			</div>
			{!stillSize && <DockLabel isHovered={isHovered}>{item.label}</DockLabel>}
		</motion.div>
	);
};

export const Dock = ({
	items,
	className,
	spring = { mass: 0.1, stiffness: 150, damping: 12 },
	magnification = 70,
	distance = 200,
	panelHeight = 68,
	dockHeight = 256,
	baseItemSize = 50,
}: IDockProps) => {
	const mouseX = useMotionValue(Infinity);
	const isHovered = useMotionValue(0);
	const magnifying = useSyncExternalStore(
		subscribeToMagnifying,
		isMagnifying,
		isMagnifyingOnServer
	);
	// Still, the items share the screen's width, never wider than their usual size.
	const stillSize = magnifying
		? null
		: `min(${baseItemSize}px, calc((100vw - ${STILL_ROOM} - ${items.length - 1} * ${STILL_GAP}) / ${items.length}))`;

	const maxHeight = useMemo(
		() => Math.max(dockHeight, magnification + magnification / 2 + 4),
		[magnification, dockHeight]
	);
	const heightRow = useTransform(isHovered, [0, 1], [panelHeight, maxHeight]);
	const height = useSpring(heightRow, spring);

	return (
		// The outer area grows on hover to make room for magnified items; it ignores pointer events so it
		// never blocks the page underneath (only the panel itself is interactive).
		<motion.div
			style={{ height: magnifying ? height : 'auto', scrollbarWidth: 'none' }}
			className='pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-center'
		>
			<motion.div
				onMouseMove={({ pageX }) => {
					if (magnifying) {
						isHovered.set(1);
						mouseX.set(pageX);
					}
				}}
				onMouseLeave={() => {
					isHovered.set(0);
					mouseX.set(Infinity);
				}}
				className={cn(
					'pointer-events-auto absolute bottom-2 left-1/2 flex w-fit -translate-x-1/2 items-end rounded-2xl border border-[#222] bg-[#120F17] px-2',
					magnifying ? 'gap-4 pb-2' : 'gap-2 py-2 sm:gap-4',
					className
				)}
				style={magnifying ? { height: panelHeight } : undefined}
				role='toolbar'
				aria-label='Application dock'
			>
				{items.map((item) => (
					<DockItem
						key={item.label}
						item={item}
						mouseX={mouseX}
						spring={spring}
						distance={distance}
						magnification={magnification}
						baseItemSize={baseItemSize}
						stillSize={stillSize}
					/>
				))}
			</motion.div>
		</motion.div>
	);
};
