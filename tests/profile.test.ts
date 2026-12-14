// Side profile of the roof (ADR-13): C1 at every junction, single apex at exactly yRoof, apex in the dossier band
// unless the windshield header is already past it, rear fall ordered by body style.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cabinTopAt, roofFilletRadii } from '../src/generators/ground/car/sections';
import { computeCarLayout, type CarLayout } from '../src/model/families/ground/car';
import { roofApexZ, roofProfilePoint } from '../src/model/families/ground/car/profile';
import { PRESETS, recipeWith } from './helpers';

const STYLES = ['hatch', 'sedan', 'wagon', 'suv', 'pickup'] as const;
const REARS = ['upright', 'sloped', 'kammback'] as const;

const layouts: readonly { readonly name: string; readonly layout: CarLayout }[] = [
  ...PRESETS.map((preset) => ({ name: preset.id, layout: computeCarLayout(recipeWith(preset.parameters).parameters) })),
  ...STYLES.flatMap((bodyStyle) =>
    REARS.map((rearShape) => ({
      name: `${bodyStyle}.${rearShape}`,
      layout: computeCarLayout(recipeWith({ 'car.bodyStyle': bodyStyle, 'car.rearShape': rearShape }).parameters),
    })),
  ),
];

const slope = (layout: CarLayout, z: number, side: -1 | 1): number => {
  const h = 1e-6;
  return side > 0 ? (cabinTopAt(layout, z + h) - cabinTopAt(layout, z)) / h : (cabinTopAt(layout, z) - cabinTopAt(layout, z - h)) / h;
};

describe('roof side profile (ADR-13)', () => {
  it('is C1: left and right slopes agree at the apex and at both ends of each header fillet', () => {
    for (const { name, layout } of layouts) {
      const { front, rear } = roofFilletRadii(layout);
      const junctions = [layout.zRoofApex, layout.zRoofFront - front, layout.zRoofFront + front, layout.zRoofRear - rear, layout.zRoofRear + rear];
      for (const z of junctions) {
        const jump = Math.abs(slope(layout, z, 1) - slope(layout, z, -1));
        assert.ok(jump < 2e-3, `${name}: quina no perfil do teto em z ${z.toFixed(3)} (salto de inclinação ${jump.toFixed(4)})`);
      }
    }
  });

  it('peaks once, at exactly yRoof on the apex, rising from the rear header and falling to the windshield', () => {
    for (const { name, layout } of layouts) {
      assert.ok(Math.abs(cabinTopAt(layout, layout.zRoofApex) - layout.yRoof) < 1e-9, `${name}: o ápice não está em yRoof`);
      let previous = -Infinity;
      for (let z = layout.zRoofRear; z <= layout.zRoofFront; z += 0.004) {
        const y = cabinTopAt(layout, z);
        assert.ok(y <= layout.yRoof + 1e-9, `${name}: teto acima de yRoof em z ${z.toFixed(3)}`);
        // Pairs straddling the apex are skipped: the peak lies between them.
        if (z <= layout.zRoofApex) assert.ok(y >= previous - 1e-9, `${name}: teto desce antes do ápice em z ${z.toFixed(3)}`);
        else if (z - 0.004 >= layout.zRoofApex) assert.ok(y <= previous + 1e-9, `${name}: teto sobe depois do ápice em z ${z.toFixed(3)}`);
        previous = y;
      }
    }
  });

  it('puts the apex in the dossier band, or right behind the windshield header when the header is already past it', () => {
    for (const { name, layout } of layouts) {
      const length = layout.zNose - layout.zTail;
      const apexX = (layout.zNose - layout.zRoofApex) / length;
      const headerX = (layout.zNose - layout.zRoofFront) / length;
      const band = roofProfilePoint(layout.bodyStyle, layout.rearShape, layout.era).apexFraction;
      const roof = layout.zRoofFront - layout.zRoofRear;
      const reach = Math.max(0.12 * roof, Math.min(0.25 * roof, 0.15)) / length;
      if (headerX < band) assert.ok(Math.abs(apexX - band) < 0.04 || apexX <= headerX + reach + 1e-9, `${name}: ápice a ${(apexX * 100).toFixed(0)}% (faixa ${(band * 100).toFixed(0)}%)`);
      else assert.ok(apexX <= headerX + reach + 1e-9, `${name}: ápice a ${(apexX * 100).toFixed(0)}%, longe do topo do para-brisa (${(headerX * 100).toFixed(0)}%)`);
    }
  });

  it('falls further to the rear on a sloped hatch than on an upright one or a wagon', () => {
    const fall = (bodyStyle: string, rearShape: string): number => {
      const layout = computeCarLayout(recipeWith({ 'car.bodyStyle': bodyStyle, 'car.rearShape': rearShape }).parameters);
      return layout.yRoof - cabinTopAt(layout, layout.zRoofRear);
    };
    assert.ok(fall('hatch', 'sloped') > fall('hatch', 'upright') + 0.01);
    assert.ok(fall('hatch', 'sloped') > fall('wagon', 'upright') + 0.01);
  });

  it('roofApexZ clamps the target between the header and the rear fillets', () => {
    const span = { zNose: 2, zTail: -2, zRoofFront: 0.4, zRoofRear: -1.4 };
    assert.equal(roofApexZ(span, { apexFraction: 0.6, rearDropRatio: 0 }), 2 - 0.6 * 4);
    assert.ok(Math.abs(roofApexZ(span, { apexFraction: 0.3, rearDropRatio: 0 }) - (0.4 - 0.216)) < 1e-12, 'header too far back: apex 12 % of the roof behind it');
    assert.ok(Math.abs(roofApexZ(span, { apexFraction: 0.95, rearDropRatio: 0 }) - (-1.4 + 0.63)) < 1e-12, 'never inside the rear 35 %');
  });
});
