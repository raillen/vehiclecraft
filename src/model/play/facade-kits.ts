// Facade kits for the downtown buildings (ADR-26 addendum): twelve AI-generated albedo elevations in
// public/facades/ (see its README), each described as bands of its image so a wall of any height can be
// assembled from them: a ground floor, one floor repeated as many times as fits, and a cornice.
// Pure data and arithmetic; the render side turns the slices into triangles.

/** Height over width of the web JPEGs (1536 x 864). */
const IMAGE_HEIGHT_OVER_WIDTH = 864 / 1536;
/** Tallest building in the survey is about 90 m; no kit is meant for anything past this. */
const TALLEST_BUILDING_METERS = 200;
/** A kit that cannot stack floors needs this much room, at least, before the remainder counts as another floor. */
const MINIMUM_FLOOR_FRACTION = 0.5;

/** Vertical bands of a facade image, each as V from the image bottom (0) to its top (1). */
export interface FacadeBands {
  /** Lowest row used; below it the image shows pavement. */
  readonly bottom: number;
  readonly groundTop: number;
  /** The repeatable floor. Equal values mean the kit cannot stack floors and is stretched instead. */
  readonly floorBottom: number;
  readonly floorTop: number;
  readonly corniceBottom: number;
  /** Highest row used; above it the image shows sky. */
  readonly top: number;
}

export interface FacadeKit {
  readonly id: string;
  /** File name under `facades/web/`. */
  readonly file: string;
  /** Real width the whole image stands for; the image tiles horizontally at this period. */
  readonly widthMeters: number;
  readonly minimumHeightMeters: number;
  readonly maximumHeightMeters: number;
  readonly bands: FacadeBands;
}

/** One horizontal strip of a wall: where it sits above the lowest ground and which rows of the image it shows. */
export interface FacadeSlice {
  readonly bottomMeters: number;
  readonly topMeters: number;
  readonly bottomV: number;
  readonly topV: number;
}

// Bands re-measured on the images (14/12/2026) with every seam on a slab or string-course line, so a repeated
// floor never slices a window, balcony or awning in half. Kits whose image is a whole low building keep no
// repeatable floor (equal floor values) and are stretched instead; the historic image is cropped at the
// ground-floor arches, so its two noble floors are the ground and repeated bands and the cropped arches are dropped.
export const FACADE_KITS: readonly FacadeKit[] = [
  { id: 'shop-supermarket', file: 'facade-shop-supermarket.jpg', widthMeters: 16.9, minimumHeightMeters: 4, maximumHeightMeters: 10, bands: { bottom: 0.08, groundTop: 0.465, floorBottom: 0, floorTop: 0, corniceBottom: 0.47, top: 0.93 } },
  { id: 'shop-clothing', file: 'facade-shop-clothing.jpg', widthMeters: 13.1, minimumHeightMeters: 4, maximumHeightMeters: 10, bands: { bottom: 0.03, groundTop: 0.64, floorBottom: 0, floorTop: 0, corniceBottom: 0.65, top: 0.965 } },
  { id: 'shop-bar', file: 'facade-shop-bar.jpg', widthMeters: 15.1, minimumHeightMeters: 5, maximumHeightMeters: 10, bands: { bottom: 0.07, groundTop: 0.6, floorBottom: 0.6, floorTop: 0.845, corniceBottom: 0.855, top: 0.96 } },
  { id: 'shop-bakery', file: 'facade-shop-bakery.jpg', widthMeters: 16, minimumHeightMeters: 6, maximumHeightMeters: 11, bands: { bottom: 0.06, groundTop: 0.5, floorBottom: 0.5, floorTop: 0.915, corniceBottom: 0.915, top: 0.985 } },
  { id: 'common-old-townhouse', file: 'facade-common-old-townhouse.jpg', widthMeters: 19.9, minimumHeightMeters: 8, maximumHeightMeters: 13, bands: { bottom: 0.02, groundTop: 0.49, floorBottom: 0, floorTop: 0, corniceBottom: 0.49, top: 0.995 } },
  { id: 'common-mixed-use', file: 'facade-common-mixed-use.jpg', widthMeters: 20.7, minimumHeightMeters: 9, maximumHeightMeters: 16, bands: { bottom: 0.02, groundTop: 0.33, floorBottom: 0.34, floorTop: 0.605, corniceBottom: 0.905, top: 0.985 } },
  { id: 'common-lowrise-residential', file: 'facade-common-lowrise-residential.jpg', widthMeters: 19.6, minimumHeightMeters: 9, maximumHeightMeters: 17, bands: { bottom: 0.02, groundTop: 0.325, floorBottom: 0.345, floorTop: 0.585, corniceBottom: 0.87, top: 0.985 } },
  { id: 'historic-landmark', file: 'facade-historic-landmark.jpg', widthMeters: 32, minimumHeightMeters: 14, maximumHeightMeters: 26, bands: { bottom: 0.18, groundTop: 0.53, floorBottom: 0.54, floorTop: 0.865, corniceBottom: 0.87, top: 0.995 } },
  { id: 'balcony-apartment', file: 'facade-balcony-apartment.jpg', widthMeters: 36.5, minimumHeightMeters: 16, maximumHeightMeters: 34, bands: { bottom: 0.03, groundTop: 0.165, floorBottom: 0.295, floorTop: 0.435, corniceBottom: 0.845, top: 0.925 } },
  { id: 'common-midrise-residential', file: 'facade-common-midrise-residential.jpg', widthMeters: 44.8, minimumHeightMeters: 18, maximumHeightMeters: 40, bands: { bottom: 0.02, groundTop: 0.165, floorBottom: 0.405, floorTop: 0.525, corniceBottom: 0.9, top: 0.995 } },
  { id: 'commercial-tower', file: 'facade-commercial-tower.jpg', widthMeters: 50, minimumHeightMeters: 26, maximumHeightMeters: TALLEST_BUILDING_METERS, bands: { bottom: 0.01, groundTop: 0.185, floorBottom: 0.405, floorTop: 0.535, corniceBottom: 0.8, top: 0.995 } },
  { id: 'modernist-slab', file: 'facade-modernist-slab.jpg', widthMeters: 55.7, minimumHeightMeters: 26, maximumHeightMeters: TALLEST_BUILDING_METERS, bands: { bottom: 0.02, groundTop: 0.185, floorBottom: 0.3, floorTop: 0.4, corniceBottom: 0.76, top: 0.975 } },
];

