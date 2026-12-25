import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/paint/shaders.js';

const bare = (s) => s.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const all = Object.entries(S).flatMap(([n, v]) => (typeof v === 'string' ? [[n, v]] : n === 'WASHES' ? [] : Object.entries(v).filter(([, s]) => typeof s === 'string').map(([k, s]) => [`${n}.${k}`, s])));

test('the tooth of the paper belongs to what is painted, and never to the screen', () => {
  for (const [name, code] of all) if (name !== 'COMPOSITE') assert.ok(!/gl_FragCoord/.test(bare(code)), `${name} looks something up by where it is on the screen`);
});
test('and in the page itself the sheet is only for the border, and for the page turning', () => {
  const lines = bare(S.COMPOSITE).slice(bare(S.COMPOSITE).indexOf('void main')).split('\n').filter((l) => /texture\(uPaper/.test(l)); assert.equal(lines.length, 4, 'somewhere new looks at the sheet');
  // (Its relief gives way to the tooth of the things themselves inside the border.)
  assert.ok(lines.some((l) => /mix\(paper\.a - texture\(uPaper.*tooth - texture\(uInfo.*, page\)/.test(l)));
});
test('and what is painted hands its own tooth on', () => { for (const n of ['SOLID_FRAGMENT', 'GROUND_FRAGMENT', 'GRASS_FRAGMENT', 'SKY_FRAGMENT']) assert.match(S[n], /oInfo/, n); assert.match(S.WATER_FRAGMENT, /toothOn\(vWorld\)/); });
