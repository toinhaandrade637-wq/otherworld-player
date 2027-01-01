// Pack only the deployed copies. Leave the rig inputs and offline tests intact.
import { readFile,writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { MAGIC,BOB6,BOB7,IDLE6,decodePacket,hairPacket,idlePacket } from './packets.js';

const [, , source, target] = process.argv;
const raw = await readFile(source);
const input = raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
const first = new Uint32Array(input,0,1)[0];
const kind = first===BOB6 || first===BOB7 ? first : IDLE6;
const payload = kind===IDLE6 ? idlePacket(input,false) : hairPacket(input,false);
const header = new Uint32Array([MAGIC,kind,payload.byteLength]);
const file = Buffer.concat([Buffer.from(header.buffer),gzipSync(new Uint8Array(payload))]);
const roundTrip = await decodePacket(new Blob([file]));
if (!Buffer.from(roundTrip).equals(raw)) throw Error('Lossy runtime encoding of '+source);
await writeFile(target,file);
