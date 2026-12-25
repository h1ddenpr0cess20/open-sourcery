import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loose } from '../scripts/pieces.mjs';
import { twigForm } from '../src/figures/arms.js';
import { Form } from '../src/paint/form.js';

const script = fileURLToPath(new URL('../scripts/pieces.mjs', import.meta.url)), run = (part) => new Promise((done) => { execFile(process.execPath, [script, part], (_, out) => done(out)); });
test('the check can tell: a thing with a part that floats is not in one piece', () => { const f = new Form(1); f.color('#888888').box(1, 1, 1); assert.equal(loose(f).length, 0); f.at([0, 1.2, 0], null, (q) => q.box(0.2, 0.2, 0.2)); assert.equal(loose(f).length, 1); });
test('every leaf of the twig grows out of its wood', () => { assert.equal(loose(twigForm(), { fine: 0.003 }).length, 0); });
test('every staff, plant, thing, building and creature is in one piece, in the wind and in every pose', async () => { const out = await Promise.all(['0/3', '1/3', '2/3'].map(run)); let n = 0; for (const o of out) { const [, all, bad] = /(\d+) looked at, (\d+) in pieces/.exec(o) ?? assert.fail(o); n += +all; assert.equal(+bad, 0, o); } assert.ok(n > 500); });
