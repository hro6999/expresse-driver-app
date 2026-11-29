import test from 'node:test';
import assert from 'node:assert/strict';
import { reporter, trier } from '../js/calculs/taches.js';

const t = (jour, extra = {}) => ({ id: jour + (extra.texte ?? ''), jour, type: 'tache', heure: '', texte: '', faite: false, ...extra });

test('les tâches non faites passent à aujourd’hui, même après plusieurs jours', () => {
  const change = reporter([t('2026-12-28'), t('2027-01-01', { faite: true }), t('2027-01-02'), t('2027-01-09')], '2027-01-02');
  assert.equal(change.length, 1);
  assert.equal(change[0].jour, '2027-01-02');
  assert.equal(change[0].reporteeDe, '2026-12-28');
});
test('la date d’origine est conservée aux reports suivants', () => {
  const [a] = reporter([t('2026-12-28')], '2026-12-29');
  const [b] = reporter([a], '2026-12-30');
  assert.equal(b.reporteeDe, '2026-12-28');
});
test('tri : à faire d’abord, rendez-vous par heure', () => {
  const l = trier([t('x', { texte: 'faite', faite: true }), t('x', { texte: 'sans' }), t('x', { texte: 'soir', heure: '18:00' }), t('x', { texte: 'matin', heure: '08:00' })]);
  assert.deepEqual(l.map(x => x.texte), ['matin', 'soir', 'sans', 'faite']);
});
