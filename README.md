# Valdris: Crónicas del Abismo

Action-RPG 3D estilo **Valdris**, construido sobre el motor e interfaz de **[Mundos-2.0](https://github.com/narcimarquez-eng/Mundos-2.0)**, inspirado en la progresión, historia y caza automática de **[Creador-de-mundos-Rpg](https://github.com/narcimarquez-eng/Creador-de-mundos-Rpg)** y poblado con enemigos, jefes, héroes, aldeanos y puestos animados de **[salon-3d-mejoras](https://github.com/narcimarquez-eng/salon-3d-mejoras)**.

## Características principales

- **2 Tribus y 4 Clases jugables (3D animados)**:
  - **Tarkanos** (+8 % ataque, +10 vida) y **Myrell** (+8 % daño habilidades, +12 maná, +4 % crítico).
  - **Templario** (`caballero.glb`), **Lancero** (`soldado.glb`), **Arcanista** (`elfo_mago.glb`, ataques básicos a distancia) y **Campeón León** (`guerrero_leon.glb`).
- **5 Regiones conectadas (Blueprints editables de Mundos 2.0)**:
  1. **Llanura de Ceniza y Villa de Valdris** (Nv 1–4) — Lobos de Ceniza, Lobos Brasas, jefe **Ariete del Páramo**.
  2. **Bosque Umbrío y Marisma de Óxido** (Nv 5–9) — Saqueadores y Arqueros Orcos, Fauces del Pantano, jefe **Ursa de la Marisma**.
  3. **Cumbres de la Arpía y Bastión Caído** (Nv 10–14) — Chamanes de la Ventisca, Sabuesos Acorazados, Cazadores Astrales, jefe **Baluarte de Granito**.
  4. **Cripta de los Reyes y Mar de Cristal** (Nv 15–17) — Centinelas y Arqueros Reales Caídos, jefe **Titán de los Reyes**.
  5. **Grieta de Kroth — El Abismo** (Nv 18–20) — Guardianes del Abismo y jefe final **Kroth, Devorador del Abismo** (`dragon.glb`, con Fase 2 de Escudo Abisal y 3 Cristales de Enlace).
- **Combate Action-RPG en tiempo real**:
  - **Cadena de Combo** hasta **+40 % de daño** alternando habilidades y ataques.
  - **Golpes Devastadores Anunciados (`⚠️ ¡DEFIENDE!`)**: defiende con Clic Derecho para lograr **Parada Perfecta** (0 daño, aturde 2.2 s y habilita **Contraataque ×2.5**).
  - **Caza automática opcional (`K`)**: busca enemigos, usa habilidades y bebe pociones automáticamente.
- **Sistemas estilo Valdris**:
  - **Campaña de 16 capítulos**, contratos regionales y cofre diario con racha.
  - **Forja +0 → +20** con probabilidad exacta, amuleto protector (+11..+20) y **brillo visual progresivo en el arma** (`+7` ámbar, `+11` cian, `+15` fuego del alba).
  - **Gemas** (Rubí, Esmeralda, Zafiro, Topacio) con engaste y fusión 3 → 1.
  - **Alas de Grieta 3D** (3 grados forjables con Fragmentos de Grieta obtenidos en las **Grietas de Kroth**).
  - **Linterna cálida dinámica** adaptada a cada región y controles táctiles para móvil.

## Controles

| Tecla / Control | Acción |
|---|---|
| `WASD` / Flechas | Moverse (`Shift` correr, `Alt` esquivar, `Espacio` saltar) |
| Clic Izq. | Ataque / Combo (refleja proyectiles cercanos) |
| Clic Der. | Defender / Parada Perfecta ante golpe anunciado |
| `Q` `E` `Z` `V` | Habilidades activas (`E` también interactúa cerca de NPC/portal/cofre/hoguera/grieta) |
| `1` / `2` | Poción de Vida / Poción de Maná |
| `K` | Activar / detener Caza Automática |
| `P` / `G` / `C` / `M` | Héroe / Forja y Tienda / Crónica / Mapa del Reino |
| `F` | Alternar 1.ª / 3.ª persona |
| `Esc` | Pausa, guardado y exportación `.valdris.json` |

## Cómo ejecutar en local

```bash
npm install
npm run dev
# Abre http://localhost:3000/ (portada) o http://localhost:3000/apps/valdris/ (juego directo)
```

## Pruebas

```bash
npm test
```

## Créditos

- **[Creador-de-mundos-Rpg](https://github.com/narcimarquez-eng/Creador-de-mundos-Rpg)**: diseño de historia, atributos, niveles y caza automática.
- **[Mundos-2.0](https://github.com/narcimarquez-eng/Mundos-2.0)**: motor 3D Three.js, runtime, interfaz, editor, pueblos y formato Blueprint.
- **[salon-3d-mejoras](https://github.com/narcimarquez-eng/salon-3d-mejoras)**: los 15 enemigos y jefes animados, héroe Guerrero León, NPCs y puestos de villa.
