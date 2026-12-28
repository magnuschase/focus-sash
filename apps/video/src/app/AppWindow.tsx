import { createQueryClient } from '@focus-sash/hooks';
import { cn } from '@focus-sash/ui';
import { QueryClientProvider, notifyManager } from '@tanstack/react-query';
import { MotionGlobalConfig } from 'motion/react';
import { useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { cancelRender, continueRender, delayRender, useCurrentFrame } from 'remotion';
import { AppNav } from '@/components/AppShell/AppNav';
import { TopBar } from '@/components/AppShell/TopBar';
import { Pointer } from '../components/Pointer';
import { ease } from '../lib/ease';
import { RouteContext } from '../shims/RouteContext';
import { demoState } from './demoState';
import { findTarget, pageSettled, setFieldText } from './page';
import type { IPointerStep, IScript, IShot } from './Script.interface';

// Answers reach the page at once, and the page's own animations are over before they start.
notifyManager.setScheduler((callback) => callback());
MotionGlobalConfig.skipAnimations = true;

const TRAVEL = 40;
/** A click comes a moment after the pointer arrives. */
const CLICK_AFTER = 8;

const NO_SHOT = { scroll: 0, zoom: 1, focusX: 0.5, focusY: 0.5 };

/** Where the camera is at a frame, on its way from one shot to the next. */
const cameraAt = (frame: number, shots: IShot[]) =>
	shots.reduce(
		(from, shot) => {
			const to = { ...from, ...shot };
			const length = shot.length ?? 50;
			const progress = length ? ease(frame, shot.at, length, 'inOut') : Number(frame >= shot.at);
			const between = (key: keyof typeof NO_SHOT) => from[key] + (to[key] - from[key]) * progress;
			return {
				scroll: between('scroll'),
				zoom: between('zoom'),
				focusX: between('focusX'),
				focusY: between('focusY'),
			};
		},
		{ ...NO_SHOT, ...(shots[0]?.at === 0 ? shots[0] : {}) }
	);

/**
 * One of the web app's pages in a window, as wide as `pageWidth` page pixels, under the app's
 * header. `script` says what happens on it; every frame waits until the page has settled.
 */
export const AppWindow = ({
	page: Page,
	route,
	script = {},
	width,
	height,
	pageWidth = 1120,
	header = true,
	dock = false,
	className,
	style,
}: {
	/** Rendered without props, so the page only renders again when its own data changes. */
	page: ComponentType;
	route: string;
	script?: IScript;
	width: number;
	height: number;
	pageWidth?: number;
	/** The app's header, with the logo and the active team. */
	header?: boolean;
	/** The app's dock, which covers the bottom of the page. */
	dock?: boolean;
	className?: string;
	style?: CSSProperties;
}) => {
	const frame = useCurrentFrame();
	const [client] = useState(() => {
		demoState.reset();
		return createQueryClient({ gcTime: Infinity });
	});
	const root = useRef<HTMLDivElement>(null);
	const pointer = useRef<HTMLDivElement>(null);
	const clicked = useRef(0);
	const scale = width / pageWidth;
	const camera = cameraAt(frame, script.shots ?? []);

	useLayoutEffect(() => {
		const handle = delayRender(`The page of frame ${frame} settles`);
		const box = root.current;
		const isBusy = () => client.isFetching() > 0 || client.isMutating() > 0;
		const { pointer: steps = [], typing = [], reveals = [] } = script;

		/** Where the pointer is: between the element it left and the one it goes to. */
		const pointerPlace = (element: HTMLElement) => {
			const bounds = element.getBoundingClientRect();
			// The studio shows the video smaller than it is.
			const shrunk = bounds.width / width;
			const middleOf = (step: IPointerStep | undefined) => {
				const target = step && findTarget(element, step.target)?.getBoundingClientRect();
				return target
					? {
							x: (target.left + Math.min(target.width / 2, 260) - bounds.left) / shrunk,
							y: (target.top + target.height / 2 - bounds.top) / shrunk,
						}
					: { x: width * 0.62, y: height + 60 };
			};
			const next = steps.findIndex((step) => frame < step.at);
			const index = next < 0 ? steps.length : next;
			const coming = steps[index];
			const last = steps[index - 1];
			const start = middleOf(last);
			const end = coming ? middleOf(coming) : start;
			const length = coming?.travel ?? TRAVEL;
			const progress = coming ? ease(frame, coming.at - length, length, 'inOut') : 0;
			const x = start.x + (end.x - start.x) * progress;
			const y = start.y + (end.y - start.y) * progress - Math.sin(progress * Math.PI) * 24;
			return `translate(${x}px, ${y}px)`;
		};

		const settle = async () => {
			if (!box) {
				return;
			}
			await pageSettled(box, isBusy);
			// Clicks up to this frame that this page has not had yet: a browser tab may start mid-scene.
			const due = steps.filter((step) => step.click && step.at + CLICK_AFTER <= frame);
			while (clicked.current < due.length) {
				const step = due[clicked.current];
				const target = step && findTarget(box, step.target);
				if (!target) {
					throw new Error(`Nothing to click at ${step?.target}`);
				}
				target.click();
				clicked.current += 1;
				// eslint-disable-next-line no-await-in-loop
				await pageSettled(box, isBusy);
			}
			typing.forEach(({ from, to, target, text }) => {
				const field = findTarget(box, target);
				if (!field) {
					throw new Error(`Nothing to type in at ${target}`);
				}
				const share = Math.min(1, Math.max(0, (frame - from) / (to - from)));
				setFieldText(field, text.slice(0, Math.round(text.length * share)));
			});
			if (typing.length) {
				await pageSettled(box, isBusy);
			}
			reveals.forEach(({ from, target, step = 5, length = 32, rise = 28 }) =>
				box.querySelectorAll<HTMLElement>(target).forEach((element, index) => {
					const shown = ease(frame, from + index * step, length);
					element.style.setProperty('opacity', String(shown));
					element.style.setProperty('transform', `translateY(${(1 - shown) * rise}px)`);
				})
			);
			if (pointer.current) {
				pointer.current.style.transform = pointerPlace(box);
			}
		};
		settle()
			.then(() => continueRender(handle))
			.catch(cancelRender);
		return () => continueRender(handle);
	}, [client, frame, height, script, width]);

	const lastClick = (script.pointer ?? [])
		.filter((step) => step.click && step.at + CLICK_AFTER <= frame)
		.at(-1);

	return (
		<div
			ref={root}
			className={cn(
				'app-window relative overflow-hidden rounded-[22px] border border-border-strong bg-background shadow-[0_60px_140px_-40px_rgb(0_0_0/0.9)]',
				className
			)}
			style={{ width, height, ...style }}
		>
			<div
				className='absolute top-0 left-0 origin-top-left'
				style={{
					width: pageWidth,
					height: height / scale,
					transform: `scale(${scale})`,
				}}
			>
				<div
					className='relative h-full w-full'
					style={{
						transform: `scale(${camera.zoom})`,
						transformOrigin: `${camera.focusX * 100}% ${camera.focusY * 100}%`,
					}}
				>
					<div style={{ transform: `translateY(${-camera.scroll}px)` }}>
						<div className='square-grid absolute inset-x-0 top-0 h-[400%]' />
						<div className='relative font-mono text-base text-foreground'>
							<RouteContext.Provider value={route}>
								<QueryClientProvider client={client}>
									{header && <TopBar />}
									<main className='mx-auto w-full max-w-7xl px-4 py-6 sm:px-8'>
										<Page />
									</main>
								</QueryClientProvider>
							</RouteContext.Provider>
						</div>
					</div>
					{dock && (
						<RouteContext.Provider value={route}>
							<AppNav />
						</RouteContext.Provider>
					)}
				</div>
			</div>
			{Boolean(script.pointer?.length) && (
				<Pointer ref={pointer} since={lastClick ? frame - lastClick.at - CLICK_AFTER : null} />
			)}
		</div>
	);
};
