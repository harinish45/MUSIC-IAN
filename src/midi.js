/**
 * Zero-Dependency Standard MIDI File (SMF) Writer
 */

/**
 * Encodes variable-length quantity (VLQ) for MIDI delta time
 * @param {number} value
 * @returns {number[]}
 */
export function encodeVLQ(value) {
  const bytes = [];
  let buffer = value & 0x7f;

  while ((value >>= 7) > 0) {
    buffer <<= 8;
    buffer |= 0x80;
    buffer += value & 0x7f;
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
 * Generates a valid SMF Type 0 MIDI binary buffer from note events
 * @param {{ note: number, durationTicks: number, velocity?: number }[]} notes 
 * @param {number} ticksPerQuarter e.g. 480
 * @returns {Buffer}
 */
export function createMIDIFile(notes, ticksPerQuarter = 480) {
  const trackEvents = [];

  // Tempo event (120 BPM = 500,000 microseconds per quarter note)
  trackEvents.push(...encodeVLQ(0));
  trackEvents.push(0xff, 0x51, 0x03, 0x07, 0xa1, 0x20);

  for (const item of notes) {
    const velocity = item.velocity || 90;
    // Note On (delta 0)
    trackEvents.push(...encodeVLQ(0));
    trackEvents.push(0x90, item.note, velocity);

    // Note Off (delta = durationTicks)
    trackEvents.push(...encodeVLQ(item.durationTicks));
    trackEvents.push(0x80, item.note, 0);
  }

  // End of Track event
  trackEvents.push(...encodeVLQ(0));
  trackEvents.push(0xff, 0x2f, 0x00);

  // MThd Header
  const header = [
    0x4d, 0x54, 0x68, 0x64, // 'MThd'
    ...uint32(6),           // Chunk size = 6
    ...uint16(0),           // Format 0 (single track)
    ...uint16(1),           // Number of tracks = 1
    ...uint16(ticksPerQuarter)
  ];

  // MTrk Header
  const trackChunk = [
    0x4d, 0x54, 0x72, 0x6b, // 'MTrk'
    ...uint32(trackEvents.length),
    ...trackEvents
  ];

  return Buffer.from([...header, ...trackChunk]);
}
