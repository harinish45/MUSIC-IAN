/**
 * Zero-Dependency Standard MIDI File (SMF) Writer
 * Works cleanly in both Node.js (Buffer) and Browser (Uint8Array).
 */

/**
 * @typedef {Object} MIDINoteInput
 * @property {number} note
 * @property {number} durationTicks
 * @property {number} [velocity]
 */

/**
 * @typedef {Object} ScheduledMIDIEvent
 * @property {number} startTick
 * @property {number} durationTicks
 * @property {number} note
 * @property {number} [velocity]
 * @property {number} [channel]
 */

/**
 * Encodes variable-length quantity (VLQ) for MIDI delta time
 * @param {number} value
 * @returns {number[]}
 */
export function encodeVLQ(value) {
  let clean = Math.max(0, Math.trunc(value));
  /** @type {number[]} */
  const bytes = [];
  let buffer = clean & 0x7f;

  while ((clean >>= 7) > 0) {
    buffer <<= 8;
    buffer |= 0x80;
    buffer += clean & 0x7f;
  }

  while (true) {
    bytes.push(buffer & 0xff);
    if (buffer & 0x80) {
      buffer >>= 8;
    } else {
      break;
    }
  }
  return bytes;
}

/**
 * Writes a 32-bit big-endian integer
 * @param {number} num
 * @returns {number[]}
 */
function uint32(num) {
  return [(num >> 24) & 0xff, (num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

/**
 * Writes a 16-bit big-endian integer
 * @param {number} num
 * @returns {number[]}
 */
function uint16(num) {
  return [(num >> 8) & 0xff, num & 0xff];
}

/**
 * Encodes tempo meta-event bytes for given BPM
 * @param {number} bpm
 * @returns {number[]}
 */
function buildTempoEvent(bpm) {
  const safeBpm = Math.max(20, Math.min(300, Math.round(bpm)));
  const usPerQuarter = Math.round(60_000_000 / safeBpm);
  return [
    0xff,
    0x51,
    0x03,
    (usPerQuarter >> 16) & 0xff,
    (usPerQuarter >> 8) & 0xff,
    usPerQuarter & 0xff
  ];
}

/**
 * Builds an SMF Type 0 byte array from sequential note events (browser-safe Uint8Array)
 * @param {readonly MIDINoteInput[]} notes
 * @param {number} [ticksPerQuarter=480]
 * @param {number} [bpm=120]
 * @returns {Uint8Array}
 */
export function createMIDIBytes(notes, ticksPerQuarter = 480, bpm = 120) {
  /** @type {number[]} */
  const trackEvents = [];

  trackEvents.push(...encodeVLQ(0), ...buildTempoEvent(bpm));

  for (const item of notes) {
    const pitch = Math.max(0, Math.min(127, Math.round(item.note)));
    const velocity = Math.max(1, Math.min(127, Math.round(item.velocity ?? 90)));
    const duration = Math.max(1, Math.round(item.durationTicks));

    // Note On (delta 0)
    trackEvents.push(...encodeVLQ(0));
    trackEvents.push(0x90, pitch, velocity);

    // Note Off (delta = durationTicks)
    trackEvents.push(...encodeVLQ(duration));
    trackEvents.push(0x80, pitch, 0);
  }

  // End of Track event
  trackEvents.push(...encodeVLQ(0));
  trackEvents.push(0xff, 0x2f, 0x00);

  const header = [
    0x4d, 0x54, 0x68, 0x64, // 'MThd'
    ...uint32(6),           // Chunk size = 6
    ...uint16(0),           // Format 0 (single track)
    ...uint16(1),           // Number of tracks = 1
    ...uint16(ticksPerQuarter)
  ];

  const trackChunk = [
    0x4d, 0x54, 0x72, 0x6b, // 'MTrk'
    ...uint32(trackEvents.length),
    ...trackEvents
  ];

  return new Uint8Array([...header, ...trackChunk]);
}

/**
 * Builds an SMF Type 0 byte array from polyphonic / overlapping scheduled note events
 * @param {readonly ScheduledMIDIEvent[]} events
 * @param {number} [ticksPerQuarter=480]
 * @param {number} [bpm=120]
 * @returns {Uint8Array}
 */
export function createPolyphonicMIDIBytes(events, ticksPerQuarter = 480, bpm = 120) {
  /** @type {{ tick: number, order: number, bytes: number[] }[]} */
  const timeline = [];

  for (const ev of events) {
    const start = Math.max(0, Math.round(ev.startTick));
    const duration = Math.max(1, Math.round(ev.durationTicks));
    const pitch = Math.max(0, Math.min(127, Math.round(ev.note)));
    const velocity = Math.max(1, Math.min(127, Math.round(ev.velocity ?? 90)));
    const channel = Math.max(0, Math.min(15, Math.trunc(ev.channel ?? 0)));

    timeline.push({ tick: start, order: 1, bytes: [0x90 | channel, pitch, velocity] });
    timeline.push({ tick: start + duration, order: 0, bytes: [0x80 | channel, pitch, 0] });
  }

  timeline.sort((a, b) => (a.tick !== b.tick ? a.tick - b.tick : a.order - b.order));

  /** @type {number[]} */
  const trackEvents = [];
  trackEvents.push(...encodeVLQ(0), ...buildTempoEvent(bpm));

  let prevTick = 0;
  for (const item of timeline) {
    const delta = Math.max(0, item.tick - prevTick);
    prevTick = item.tick;
    trackEvents.push(...encodeVLQ(delta), ...item.bytes);
  }

  trackEvents.push(...encodeVLQ(0), 0xff, 0x2f, 0x00);

  const header = [
    0x4d, 0x54, 0x68, 0x64,
    ...uint32(6),
    ...uint16(0),
    ...uint16(1),
    ...uint16(ticksPerQuarter)
  ];

  const trackChunk = [
    0x4d, 0x54, 0x72, 0x6b,
    ...uint32(trackEvents.length),
    ...trackEvents
  ];

  return new Uint8Array([...header, ...trackChunk]);
}

/**
 * Generates a valid SMF Type 0 MIDI binary Buffer (Node.js) or Uint8Array (Browser)
 * @param {readonly MIDINoteInput[]} notes
 * @param {number} [ticksPerQuarter=480]
 * @param {number} [bpm=120]
 * @returns {Buffer}
 */
export function createMIDIFile(notes, ticksPerQuarter = 480, bpm = 120) {
  const bytes = createMIDIBytes(notes, ticksPerQuarter, bpm);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes);
  }
  return /** @type {Buffer} */ (/** @type {unknown} */ (bytes));
}