const distanceToRange = (kit: FacadeKit, heightMeters: number): number =>
  Math.max(kit.minimumHeightMeters - heightMeters, heightMeters - kit.maximumHeightMeters, 0);

/**
 * The kit a building wears: among the kits whose height range holds the building, the one its survey id picks;
 * when none does (a very low or very tall outlier), the kits nearest to its height. Same building, same kit.
 */
export function chooseFacadeKit(buildingId: number, heightMeters: number): FacadeKit {
  const nearest = Math.min(...FACADE_KITS.map((kit) => distanceToRange(kit, heightMeters)));
  const candidates = FACADE_KITS.filter((kit) => distanceToRange(kit, heightMeters) === nearest);
  return candidates[buildingId % candidates.length] as FacadeKit;
}

/**
 * Cuts a wall of `heightMeters` into strips of its kit: ground floor, floors, cornice. Floors keep their natural
 * height as far as a whole number of them fits (their height stretches a little so the wall ends on a floor
 * line); a kit without a repeatable floor, or a wall too low for one, stretches its ground and cornice instead.
 */
export function sliceFacadeWall(kit: FacadeKit, heightMeters: number): readonly FacadeSlice[] {
  const { bottom, groundTop, floorBottom, floorTop, corniceBottom, top } = kit.bands;
  const imageHeightMeters = kit.widthMeters * IMAGE_HEIGHT_OVER_WIDTH;
  const naturalGround = (groundTop - bottom) * imageHeightMeters;
  const naturalCornice = (top - corniceBottom) * imageHeightMeters;
  const naturalFloor = (floorTop - floorBottom) * imageHeightMeters;
  const floorSpace = heightMeters - naturalGround - naturalCornice;
  const floorCount = naturalFloor > 0 && floorSpace >= naturalFloor * MINIMUM_FLOOR_FRACTION ? Math.max(1, Math.round(floorSpace / naturalFloor)) : 0;

  const stretch = floorCount > 0 ? 1 : heightMeters / (naturalGround + naturalCornice);
  const groundMeters = naturalGround * stretch;
  const corniceMeters = naturalCornice * stretch;
  const floorMeters = floorCount > 0 ? (heightMeters - groundMeters - corniceMeters) / floorCount : 0;

  const slices: FacadeSlice[] = [{ bottomMeters: 0, topMeters: groundMeters, bottomV: bottom, topV: groundTop }];
  for (let floor = 0; floor < floorCount; floor += 1) {
    slices.push({ bottomMeters: groundMeters + floor * floorMeters, topMeters: groundMeters + (floor + 1) * floorMeters, bottomV: floorBottom, topV: floorTop });
  }
  slices.push({ bottomMeters: heightMeters - corniceMeters, topMeters: heightMeters, bottomV: corniceBottom, topV: top });
  return slices;
}
