import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REGIONES, HABILIDADES, INTRO_COMBATE } from '../js/datos.js';
import { crearPartida, intentarRefinar } from '../js/estado.js';
import {
  CAPITULOS, ESCENAS_PROLOGO, ESCENA_VICTORIA,
  capituloActual, registrarEventoHistoria, reclamarContrato, reclamarCofreDiario
} from '../js/historia.js';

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
    assert.ok(bp.atmosphere.ambientLight >= 0.28 && bp.atmosphere.ambientLight <= 0.40, `${r.id} ambientLight fuera de 30-35%: ${bp.atmosphere.ambientLight}`);
    if (r.id === 'llanura') {
      assert.ok(bp.paths.every(p => p.style !== 'adoquin'), 'llanura no debe usar caminos adoquin');
      const villa = bp.pois.find(p => p.id === 'villa_valdris');
      assert.equal(villa?.props?.cfg?.streetTexture, 't07', 'villa_valdris debe usar streetTexture t07');
    }
    if (r.portalSig) assert.ok(ids.has(r.portalSig.poi), `${r.id} sin portalSig`);
    if (r.portalAnt) assert.ok(ids.has(r.portalAnt.poi), `${r.id} sin portalAnt`);
  }
  assert.ok(fs.existsSync(path.resolve('apps/valdris/modelos/paladin_real.glb')), 'Falta paladin_real.glb');
});

test('todas las ilustraciones WebP de historia, regiones, habilidades y combate existen y son válidas', () => {
  const dir = path.resolve('apps/valdris/assets/ilustraciones');
  const refs = new Set();
  for (const s of ESCENAS_PROLOGO) { assert.ok(s.ilustracion); refs.add(s.ilustracion); }
  for (const s of ESCENA_VICTORIA) { assert.ok(s.ilustracion); refs.add(s.ilustracion); }
  for (const c of CAPITULOS) { assert.ok(c.ilustracion, `Capítulo ${c.id} sin ilustración`); refs.add(c.ilustracion); }
  for (const r of REGIONES) { assert.ok(r.ilustracion && r.introTexto, `Región ${r.id} incompleta`); refs.add(r.ilustracion); }
  for (const h of Object.values(HABILIDADES)) {
    assert.ok(h.ilustracion && h.demoTipo && h.tactica, `Habilidad ${h.id} incompleta`);
    refs.add(h.ilustracion);
  }
  for (const m of INTRO_COMBATE) {
    assert.ok(m.ilustracion && m.demoTipo && m.tactica, `Intro combate ${m.id} incompleta`);
    refs.add(m.ilustracion);
  }
  assert.ok(refs.size >= 10, `Se esperaban >=10 ilustraciones referenciadas, hay ${refs.size}`);

  for (const file of refs) {
    const full = path.join(dir, file);
    assert.ok(fs.existsSync(full), `Falta ilustración: ${file}`);
    const buf = fs.readFileSync(full);
    assert.ok(buf.length > 1000 && buf.length < 500 * 1024, `Tamaño inesperado en ${file}: ${buf.length}`);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `${file} no tiene cabecera RIFF`);
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', `${file} no tiene cabecera WEBP`);
  }
});
