// Makes the video's soundtrack: 120 beats a minute, with bass, soft plucks and pads.
// Every sound is computed here, so there is nothing to license.
import { writeFileSync } from 'node:fs';

const RATE = 44_100;
const BEAT = 0.5;
const BAR = 4 * BEAT;
/** The bars each scene starts on, as in src/scenes/scenes.ts. */
const SCENE_BARS = [0, 4, 6, 9, 13, 18, 22, 25, 30, 34, 37, 40, 43];
const BARS = 46;
/** The drums rest while the story is told, at both ends. */
const DRUMS = { from: 6, to: 43 };
/** The moment the sash saves the day, in beats. */
const HELD_ON = 12;

// A minor, F, C, G: the notes of each bar's chord and its bass, as MIDI numbers.
const CHORDS = [
	{ bass: 33, notes: [57, 60, 64, 67] },
	{ bass: 29, notes: [57, 60, 65, 67] },
	{ bass: 36, notes: [55, 60, 64, 67] },
	{ bass: 31, notes: [55, 59, 62, 67] },
];
const ARPEGGIO = [0, 2, 1, 3, 2, 0, 3, 1];

const length = Math.ceil(BARS * BAR * RATE);
const left = new Float32Array(length);
const right = new Float32Array(length);

const hertz = (note) => 440 * 2 ** ((note - 69) / 12);
let seed = 7;
/** The same noise on every run. */
const noise = () => {
	seed = (seed * 16_807) % 2_147_483_647;
	return (seed / 2_147_483_647) * 2 - 1;
};

/** Adds a sound: `wave` gives its value at a time since `at`, for `seconds`. */
const play = (at, seconds, volume, pan, wave) => {
	const start = Math.round(at * RATE);
	const samples = Math.min(Math.round(seconds * RATE), length - start);
	for (let index = 0; index < samples; index += 1) {
		const value = wave(index / RATE) * volume;
		left[start + index] += value * Math.cos(((pan + 1) * Math.PI) / 4);
		right[start + index] += value * Math.sin(((pan + 1) * Math.PI) / 4);
	}
};

const sine = (frequency, time) => Math.sin(2 * Math.PI * frequency * time);
/** A mellow tone: a few overtones that fade faster the higher they are. */
const pluck = (frequency, decay) => (time) =>
	[1, 2, 3, 4].reduce(
		(sum, overtone) =>
			sum +
			(sine(frequency * overtone, time) / overtone ** 1.6) * Math.exp(-time * decay * overtone),
		0
	) * Math.min(1, time * 400);

const kick = (at, volume = 0.5) =>
	play(at, 0.28, volume, 0, (time) => {
		const phase = 2 * Math.PI * (48 * time + (95 / 32) * (1 - Math.exp(-32 * time)));
		return Math.sin(phase) * Math.exp(-time * 13);
	});
const hat = (at, volume) => {
	let last = 0;
	play(at, 0.05, volume, 0.25, (time) => {
		const value = noise();
		const high = value - last;
		last = value;
		return high * Math.exp(-time * 90);
	});
};
const clap = (at) => {
	let low = 0;
	play(at, 0.18, 0.2, -0.1, (time) => {
		low += (noise() - low) * 0.35;
		return low * Math.exp(-time * 26);
	});
};
/** A breath of noise that rises into `at`. */
const riser = (at, seconds) => {
	let low = 0;
	play(at - seconds, seconds, 0.12, 0, (time) => {
		const share = time / seconds;
		low += (noise() - low) * (0.02 + share * 0.3);
		return low * share ** 2;
	});
};
const pad = (at, seconds, notes, volume) =>
	notes.forEach((note, index) =>
		play(at, seconds, volume, index % 2 ? 0.5 : -0.5, (time) => {
			const swell = Math.min(1, time / 0.5) * Math.min(1, (seconds - time) / 0.4);
			return (sine(hertz(note), time) + 0.4 * sine(hertz(note) * 1.004, time)) * swell;
		})
	);

for (let bar = 0; bar < BARS; bar += 1) {
	const at = bar * BAR;
	const { bass, notes } = CHORDS[bar % CHORDS.length];
	const drums = bar >= DRUMS.from && bar < DRUMS.to;
	const last = bar === BARS - 1;
	pad(at, BAR + 0.3, notes, bar < 4 ? 0.028 : 0.036);
	if (drums) {
		for (let beat = 0; beat < 4; beat += 1) {
			kick(at + beat * BEAT);
			hat(at + (beat + 0.5) * BEAT, 0.12);
			play(at + beat * BEAT, 0.24, 0.17, 0, pluck(hertz(bass), 5));
			play(at + (beat + 0.5) * BEAT, 0.24, 0.2, 0, pluck(hertz(bass + 12), 6));
		}
		clap(at + BEAT);
		clap(at + 3 * BEAT);
	}
	if (bar >= 4 && !last) {
		ARPEGGIO.forEach((step, index) =>
			play(
				at + (index * BEAT) / 2,
				0.6,
				0.075,
				index % 2 ? 0.4 : -0.4,
				pluck(hertz(notes[step] + 12), 5)
			)
		);
	}
}

// The hits that take the HP down, and the chord of the sash.
for (let hit = 0; hit < 4; hit += 1) {
	kick((7 + hit) * BEAT, 0.62);
	play((7 + hit) * BEAT, 0.4, 0.12, 0, pluck(hertz(45 - hit), 5));
}
[69, 76, 81, 88].forEach((note, index) =>
	play((HELD_ON + index * 0.25) * BEAT, 1.6, 0.13, index % 2 ? 0.3 : -0.3, pluck(hertz(note), 2.4))
);
SCENE_BARS.slice(1).forEach((bar) => {
	riser(bar * BAR, BEAT * 1.5);
	play(bar * BAR, 1.4, 0.06, 0, pluck(hertz(81), 2.2));
});
play((BARS - 1) * BAR, BAR, 0.16, 0, pluck(hertz(45), 1.6));

/** Soft limiting, a fade at the end, and one level for the whole. */
const FADE = 1.2 * RATE;
const loudest = left.reduce(
	(most, value, index) => Math.max(most, Math.abs(value), Math.abs(right[index])),
	0
);
const finish = (value, index) =>
	Math.tanh((value / loudest) * 1.5) * 0.78 * Math.min(1, (length - index) / FADE);

const data = Buffer.alloc(length * 4);
for (let index = 0; index < length; index += 1) {
	data.writeInt16LE(Math.round(finish(left[index], index) * 32_767), index * 4);
	data.writeInt16LE(Math.round(finish(right[index], index) * 32_767), index * 4 + 2);
}
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVEfmt ', 8);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(data.length, 40);
writeFileSync(
	new URL('../public/generated/soundtrack.wav', import.meta.url),
	Buffer.concat([header, data])
);
