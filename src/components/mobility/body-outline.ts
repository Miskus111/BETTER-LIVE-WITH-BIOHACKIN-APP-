/**
 * Body outline for the pain map — the one shape the app needs from the website's anatomy model.
 *
 * Anatomical figure in body coordinates (400 × 920, midline x = 200, soles at y ≈ 920).
 *
 * Proportions follow adult anthropometry (≈ 7.6 head heights; landmarks as a share of stature
 * measured from the floor): chin 0.87, shoulder (acromion) 0.82, elbow 0.63, wrist 0.49,
 * crotch 0.47, fingertips 0.38, knee 0.28, ankle 0.04. Organ positions follow surface anatomy
 * in the anatomical position (front view, palms forward): the heart two-thirds left of the
 * midline, the liver under the right dome of the diaphragm, the stomach under the left, the right
 * kidney a little lower than the left. "Left/right" in comments is the PERSON's side; the
 * person's right is on the viewer's left (x < 200).
 */

type P = [number, number]

const r1 = (n: number) => Math.round(n * 10) / 10
const pt = ([x, y]: P) => `${r1(x)},${r1(y)}`
/** mirror across the midline (person's right ↔ left) */
const mx = ([x, y]: P): P => [400 - x, y]

/**
 * Smooth path through points (centripetal-ish Catmull–Rom → cubic Bézier).
 * `t` < 1 tightens the curve; values are rounded so server and client markup match.
 */
function spline(points: P[], closed = true, t = 1): string {
  const n = points.length
  const get = (i: number): P => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))])
  let d = `M${pt(points[0])}`
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1)
    const p1 = get(i)
    const p2 = get(i + 1)
    const p3 = get(i + 2)
    const c1: P = [p1[0] + ((p2[0] - p0[0]) / 6) * t, p1[1] + ((p2[1] - p0[1]) / 6) * t]
    const c2: P = [p2[0] - ((p3[0] - p1[0]) / 6) * t, p2[1] - ((p3[1] - p1[1]) / 6) * t]
    d += ` C${pt(c1)} ${pt(c2)} ${pt(p2)}`
  }
  return closed ? d + ' Z' : d
}

/** closed shape from the person's-right half outline (top → bottom on the midline) */
const symmetric = (half: P[]) => spline([...half, ...half.slice(1, -1).reverse().map(mx)])

// ── Silhouette ────────────────────────────────────────────────────────
const HALF_OUTLINE: P[] = [
  // head (crown → jaw), ear at eye level
  [200, 33],
  [184, 35],
  [170, 41],
  [160, 51],
  [154, 64],
  [151, 79],
  [151, 92],
  [149, 99],
  [149, 108],
  [153, 115],
  [157, 121],
  [162, 131],
  [169, 140],
  [176, 147],
  // neck
  [179, 157],
  [178, 169],
  // trapezius slope → shoulder (deltoid)
  [168, 180],
  [152, 187],
  [134, 192],
  [118, 197],
  [104, 204],
  [95, 215],
  [90, 230],
  [88, 248],
  // upper arm (outer)
  [87, 270],
  [86, 296],
  [85, 322],
  [84, 345],
  // elbow
  [82, 364],
  // forearm (outer, brachioradialis bulge)
  [79, 384],
  [75, 410],
  [72, 436],
  [70, 460],
  // wrist → hand (palm forward, thumb outside)
  [70, 478],
  [66, 492],
  [61, 510],
  [61, 530],
  [64, 552],
  [69, 568],
  [77, 578],
  [86, 577],
  [92, 566],
  [94, 546],
  [95, 526],
  [97, 506],
  [97, 488],
  // forearm (inner)
  [98, 466],
  [101, 440],
  [105, 412],
  [109, 388],
  // elbow (inner)
  [112, 368],
  // upper arm (inner) → armpit
  [115, 342],
  [118, 312],
  [121, 284],
  [125, 260],
  [131, 246],
  // torso side → waist → hip
  [136, 262],
  [138, 288],
  [139, 314],
  [140, 338],
  [141, 358],
  [140, 376],
  [136, 396],
  [130, 418],
  [124, 442],
  // thigh (outer) — bitrochanteric breadth ≈ 0.19 × stature
  [121, 468],
  [123, 496],
  [128, 528],
  [135, 562],
  [143, 598],
  [150, 632],
  // knee
  [154, 658],
  [155, 678],
  // calf (outer, gastrocnemius)
  [153, 700],
  [150, 726],
  [150, 756],
  [153, 790],
  [157, 824],
  [160, 852],
  // ankle → foot
  [162, 872],
  [161, 886],
  [156, 897],
  [148, 906],
  [145, 913],
  [150, 919],
  [166, 921],
  [182, 919],
  [190, 913],
  // ankle (inner)
  [191, 898],
  [190, 882],
  // calf (inner)
  [190, 860],
  [189, 832],
  [188, 802],
  [186, 770],
  [186, 738],
  // knee (inner)
  [188, 708],
  [190, 684],
  [191, 662],
  // thigh (inner) → crotch
  [192, 636],
  [193, 606],
  [194, 576],
  [196, 544],
  [198, 516],
  [200, 502],
]

export const BODY_PATH = symmetric(HALF_OUTLINE)

/** Key landmarks in body units (floor y = 920, crown y = 33) — checked against anthropometric ratios in tests. */
export const STATURE = { crown: 33, floor: 920 }
export const LANDMARKS = {
  chin: 150,
  shoulder: 196, // acromion
  elbow: 364,
  wrist: 478,
  hipJoint: 470, // centre of the femoral head
  knee: 668,
  ankle: 880,
}
export const HALF_OUTLINE_POINTS = HALF_OUTLINE
