import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMontant, formatEuros, formatNombre } from '../js/calculs/argent.js';

const espaces = s => s.replace(/[  ]/g, ' ');

test('lit un montant à la française, en centimes', () => {
  assert.equal(parseMontant('12,50'), 1250);
  assert.equal(parseMontant('12.5'), 1250);
  assert.equal(parseMontant('1 234,05'), 123405);
  assert.equal(parseMontant('7'), 700);
  assert.equal(parseMontant(',5'), 50);
  assert.equal(parseMontant('18,'), 1800);
  assert.equal(parseMontant('0,29'), 29);
});
test('refuse ce qui n’est pas un montant', () => {
  for (const v of ['', ',', 'abc', '12,345', '1,2,3', '-4', '1e3', '99999999']) assert.equal(parseMontant(v), null, v);
});
test('affiche en euros au format français', () => {
  assert.equal(espaces(formatEuros(123450)), '1 234,50 €');
  assert.equal(espaces(formatEuros(-500)), '-5,00 €');
});
test('nombre pour tableur : virgule, sans séparateur de milliers', () => {
  assert.equal(formatNombre(123450), '1234,50');
  assert.equal(formatNombre(5), '0,05');
});
