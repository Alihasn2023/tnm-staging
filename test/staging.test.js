// اختبارات القواعد الطبية. الجداول المتوقعة هنا مكتوبة يدوياً من جداول AJCC 8th
// وليست مشتقة من الكود، لتكشف أي خطأ في staging.js.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { CANCERS } = require('../src/staging.js');

// يفحص كل خلية في جدول T × N عند M0. القيمة '-' تعني تركيبة غير قابلة للتصنيف.
function grid(key, cols, rows) {
  const c = CANCERS[key];
  assert.deepEqual(c.N.map((n) => n[0]), cols, `${key}: N columns changed`);
  assert.deepEqual(c.T.map((t) => t[0]), Object.keys(rows), `${key}: T rows changed`);
  for (const [t, expected] of Object.entries(rows)) {
    cols.forEach((n, i) => {
      const got = c.stage(t, n, 'M0')[0] ?? '-';
      assert.equal(got, expected[i], `${key} ${t} ${n} M0`);
    });
  }
}

test('breast — anatomic stage, AJCC 8th', () => {
  grid('breast', ['N0', 'N1mi', 'N1', 'N2', 'N3'], {
    T0:   ['-',   'IB', 'IIA', 'IIIA', 'IIIC'],
    Tis:  ['0',   '-',  '-',   '-',    '-'],
    T1mi: ['IA',  'IB', 'IIA', 'IIIA', 'IIIC'],
    T1:   ['IA',  'IB', 'IIA', 'IIIA', 'IIIC'],
    T2:   ['IIA', 'IIB', 'IIB', 'IIIA', 'IIIC'],
    T3:   ['IIB', 'IIIA', 'IIIA', 'IIIA', 'IIIC'],
    T4:   ['IIIB', 'IIIB', 'IIIB', 'IIIB', 'IIIC']
  });
  for (const t of ['T0', 'T1', 'T4']) assert.equal(CANCERS.breast.stage(t, 'N3', 'M1')[0], 'IV');
});

test('colorectal — AJCC 8th', () => {
  grid('crc', ['N0', 'N1a', 'N1b', 'N1c', 'N2a', 'N2b'], {
    Tis: ['0',    '-',    '-',    '-',    '-',    '-'],
    T1:  ['I',    'IIIA', 'IIIA', 'IIIA', 'IIIA', 'IIIB'],
    T2:  ['I',    'IIIA', 'IIIA', 'IIIA', 'IIIB', 'IIIB'],
    T3:  ['IIA',  'IIIB', 'IIIB', 'IIIB', 'IIIB', 'IIIC'],
    T4a: ['IIB',  'IIIB', 'IIIB', 'IIIB', 'IIIC', 'IIIC'],
    T4b: ['IIC',  'IIIC', 'IIIC', 'IIIC', 'IIIC', 'IIIC']
  });
  assert.equal(CANCERS.crc.stage('T1', 'N0', 'M1a')[0], 'IVA');
  assert.equal(CANCERS.crc.stage('T1', 'N0', 'M1b')[0], 'IVB');
  assert.equal(CANCERS.crc.stage('T1', 'N0', 'M1c')[0], 'IVC');
});

test('lung — AJCC 8th (kept for older cases)', () => {
  grid('lung8', ['N0', 'N1', 'N2', 'N3'], {
    Tis:  ['0',    '-',    '-',    '-'],
    T1mi: ['IA1',  'IIB',  'IIIA', 'IIIB'],
    T1a:  ['IA1',  'IIB',  'IIIA', 'IIIB'],
    T1b:  ['IA2',  'IIB',  'IIIA', 'IIIB'],
    T1c:  ['IA3',  'IIB',  'IIIA', 'IIIB'],
    T2a:  ['IB',   'IIB',  'IIIB', 'IIIB'],
    T2b:  ['IIA',  'IIB',  'IIIB', 'IIIB'],
    T3:   ['IIB',  'IIIA', 'IIIB', 'IIIC'],
    T4:   ['IIIA', 'IIIA', 'IIIB', 'IIIC']
  });
  assert.equal(CANCERS.lung8.stage('T1a', 'N0', 'M1a')[0], 'IVA');
  assert.equal(CANCERS.lung8.stage('T1a', 'N0', 'M1b')[0], 'IVA');
  assert.equal(CANCERS.lung8.stage('T1a', 'N0', 'M1c')[0], 'IVB');
});

