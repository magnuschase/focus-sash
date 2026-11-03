/** Rough time left: "under a minute", "about 7 min", "about 2 h 5 min". */
export const formatDuration = (seconds: number) => {
	const minutes = Math.round(seconds / 60);
	if (minutes < 1) {
		return 'under a minute';
	}
	if (minutes < 60) {
		return `about ${minutes} min`;
	}
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	return rest ? `about ${hours} h ${rest} min` : `about ${hours} h`;
};
