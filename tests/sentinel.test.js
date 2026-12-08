import test from 'node:test';
import assert from 'node:assert/strict';
import { AegisSentinelEngine } from '../src/engine/sentinelEngine.js';

test('AegisSentinelEngine detects high threat in trial room', () => {
  const engine = new AegisSentinelEngine();
  const res = engine.analyzeEnvironment({
    environment: 'trial_room',
    rf: 80,
    em: 75,
    ir: 70,
    thermal: 65,
    proximity: 80
  });
  assert.equal(res.status, 'CRITICAL_THREAT');
  assert.ok(res.threatScore >= 70);
});

test('AegisSentinelEngine returns ROOM_CLEAR for safe readings', () => {
  const engine = new AegisSentinelEngine();
  const res = engine.analyzeEnvironment({
    environment: 'office',
    rf: 5,
    em: 5,
    ir: 0,
    thermal: 10,
    proximity: 0
  });
  assert.equal(res.status, 'ROOM_CLEAR');
  assert.equal(res.vibrationIntensity, 0);
});
