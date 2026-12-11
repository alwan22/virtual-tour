export const exterior = {
    panorama_D231ED8B_C350_6ABB_41E2_5BD236FEE108: [1008, 281, 78],
    panorama_D3A46579_C330_7A67_41E3_32A506968BD8: [963, 271, 5],
    panorama_D00CF0D2_C351_FAA5_41C4_B4B394FEA783: [967, 416, -21],
    panorama_D0CF9223_C330_B9EB_41D3_04C0498C7725: [815, 423, -23],
    panorama_D73F4122_C3F0_7BE5_41E1_C8423B04CA07: [822, 544, 23],
    // Koreksi orientasi Boulevard B sebesar 180 derajat.
    panorama_D61FF245_C370_59AF_41E4_4F9B77D44204: [976, 553, 177],
    panorama_C9A24A47_C47C_FDEC_41DA_811C8EC63CE9: [532, 721, 97],
    panorama_B7BC5E8D_BA9C_1D50_41E0_5356BE539A67: [535, 874, 147],
    panorama_B6828E17_BB50_D2CB_41C1_F4AC0CC32FB8: [370, 888, -176],
    panorama_B67EE91C_BB51_7EFE_41C1_9656F25D7F9D: [711, 858, 72],
    panorama_B50680D9_BB50_EF46_41D7_C4DFCC6CE678: [443, 725, 122],
    panorama_B69AA859_BB50_BF47_41E5_0EF6B7537875: [704, 711, -4],
    panorama_D410B54F_C373_DBBB_41E0_65D6E2677004: [828, 701, -2],
    // Panorama ini diputar 180° dibandingkan gambar referensi.
    panorama_D5607026_C493_2DAC_41CF_282947461FEE: [650, 550, 101],
    panorama_D17C6699_C4EF_5564_41E6_3541207B1453: [355, 730, 152],
    panorama_D218CCB6_C4AD_36AC_41D1_1361951BE8E8: [990, 689, 82]
  };
  // Denah kawasan menunjukkan jejak Clubhouse, termasuk Mini Market.
export const clubhouse = [849, 753];
export const rumahKos = [967, 416];
export const clubhouseEntrance = 'panorama_BDD65E1F_BD84_904B_41E5_40DCFD139045';
  // Geser tombol yang berdekatan agar mudah disentuh. Garis tetap menunjuk ke posisi denah.
export const pinOffsets = {
    panorama_D231ED8B_C350_6ABB_41E2_5BD236FEE108: [65, 0],
    panorama_D3A46579_C330_7A67_41E3_32A506968BD8: [-45, 0],
    panorama_C9A24A47_C47C_FDEC_41DA_811C8EC63CE9: [30, 0],
    panorama_D410B54F_C373_DBBB_41E0_65D6E2677004: [0, -30],
    panorama_D17C6699_C4EF_5564_41E6_3541207B1453: [-35, 0],
    panorama_BDD65E1F_BD84_904B_41E5_40DCFD139045: [0, 82]
  };

export const mapBounds = { x: 165, y: 205, width: 945, height: 760 };
export function markerPosition(scene) {
  return scene.group === 'interior' ? clubhouse : scene.group === 'interior-kos' ? rumahKos : exterior[scene.id];
}
export function destinationPins(scenes) {
  return scenes.flatMap(scene => {
    const point = scene.id === clubhouseEntrance ? clubhouse : exterior[scene.id];
    if (!point) return [];
    const offset = pinOffsets[scene.id] || [0, 0];
    const x = point[0] + offset[0], y = point[1] + offset[1];
    return [{ scene, x, y, from: point, offset,
      left: (x - mapBounds.x) / mapBounds.width * 100,
      top: (y - mapBounds.y) / mapBounds.height * 100 }];
  });
}
export function unwrapHeading(yaw, correction, previous = null) {
  const angle = Math.round(yaw + correction);
  return previous == null ? angle : previous + (((angle - previous) % 360 + 540) % 360 - 180);
}
export function readLiveMap(engine, previous = null, expanded = false) {
  const bridge = engine.AtlasTourBridge;
  const view = bridge?.getPanoramaView();
  if (!view) return previous;
  const scenes = bridge.getScenes();
  const scene = scenes.find(item => item.id === view.id);
  if (!scene) return previous;
  const position = markerPosition(scene);
  const sameScene = previous?.scene.id === scene.id;
  const hasHeading = Boolean(position && Number.isFinite(position[2]) && Number.isFinite(view.yaw));
  const heading = expanded && hasHeading ? unwrapHeading(view.yaw, position[2], sameScene ? previous.heading : null)
    : sameScene ? previous.heading : null;
  return { scene, scenes, position, heading, hasHeading };
}
export function subscribeLiveMap(engine, onChange, expanded = false, initial = null) {
  let previous = initial;
  function sync() {
    if (engine.document.hidden) return;
    const next = readLiveMap(engine, previous, expanded);
    if (!next || (previous && next.scene === previous.scene && next.scenes === previous.scenes && next.heading === previous.heading && next.hasHeading === previous.hasHeading)) return;
    previous = next;
    onChange(next);
  }
  const events = ['atlas-tour:manifest-ready', 'atlas-tour:ready', 'hashchange'];
  events.forEach(event => engine.addEventListener(event, sync));
  engine.document.addEventListener('visibilitychange', sync);
  const timer = engine.setInterval(sync, 80);
  sync();
  return () => {
    events.forEach(event => engine.removeEventListener(event, sync));
    engine.document.removeEventListener('visibilitychange', sync);
    engine.clearInterval(timer);
  };
}
