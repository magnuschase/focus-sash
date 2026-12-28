import { loadFont as loadMono } from '@remotion/google-fonts/IBMPlexMono';
import { loadFont as loadSans } from '@remotion/google-fonts/IBMPlexSans';
import { loadFont as loadDisplay } from '@remotion/google-fonts/SpaceGrotesk';
import { AbsoluteFill, Html5Audio, Series, staticFile } from 'remotion';
import { DemoProvider } from './app/DemoProvider';
import { Backdrop } from './components/Backdrop';
import { SCENES } from './scenes/scenes';
import './style.css';

const { fontFamily: sans } = loadSans('normal', {
	weights: ['400', '500'],
	subsets: ['latin', 'latin-ext'],
});
const { fontFamily: mono } = loadMono('normal', {
	weights: ['400', '500'],
	subsets: ['latin', 'latin-ext'],
});
const { fontFamily: display } = loadDisplay('normal', {
	weights: ['600', '700'],
	subsets: ['latin', 'latin-ext'],
});

// On the root element, where the design tokens read them.
Object.entries({
	'--font-sans': sans,
	'--font-mono': mono,
	'--font-display': display,
}).forEach(([name, family]) => document.documentElement.style.setProperty(name, family));

export const LaunchVideo = () => (
	<AbsoluteFill className='font-sans text-foreground'>
		<Html5Audio src={staticFile('generated/soundtrack.wav')} />
		<Backdrop />
		<DemoProvider>
			<Series>
				{SCENES.map(({ id, length, scene: Scene }) => (
					<Series.Sequence key={id} name={id} durationInFrames={length}>
						<Scene />
					</Series.Sequence>
				))}
			</Series>
		</DemoProvider>
	</AbsoluteFill>
);
