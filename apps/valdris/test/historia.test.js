import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REGIONES } from '../js/datos.js';
import { crearPartida, intentarRefinar } from '../js/estado.js';
import { CAPITULOS, capituloActual, registrarEventoHistoria, reclamarContrato, reclamarCofreDiario } from '../js/historia.js';

test('los 16 capítulos de historia progresan y desbloquean las 5 regiones', () => {
  assert.equal(CAPITULOS.length, 16);
  const p = crearPartida({ tribu: 'myrell', clase: 'arcanista' });
  p.oro = 5000;
  p.materiales.piedrasForja = 50;

  assert.equal(capituloActual(p).id, 'c1');
  registrarEventoHistoria(p, { tipo: 'hablar' });
  assert.equal(capituloActual(p).id, 'c2');

  registrarEventoHistoria(p, { tipo: 'matar', region: 'llanura', cantidad: 4 });
  assert.equal(capituloActual(p).id, 'c3');

  // Sin refino +1 el jefe no cierra c3
  registrarEventoHistoria(p, { tipo: 'jefe', jefeTipo: 'carnero' });
  assert.equal(capituloActual(p).id, 'c3');

  intentarRefinar(p, 'arma', { rng: () => 0.01 });
  registrarEventoHistoria(p, { tipo: 'jefe', jefeTipo: 'carnero' });
  assert.ok(p.regionesDesbloqueadas.includes('bosque'));
  assert.equal(capituloActual(p).id, 'c4');

  // Avanza hasta c16
  p.regionActual = 'bosque';
  registrarEventoHistoria(p, { tipo: 'visitar', region: 'bosque' });
  registrarEventoHistoria(p, { tipo: 'matar', region: 'bosque', cantidad: 5 });
  registrarEventoHistoria(p, { tipo: 'jefe', jefeTipo: 'oso' });
  p.regionActual = 'cumbres';
  registrarEventoHistoria(p, { tipo: 'visitar', region: 'cumbres' });
  registrarEventoHistoria(p, { tipo: 'matar', region: 'cumbres', cantidad: 6 });
  // Cumplimos c9 con refino +5
  while (p.equipo.arma.refinado < 5) intentarRefinar(p, 'arma', { rng: () => 0.01 });
  registrarEventoHistoria(p, { tipo: 'forja' });
  registrarEventoHistoria(p, { tipo: 'jefe', jefeTipo: 'tortuga_rino' });
  p.regionActual = 'cripta';
  registrarEventoHistoria(p, { tipo: 'visitar', region: 'cripta' });
  registrarEventoHistoria(p, { tipo: 'matar', region: 'cripta', cantidad: 6 });
  registrarEventoHistoria(p, { tipo: 'jefe', jefeTipo: 'titan' });
  p.regionActual = 'abismo';
  registrarEventoHistoria(p, { tipo: 'visitar', region: 'abismo' });
  registrarEventoHistoria(p, { tipo: 'matar', region: 'abismo', cantidad: 5 });
  const fin = registrarEventoHistoria(p, { tipo: 'jefe', jefeTipo: 'dragon' });
  assert.equal(p.historia.completada, true);
  assert.equal(p.historia.victoria, true);
  assert.ok(fin.completados.length >= 1);
  assert.equal(p.regionesDesbloqueadas.length, 5);
});

test('contratos regionales y cofre diario con racha', () => {
  const p = crearPartida();
  registrarEventoHistoria(p, { tipo: 'matar', region: 'llanura', cantidad: 5 });
  const c = reclamarContrato(p, 'llanura');
  assert.equal(c.ok, true);
  assert.equal(reclamarContrato(p, 'llanura').ok, false);

  const d1 = reclamarCofreDiario(p, '2026-12-19');
  assert.equal(d1.ok, true);
  assert.equal(d1.racha, 1);
  assert.equal(reclamarCofreDiario(p, '2026-12-19').ok, false);
  const d2 = reclamarCofreDiario(p, '2026-12-20');
  assert.equal(d2.ok, true);
  assert.equal(d2.racha, 2);
});

test('los 5 blueprints regionales existen, parsean y tienen POIs y cámaras requeridas', () => {
  assert.equal(REGIONES.length, 5);
  for (const r of REGIONES) {
    const file = path.resolve('apps/valdris/mundos', r.blueprint);
    assert.ok(fs.existsSync(file), `Falta blueprint: ${r.blueprint}`);
    const bp = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(bp.size, 512);
    assert.ok(Array.isArray(bp.pois) && bp.pois.length >= 8);
    assert.ok(Array.isArray(bp.paths) && bp.paths.length >= 2);
    assert.ok(bp.cameras && bp.cameras.hero && bp.cameras.aerial && bp.cameras.walk_start);
    const ids = new Set(bp.pois.map(p => p.id));
    assert.ok(ids.has('inicio'), `${r.id} sin POI inicio`);
    assert.ok(ids.has(r.hoguera), `${r.id} sin hoguera ${r.hoguera}`);
    assert.ok(ids.has(r.altarGrieta), `${r.id} sin altarGrieta ${r.altarGrieta}`);
    if (r.portalSig) assert.ok(ids.has(r.portalSig.poi), `${r.id} sin portalSig`);
    if (r.portalAnt) assert.ok(ids.has(r.portalAnt.poi), `${r.id} sin portalAnt`);
  }
});
