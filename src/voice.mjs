// Cumulative activity per video frame, using the peak relative to the recording.
export function activity(samples, rate, fps) {
  const count = Math.ceil((samples.length * fps) / rate);
  const peaks = new Float32Array(count);
  let max = 0;
  for (let i = 0; i < count; i++) {
    let peak = 0;
    for (
      let j = Math.floor((i * rate) / fps);
      j < Math.min(samples.length, Math.floor(((i + 1) * rate) / fps));
      j++
    )
      peak = Math.max(peak, Math.abs(samples[j]));
    peaks[i] = peak;
    max = Math.max(max, peak);
  }
  const sum = [0];
  for (const peak of peaks)
    sum.push(sum.at(-1) + (peak > max * 0.04 ? 1 : 0.025));
  return sum;
}
export async function analyze(file) {
  const ctx = new AudioContext({ sampleRate: 16000 });
  try {
    const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
    return activity(buffer.getChannelData(0), buffer.sampleRate, 30);
  } finally {
    await ctx.close();
  }
}