// من جدول IASLC للطبعة التاسعة (Rami-Porta 2024) الذي أرسله المستخدم.
// Tis و T1mi ليسا في الصورة: N0 فقط، كما في الطبعة الثامنة؛ مع N+ تعامل T1mi كـ T1.
test('lung — AJCC Version 9', () => {
  grid('lung', ['N0', 'N1', 'N2a', 'N2b', 'N3'], {
    Tis:  ['0',    '-',    '-',    '-',    '-'],
    T1mi: ['IA1',  'IIA',  'IIB',  'IIIA', 'IIIB'],
    T1a:  ['IA1',  'IIA',  'IIB',  'IIIA', 'IIIB'],
    T1b:  ['IA2',  'IIA',  'IIB',  'IIIA', 'IIIB'],
    T1c:  ['IA3',  'IIA',  'IIB',  'IIIA', 'IIIB'],
    T2a:  ['IB',   'IIB',  'IIIA', 'IIIB', 'IIIB'],
    T2b:  ['IIA',  'IIB',  'IIIA', 'IIIB', 'IIIB'],
    T3:   ['IIB',  'IIIA', 'IIIA', 'IIIB', 'IIIC'],
    T4:   ['IIIA', 'IIIA', 'IIIB', 'IIIB', 'IIIC']
  });
  for (const n of ['N0', 'N1', 'N2a', 'N2b', 'N3']) {
    assert.equal(CANCERS.lung.stage('T4', n, 'M1a')[0], 'IVA');
    assert.equal(CANCERS.lung.stage('T4', n, 'M1b')[0], 'IVA');
    assert.equal(CANCERS.lung.stage('T1a', n, 'M1c1')[0], 'IVB');
    assert.equal(CANCERS.lung.stage('T1a', n, 'M1c2')[0], 'IVB');
  }
});

test('prostate — AJCC 8th', () => {
  const s = (t, n, m, psa, gg) => CANCERS.prostate.stage(t, n, m, { psa, gg })[0];
  const cases = [
    ['T1', 'N0', 'M0', 5, 1, 'I'], ['T2a', 'N0', 'M0', 9.9, 1, 'I'], ['pT2', 'N0', 'M0', 9, 1, 'I'],
    ['T1', 'N0', 'M0', 10, 1, 'IIA'], ['T2a', 'N0', 'M0', 19.9, 1, 'IIA'],
    ['T2b', 'N0', 'M0', 5, 1, 'IIA'], ['T2c', 'N0', 'M0', 15, 1, 'IIA'], ['pT2', 'N0', 'M0', 15, 1, 'IIA'],
    ['T1', 'N0', 'M0', 5, 2, 'IIB'], ['T2c', 'N0', 'M0', 19, 2, 'IIB'],
    ['T1', 'N0', 'M0', 5, 3, 'IIC'], ['T2b', 'N0', 'M0', 15, 4, 'IIC'],
    ['T1', 'N0', 'M0', 20, 1, 'IIIA'], ['T2c', 'N0', 'M0', 50, 4, 'IIIA'],
    ['T3a', 'N0', 'M0', 5, 1, 'IIIB'], ['T3b', 'N0', 'M0', 50, 4, 'IIIB'], ['T4', 'N0', 'M0', 3, 2, 'IIIB'],
    ['T1', 'N0', 'M0', 3, 5, 'IIIC'], ['T4', 'N0', 'M0', 80, 5, 'IIIC'],
    ['T1', 'N1', 'M0', 3, 1, 'IVA'], ['T4', 'N1', 'M0', 80, 5, 'IVA'],
    ['T1', 'N0', 'M1a', 3, 1, 'IVB'], ['T1', 'N1', 'M1b', 3, 1, 'IVB'], ['T3a', 'N0', 'M1c', 3, 1, 'IVB']
  ];
  for (const [t, n, m, psa, gg, want] of cases) assert.equal(s(t, n, m, psa, gg), want, `${t} ${n} ${m} PSA ${psa} GG${gg}`);
  assert.equal(s('T1', 'N0', 'M0', null, 1), null, 'missing PSA must not guess');
});

test('every cancer carries edition, references and review date', () => {
  for (const [k, c] of Object.entries(CANCERS)) {
    assert.ok(c.edition && c.refs.length && /^\d{4}-\d{2}-\d{2}$/.test(c.reviewed), k);
  }
});
