// Downloads the raw data of the drivable Belo Horizonte slice (a 700 m square centred on Praça Sete) into
// docs/research/pista-bh/: city blocks, curbs, medians, buildings (with LiDAR heights), street lights, traffic
// lights and 1 m contour lines from the city's BHMap WFS (PBH/Prodabel), plus street names, one-way flags and lane
// counts from OpenStreetMap (ODbL). Network only; the generator works offline from these files.
// Usage: npx tsx scripts/fetch-bh-streets.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { AREA } from './bh-geodata';

const OUTPUT_DIRECTORY = 'docs/research/pista-bh';
const PBH_WFS_ENDPOINT = 'https://bhmap.pbh.gov.br/v2/api/idebhgeo/wfs';
// The main Overpass instance refuses this machine; mail.ru answers the same API.
const OVERPASS_MIRRORS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter'];
const RETRY_ROUNDS = 3;
const RETRY_PAUSE_MILLISECONDS = 15_000;
const COORDINATE_DECIMALS = 7; // ≈ 1 cm
// The mail.ru mirror drops requests carrying Node's default agent; a generic name, nothing that identifies the user.
const REQUEST_HEADERS = { 'User-Agent': 'geodata-client' };

/** BHMap layer → the attributes worth keeping (everything else is cadastral bookkeeping). */
const PBH_LAYERS: Readonly<Record<string, readonly string[]>> = {
  QUADRA_CTM: ['ID_QDR'],
  MEIO_FIO_QUADRA: ['ID_MFQ', 'IND_MEIO_FIO'],
  CANTEIRO_CENTRAL: ['ID_CCTRL'],
  EDIFICACAO: ['ID_EDIF', 'ALT_EST_MAXMDE_MINMDT', 'ALT_EST_MODAMDE_MINMDT', 'MEDIA_MDT'],
  POSTE: ['ID_POSTE_ILUMINACAO', 'ILUMINACAO_PUBLICA'],
  SINALIZACAO_SEMAFORICA: [],
  CURVA_NIVEL_SEGMENTADA_1M: ['COTA_CURVA_NIVEL'],
};

const STREETS_QUERY = `[out:json][timeout:120];way["highway"](${AREA.south},${AREA.west},${AREA.north},${AREA.east});out tags geom;`;
const KEPT_STREET_TAGS = ['name', 'highway', 'oneway', 'lanes', 'width', 'junction', 'bridge', 'tunnel', 'layer'];

interface Feature {
  readonly properties: Readonly<Record<string, unknown>>;
  readonly geometry: { readonly type: string; readonly coordinates: unknown };
}

interface OverpassWay {
  readonly id: number;
  readonly tags: Readonly<Record<string, string>>;
  readonly geometry: readonly { readonly lat: number; readonly lon: number }[];
}

function pause(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function roundCoordinates(value: unknown): unknown {
  if (typeof value === 'number') return Number(value.toFixed(COORDINATE_DECIMALS));
  return Array.isArray(value) ? value.map(roundCoordinates) : value;
}

function isFeatureCollection(body: unknown): body is { readonly features: readonly Feature[] } {
  return body !== null && typeof body === 'object' && 'features' in body && Array.isArray(body.features);
}

/** GeoJSON in lon/lat; the WFS bbox in EPSG:4326 URN form is lat/lon, hence the swapped order. */
async function fetchPbhLayer(layer: string, keptProperties: readonly string[]): Promise<object> {
  const query = new URLSearchParams({
    service: 'WFS',
    version: '2.0.0',
    request: 'GetFeature',
    typeNames: `ide_bhgeo:${layer}`,
    outputFormat: 'application/json',
    srsName: 'EPSG:4326',
    count: '20000',
    bbox: `${AREA.south},${AREA.west},${AREA.north},${AREA.east},urn:ogc:def:crs:EPSG::4326`,
  });
  const response = await fetch(`${PBH_WFS_ENDPOINT}?${query}`, { headers: REQUEST_HEADERS });
  const body: unknown = response.ok ? await response.json().catch(() => undefined) : undefined;
  if (!isFeatureCollection(body)) throw new Error(`O WFS da PBH não devolveu a camada ${layer} (HTTP ${response.status}); tente de novo mais tarde.`);
  const features = body.features.map(({ properties, geometry }) => ({
    properties: Object.fromEntries(keptProperties.filter((key) => key in properties).map((key) => [key, properties[key]])),
    type: geometry.type,
    coordinates: roundCoordinates(geometry.coordinates),
  }));
  return { source: `BHMap/IDE-BHGEO (PBH/Prodabel), camada ${layer}`, features };
}

async function queryOverpass(query: string): Promise<readonly OverpassWay[]> {
  for (let round = 0; round < RETRY_ROUNDS; round += 1) {
    for (const mirror of OVERPASS_MIRRORS) {
      const response = await fetch(mirror, { method: 'POST', headers: REQUEST_HEADERS, body: new URLSearchParams({ data: query }) }).catch(() => undefined);
      const body: unknown = response?.ok ? await response.json().catch(() => undefined) : undefined;
      if (body !== null && typeof body === 'object' && 'elements' in body && Array.isArray(body.elements)) return body.elements as readonly OverpassWay[];
    }
    await pause(RETRY_PAUSE_MILLISECONDS);
  }
  throw new Error('Nenhum espelho do Overpass respondeu; tente de novo mais tarde.');
}

function compactWay(way: OverpassWay): object {
  const tags = Object.fromEntries(KEPT_STREET_TAGS.filter((key) => key in way.tags).map((key) => [key, way.tags[key]]));
  const points = way.geometry.map(({ lat, lon }) => [Number(lat.toFixed(COORDINATE_DECIMALS)), Number(lon.toFixed(COORDINATE_DECIMALS))]);
  return { id: way.id, tags, points };
}

async function main(): Promise<void> {
  mkdirSync(`${OUTPUT_DIRECTORY}/pbh`, { recursive: true });
  for (const [layer, keptProperties] of Object.entries(PBH_LAYERS)) {
    const collection = await fetchPbhLayer(layer, keptProperties);
    writeFileSync(`${OUTPUT_DIRECTORY}/pbh/${layer}.json`, JSON.stringify(collection));
  }
  const streets = await queryOverpass(STREETS_QUERY);
  writeFileSync(`${OUTPUT_DIRECTORY}/streets.json`, JSON.stringify(streets.map(compactWay)));
  console.log(`${Object.keys(PBH_LAYERS).length} camadas da PBH e ${streets.length} vias do OSM em ${OUTPUT_DIRECTORY}/.`);
}

await main();
