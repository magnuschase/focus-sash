import { Composition } from 'remotion';
import { PHONE, Phone } from './Phone';
import { LaunchVideo } from './LaunchVideo';
import { FPS } from './lib/time';
import { SCENES } from './scenes/scenes';

export const Root = () => (
	<>
		<Composition
			id='Launch'
			component={LaunchVideo}
			durationInFrames={SCENES.reduce((sum, { length }) => sum + length, 0)}
			fps={FPS}
			width={1920}
			height={1080}
		/>
		<Composition id='Phone' component={Phone} durationInFrames={1} fps={FPS} {...PHONE} />
	</>
);
