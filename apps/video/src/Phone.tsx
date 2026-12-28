import { AbsoluteFill } from 'remotion';
import { AppWindow } from './app/AppWindow';
import { DemoProvider } from './app/DemoProvider';
import type { IScript } from './app/Script.interface';
import { useDemo } from './app/useDemo';
import { UsagePage } from './scenes/pages';

export const PHONE = { width: 390, height: 844 };

const STATUS_BAR = 64;
const SCRIPT: IScript = { shots: [{ at: 0, scroll: 0 }] };

const Screen = () => {
	const { teamId } = useDemo();
	return (
		<AppWindow
			page={UsagePage}
			route={`/teams/${teamId}/usage`}
			script={SCRIPT}
			width={PHONE.width}
			height={PHONE.height - STATUS_BAR}
			pageWidth={PHONE.width}
			dock
			className='rounded-none border-0'
		/>
	);
};

/**
 * What the phone in the video shows. The app lays itself out by the width of the whole picture, so its
 * phone layout is a picture of its own.
 */
export const Phone = () => (
	<AbsoluteFill className='bg-background text-foreground'>
		<div
			className='px-9 font-sans text-[15px] font-semibold'
			style={{ height: STATUS_BAR, paddingTop: 16 }}
		>
			9:41
		</div>
		<DemoProvider>
			<Screen />
		</DemoProvider>
	</AbsoluteFill>
);
