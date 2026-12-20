import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  TRIBUS, CLASES, infoRefinado, brilloPorRefinado, ALAS
} from '../js/datos.js';
import {
  crearPartida, calcularStats, ganarXP, xpParaNivel,
  gastarPuntoAtributo, crearEstadoCombo, registrarCombo,
  calcularDanoHeroe, calcularDanoRecibido, intentarRefinar,
  engastarGema, quitarGema, fusionarGemas, forjarAlas,
  comprarTienda, generarBotin, venderObjeto, equiparObjeto,
  aplicarMuerte, serializarPartida, deserializarPartida, nuevoId
} from '../js/estado.js';

test('creación de personaje para las 2 tribus × 4 clases', () => {
  for (const t of Object.keys(TRIBUS)) {
    for (const c of Object.keys(CLASES)) {
      const p = crearPartida({ nombre: 'Heroe', tribu: t, clase: c });
      const st = calcularStats(p);
      assert.ok(st.vidaMax > 80);
      assert.ok(st.ataque > 15);
      assert.equal(p.regionActual, 'llanura');
      assert.equal(p.equipo.arma.refinado, 0);
    }
  }
});

test('subida de nivel, atributos y penalización de muerte', () => {
  const p = crearPartida({ tribu: 'tarkanos', clase: 'templario' });
  const r = ganarXP(p, xpParaNivel(1) + xpParaNivel(2));
  assert.equal(r.subidos, 2);
  assert.equal(p.nivel, 3);
  assert.ok(p.puntosAttr >= 8);
  assert.ok(p.puntosHab >= 2);
  assert.equal(gastarPuntoAtributo(p, 'fuerza'), true);
  assert.equal(p.atributos.fuerza, 1);

  p.xp = 100;
  const perd = aplicarMuerte(p);
  assert.equal(perd, 5);
  assert.equal(p.xp, 95);
});

test('cadena de combo hasta +40 % y parada perfecta con contraataque ×2.5', () => {
  const combo = crearEstadoCombo();
  assert.equal(registrarCombo(combo, 'a', 1), 1.0);
  assert.equal(registrarCombo(combo, 'b', 2), 1.1);
  assert.equal(registrarCombo(combo, 'c', 3), 1.2);
  assert.equal(registrarCombo(combo, 'd', 4), 1.3);
  assert.equal(registrarCombo(combo, 'e', 5), 1.4);
  assert.equal(registrarCombo(combo, 'f', 6), 1.4);

  const p = crearPartida({ clase: 'templario' });
  const st = calcularStats(p);
  const parry = calcularDanoRecibido(st, 100, { defendiendo: true, parryPerfecto: true });
  assert.equal(parry.dano, 0);
  assert.equal(parry.parryPerfecto, true);
  const bloq = calcularDanoRecibido(st, 100, { defendiendo: true, parryPerfecto: false });
  const norm = calcularDanoRecibido(st, 100, { defendiendo: false });
  assert.ok(bloq.dano < norm.dano);

  const dNorm = calcularDanoHeroe(st, 1, { rng: () => 0.5 });
  const dContra = calcularDanoHeroe(st, 1, { contraataque: true, rng: () => 0.5 });
  assert.ok(dContra.dano > dNorm.dano * 3.5);
});

test('forja +0→+20, brillo visual (+7/+11/+15) y amuleto protector', () => {
  assert.equal(brilloPorRefinado(0).grado, 0);
  assert.equal(brilloPorRefinado(7).grado, 1);
  assert.equal(brilloPorRefinado(11).grado, 2);
  assert.equal(brilloPorRefinado(15).grado, 3);
  assert.equal(infoRefinado(20), null);

  const p = crearPartida({ clase: 'templario' });
  p.oro = 50000;
  p.materiales.piedrasForja = 200;
  p.materiales.amuletoForja = 2;

  for (let i = 0; i < 12; i++) {
    const r = intentarRefinar(p, 'arma', { rng: () => 0.01 });
    assert.equal(r.ok, true);
    assert.equal(r.exito, true);
  }
  assert.equal(p.equipo.arma.refinado, 12);

  // Fallo con amuleto protector mantiene +12
  const fProt = intentarRefinar(p, 'arma', { usarAmuleto: true, rng: () => 0.99 });
  assert.equal(fProt.exito, false);
  assert.equal(fProt.bajo, false);
  assert.equal(p.equipo.arma.refinado, 12);
  assert.equal(p.materiales.amuletoForja, 1);

  // Fallo sin amuleto baja a +11
  const fSin = intentarRefinar(p, 'arma', { usarAmuleto: false, rng: () => 0.99 });
  assert.equal(fSin.exito, false);
  assert.equal(fSin.bajo, true);
  assert.equal(p.equipo.arma.refinado, 11);
});

test('gemas: engaste, retirada, fusión 3→1 y alas de grieta', () => {
  const p = crearPartida({ clase: 'arcanista' });
  p.gemas = [
    { id: nuevoId('g'), tipo: 'rubi', grado: 1 },
    { id: nuevoId('g'), tipo: 'rubi', grado: 1 },
    { id: nuevoId('g'), tipo: 'rubi', grado: 1 }
  ];
  const fus = fusionarGemas(p, 'rubi', 1);
  assert.equal(fus.ok, true);
  assert.equal(fus.gema.grado, 2);
  assert.equal(p.gemas.length, 1);

  const eng = engastarGema(p, 'arma', fus.gema.id);
  assert.equal(eng.ok, true);
  assert.equal(p.equipo.arma.gemas.length, 1);
  assert.equal(quitarGema(p, 'arma', 0).ok, true);

  p.materiales.fragmentosGrieta = 50;
  for (let g = 1; g <= 3; g++) {
    const a = forjarAlas(p);
    assert.equal(a.ok, true);
    assert.equal(p.alasGrado, g);
    assert.equal(a.alas.nombre, ALAS[g].nombre);
  }
  assert.equal(forjarAlas(p).ok, false);
});

test('botín, equipar, vender, tienda y persistencia JSON', () => {
  const p = crearPartida({ clase: 'lancero' });
  p.oro = 500;
  assert.equal(comprarTienda(p, 'pocion_vida').ok, true);
  const { pieza } = generarBotin(10, false, true, () => 0.1);
  p.inventario.push(pieza);
  const v = venderObjeto(p, pieza.id);
  assert.equal(v.ok, true);
  assert.ok(v.oro > 0);

  const { pieza: p2 } = generarBotin(8, true, false, () => 0.05);
  p.inventario.push(p2);
  assert.equal(equiparObjeto(p, p2.id).ok, true);
  const rt = deserializarPartida(serializarPartida(p));
  assert.equal(rt.nombre, p.nombre);
  assert.equal(rt.equipo[p2.ranura].id, p2.id);
});

test('todos los archivos GLB referenciados en modelos.js existen y son válidos', () => {
  const modSrc = fs.readFileSync(path.resolve('apps/valdris/js/modelos.js'), 'utf8');
  const matches = [...modSrc.matchAll(/BASE \+ '([^']+\.glb)'/g)].map(m => m[1]);
  assert.ok(matches.length >= 20);
  for (const rel of matches) {
    const full = path.resolve('apps/valdris/modelos', rel);
    assert.ok(fs.existsSync(full), `Falta GLB: ${rel}`);
    const fd = fs.openSync(full, 'r');
    const hdr = Buffer.alloc(4);
    fs.readSync(fd, hdr, 0, 4, 0);
    fs.closeSync(fd);
    assert.equal(hdr.readUInt32LE(0), 0x46546c67, `GLB inválido: ${rel}`);
  }
});
