import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type TreeScene = {
  dispose: () => void;
};

const TREE_BOTTOM = 0.95;
const TREE_TOP = 6.45;
const TIERS = 6;
/** Height the camera looks at, and the middle of the first two scenes. */
const CENTRE_Y = 3.5;
/** How closely the shape follows the scroll; lower is softer but lags more. */
const FOLLOW_STIFFNESS = 9;
/** Length of the opening, when the shards unfold across the screen. */
const INTRO_SECONDS = 3;
/** Share of all pieces left out of the snowflake; they wait off screen. */
const SPARE_SHARE = 0.2;
/** Share of the snowflake's pieces that go straight into the tree. */
const KEPT_SHARE = 0.7;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const VIOLET = "#8052ff";
const AMBER = "#ffb829";
const VERDANT = "#15846e";
const TEAL = "#23c9a5";
const BLUE = "#3f7bff";
const MAGENTA = "#f04fc0";

/** The page elements one full-screen frame is composed around. */
export type FrameElements = {
  frame: HTMLElement;
  /** Empty area the 3D shape is fitted into. */
  stage: HTMLElement;
  text: HTMLElement;
};

/** World units [width, height] each scene must fit into its stage. */
const SCENE_SIZES = [
  [7, 7], // shards
  [6, 6.2], // snowflake
  [5.6, 9], // tree
];

type Random = () => number;
type Particle = {
  position: THREE.Vector3;
  color: string;
  size: number;
  alpha: number;
  /** Turned with the camera, so a flat shape is always seen from the front. */
  facing?: boolean;
};

/** Seeded generator (mulberry32), so the tree has the same shape every visit. */
function createRandom(seed: number): Random {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const polar = (angle: number, radius: number, y: number) =>
  new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);

/** Overall cone radius at t (0 = lowest branch, 1 = tip). */
const coneRadius = (t: number) => 2.4 * Math.pow(1 - t, 0.9) + 0.06;

/** Picks from [color, weight] pairs whose weights add up to 1. */
function pick(palette: [string, number][], random: Random) {
  let roll = random();
  for (const [color, weight] of palette) {
    roll -= weight;
    if (roll <= 0) return color;
  }
  return palette[0][0];
}

/** Stacked skirts of foliage: dense along each lower edge, airy above it. */
function foliage(random: Random): Particle[] {
  const particles: Particle[] = [];
  const palette: [string, number][] = [
    [VERDANT, 0.3],
    [TEAL, 0.34],
    [VIOLET, 0.18],
    [BLUE, 0.1],
    [MAGENTA, 0.08],
  ];
  const height = (TREE_TOP - TREE_BOTTOM) / TIERS;
  const areas = Array.from({ length: TIERS }, (_, i) => coneRadius(i / TIERS));
  const total = areas.reduce((sum, area) => sum + area, 0);

  areas.forEach((outer, tier) => {
    const bottom = TREE_BOTTOM + tier * height;
    const inner = outer * 0.36;
    const count = Math.round((7200 * outer) / total);
    for (let i = 0; i < count; i++) {
      const u = Math.pow(random(), 1.7); // 0 = lower edge, 1 = top of the skirt
      const angle = random() * Math.PI * 2;
      const scallop = 1 + 0.05 * Math.sin(angle * 9 + tier * 2);
      const surface = THREE.MathUtils.lerp(outer * scallop, inner, u);
      const depth = 1 - Math.pow(random(), 2.5) * 0.45;
      particles.push({
        position: polar(
          angle,
          surface * depth,
          bottom + u * height * 1.3 + (random() - 0.5) * 0.12,
        ),
        color: pick(palette, random),
        size: 0.06 + random() * 0.05,
        alpha: 0.55 + random() * 0.45,
      });
    }
  });
  return particles;
}

/** Amber lights wound around the tree. */
function garland(random: Random): Particle[] {
  return Array.from({ length: 560 }, (_, i) => {
    const t = 0.95 * (1 - Math.sqrt(1 - (i + 0.5) / 560));
    return {
      position: polar(
        t * 6.5 * Math.PI * 2 + (random() - 0.5) * 0.06,
        coneRadius(t) * 1.02 + 0.06 + (random() - 0.5) * 0.08,
        TREE_BOTTOM + (TREE_TOP - TREE_BOTTOM) * t + (random() - 0.5) * 0.09,
      ),
      color: AMBER,
      size: 0.07 + random() * 0.06,
      alpha: 1,
    };
  });
}

function trunk(random: Random): Particle[] {
  return Array.from({ length: 240 }, () => ({
    position: polar(random() * Math.PI * 2, 0.24, random() * 1.1),
    color: random() < 0.7 ? VIOLET : AMBER,
    size: 0.07,
    alpha: 0.6,
  }));
}

/** Gift boxes sampled over their faces, with amber or white ribbons. */
function gifts(random: Random): Particle[] {
  const particles: Particle[] = [];
  const boxes: [number, number, number, string, string][] = [
    // angle, distance, size, paper, ribbon
    [0.4, 1.75, 0.72, VIOLET, AMBER],
    [1.5, 1.85, 0.6, MAGENTA, "#ffffff"],
    [2.6, 1.7, 0.75, BLUE, AMBER],
    [3.8, 1.85, 0.62, TEAL, "#ffffff"],
    [5.1, 1.75, 0.7, MAGENTA, AMBER],
  ];
  const up = new THREE.Vector3(0, 1, 0);
  for (const [angle, distance, size, paper, ribbon] of boxes) {
    const centre = polar(angle, distance, size * 0.4);
    for (let i = 0; i < 260; i++) {
      const point = [random() - 0.5, random() - 0.5, random() - 0.5];
      const axis = Math.floor(random() * 3);
      point[axis] = random() < 0.5 ? -0.5 : 0.5;
      // Pull half of the points onto the box's edges so the shape reads.
      if (random() < 0.5) {
        const other = (axis + 1 + Math.floor(random() * 2)) % 3;
        point[other] = Math.sign(point[other]) * 0.5;
      }
      const onRibbon =
        Math.abs(point[0]) < 0.08 || Math.abs(point[2]) < 0.08;
      particles.push({
        position: new THREE.Vector3(point[0], point[1] * 0.8, point[2])
          .multiplyScalar(size)
          .applyAxisAngle(up, angle * 1.7)
          .add(centre),
        color: onRibbon ? ribbon : paper,
        size: 0.055 + random() * 0.025,
        alpha: 0.95,
      });
    }
  }
  return particles;
}

/** Loose disc of particles the tree stands on. */
function ground(random: Random): Particle[] {
  return Array.from({ length: 1300 }, (_, i) => {
    const radius = 0.5 + Math.pow(random(), 0.8) * 4.6;
    return {
      position: polar(
        i * GOLDEN_ANGLE,
        radius,
        -0.05 + (random() - 0.5) * 0.12,
      ),
      color: pick(
        [
          [VIOLET, 0.4],
          [BLUE, 0.25],
          [TEAL, 0.2],
          [AMBER, 0.15],
        ],
        random,
      ),
      size: 0.05 + random() * 0.05,
      alpha: 0.65 * Math.pow(1 - radius / 5.3, 0.8),
    };
  });
}

/** Five-pointed star in the XY plane, on top of the tree. */
function star(random: Random): Particle[] {
  const corners = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const radius = i % 2 === 0 ? 0.55 : 0.23;
    return new THREE.Vector2(Math.cos(angle), Math.sin(angle)).multiplyScalar(
      radius,
    );
  });
  return Array.from({ length: 230 }, (_, i) => {
    const point = corners[i % 10]
      .clone()
      .lerp(corners[(i + 1) % 10], random())
      .multiplyScalar(i % 3 === 0 ? Math.sqrt(random()) : 1);
    return {
      position: new THREE.Vector3(
        point.x,
        point.y + 6.95,
        (random() - 0.5) * 0.12,
      ),
      facing: true,
      color: AMBER,
      size: 0.05 + random() * 0.04,
      alpha: 1,
    };
  });
}

/** Returns random points on a six-armed snowflake in the XY plane. */
function createSnowflakeSampler(random: Random) {
  const radius = 2.7;
  // One arm as [x1, y1, x2, y2] segments, pointing up.
  const arm: number[][] = [
    [0, 0, 0, 1],
    [0, 0.24, 0.208, 0.12], // a side of the hexagon around the centre
  ];
  for (const [start, length] of [
    [0.4, 0.3],
    [0.6, 0.24],
    [0.8, 0.14],
  ]) {
    for (const side of [-1, 1]) {
      const x = side * length * Math.sin(Math.PI / 3);
      arm.push([0, start, x, start + length * Math.cos(Math.PI / 3)]);
    }
  }
  const lengths = arm.map(([x1, y1, x2, y2]) => Math.hypot(x2 - x1, y2 - y1));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const axis = new THREE.Vector3(0, 0, 1);

  return () => {
    let roll = random() * total;
    let index = 0;
    while (index < arm.length - 1 && roll > lengths[index]) {
      roll -= lengths[index++];
    }
    const [x1, y1, x2, y2] = arm[index];
    const t = random();
    const jitter = () => (random() - 0.5) * 0.13;
    const point = new THREE.Vector3(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 0)
      .multiplyScalar(radius)
      .applyAxisAngle(axis, (Math.floor(random() * 6) * Math.PI) / 3);
    point.x += jitter();
    point.y += jitter() + CENTRE_Y;
    point.z += jitter() * 2;
    return point;
  };
}

/** Loose shards filling the first frame; w is how much larger they are. */
function createShards(count: number, random: Random) {
  return Array.from({ length: count }, () => {
    const far = random();
    const height = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const flat = Math.sqrt(1 - height * height);
    const radius = 1 + far * 8;
    return new THREE.Vector4(
      Math.cos(angle) * flat * radius * 1.5,
      height * radius + CENTRE_Y,
      Math.sin(angle) * flat * radius,
      1 + far * 1.8,
    );
  });
}

type Point = { x: number; y: number };

/**
 * Reorders `points` so that each one sits in the same part of its shape, as
 * seen from the front, as the anchor with the same index. Both sets are halved
 * again and again, left/right then bottom/top, until single points pair up.
 */
function matchByPlace<T extends Point>(anchors: Point[], points: T[]): T[] {
  const result = new Array<T>(points.length);
  const split = (from: number[], to: number[], axis: "x" | "y") => {
    if (from.length === 0) return;
    if (from.length === 1) {
      result[from[0]] = points[to[0]];
      return;
    }
    from.sort((a, b) => anchors[a][axis] - anchors[b][axis]);
    to.sort((a, b) => points[a][axis] - points[b][axis]);
    const half = from.length >> 1;
    const next = axis === "x" ? "y" : "x";
    split(from.slice(0, half), to.slice(0, half), next);
    split(from.slice(half), to.slice(half), next);
  };
  const indices = points.map((_, i) => i);
  split([...indices], [...indices], "x");
  return result;
}

/** Triangles drifting down through the surrounding space, instead of snow. */
function snowfall(random: Random): Particle[] {
  return Array.from({ length: 900 }, () => ({
    position: new THREE.Vector3(
      (random() - 0.5) * 22,
      random() * 14 - 3,
      (random() - 0.5) * 22,
    ),
    color: pick(
      [
        [VIOLET, 0.4],
        [BLUE, 0.2],
        [TEAL, 0.15],
        [AMBER, 0.15],
        [MAGENTA, 0.1],
      ],
      random,
    ),
    size: 0.06 + random() * 0.06,
    alpha: 0.25 + random() * 0.4,
  }));
}

const vertexShader = /* glsl */ `
  uniform float uTime, uFlake, uBuild;
  uniform float uIntro, uAzimuth, uYaw;
  uniform float uReach; // distance from the shape to beyond the screen's edges
  uniform vec4 uText; // centre and half size of the first frame's text, in NDC
  attribute vec3 aOffset, aFlake, aColor;
  attribute vec4 aShard; // position, size factor
  attribute vec4 aSeed; // xyz: random direction, w: random 0..1
  attribute vec3 aStyle; // size, alpha, facing
  varying vec3 vColor, vEdge;
  varying float vAlpha;

  vec3 tumble(vec3 p, vec3 axis, float angle) {
    float c = cos(angle);
    return p * c + cross(axis, p) * sin(angle) + axis * dot(axis, p) * (1.0 - c);
  }

  vec3 turn(vec3 p, float angle) {
    float c = cos(angle), s = sin(angle);
    return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
  }

  // Particles set off one after another, so single shards can be followed.
  float ease(float progress) {
    return smoothstep(aSeed.w * 0.5, 0.5 + aSeed.w * 0.5, progress);
  }

  void main() {
    vec3 centre = aOffset;
    float size = aStyle.x;
    float twinkle = 0.8 + 0.2 * sin(uTime * 2.0 + aSeed.w * 40.0);
    #ifdef FALLING
      centre.y = mod(centre.y + 3.0 - uTime * (0.2 + aSeed.w * 0.3), 14.0) - 3.0;
      centre.xz += sin(uTime * 0.4 + aSeed.w * vec2(40.0, 70.0)) * 0.4;
    #else
      // Shards gather into the snowflake, except for the spare ones, which
      // leave the screen while it takes shape.
      float lot = fract(aSeed.w * 91.7);
      bool spare = lot < SPARE_SHARE;
      bool kept = !spare && lot < SPARE_SHARE + (1.0 - SPARE_SHARE) * KEPT_SHARE;
      float flake = spare ? 0.0 : ease(uFlake);

      // The tree then grows out of the snowflake in one wave from the ground to
      // the star: below the wave there is tree, above it still snowflake. Kept
      // pieces wind once around the trunk on their way. Spare ones fly in where
      // the wave passes; the rest drift off screen and fill the tree up last.
      float wave = clamp(aOffset.y / 7.5, 0.0, 1.0) * 0.5 + aSeed.w * 0.08;
      float tree = smoothstep(wave, wave + 0.42, uBuild);
      float gone = spare ? ease(uFlake) : 0.0;
      if (!spare && !kept) {
        gone = smoothstep(wave * 0.5, wave * 0.5 + 0.35, uBuild);
        tree = smoothstep(wave * 0.5 + 0.35, wave * 0.5 + 0.7, uBuild);
      }
      float winding = kept ? tree * 6.28319 : sin(tree * 3.14159) * 0.9;
      // Opening: the shards unfold from the middle, swirling to their places.
      float intro = smoothstep(aSeed.w * 0.3, 0.7 + aSeed.w * 0.3, uIntro);
      vec3 shard = aShard.xyz - vec3(0.0, CENTRE_Y, 0.0);
      shard = turn(shard * mix(0.04, 1.0, intro), (intro - 1.0) * 1.8);
      shard.y += CENTRE_Y;
      vec3 gathered = turn(mix(shard, aFlake, flake), uYaw);
      vec2 outward = normalize(aFlake.xy - vec2(0.0, CENTRE_Y) + aSeed.xy * 0.6);
      vec3 away = vec3(outward * uReach * (1.0 + aSeed.w * 0.4), aSeed.z * 5.0);
      away = turn(away, uAzimuth) + vec3(0.0, CENTRE_Y, 0.0);
      vec3 placed = turn(aOffset, aStyle.z > 0.5 ? uAzimuth : uYaw);
      centre = turn(mix(mix(gathered, away, gone), placed, tree), winding);
      size *= mix(aShard.w, 1.0, mix(flake * (1.0 - gone), 1.0, tree));
      centre += aSeed.xyz * sin(uTime * 0.8 + aSeed.w * 30.0) * 0.018;
    #endif

    float spin = aSeed.w * 6.283 + uTime * (0.3 + aSeed.w * 0.7);
    vec3 corner = tumble(position * size, aSeed.xyz, spin);
    vec4 view = modelViewMatrix * vec4(centre + corner, 1.0);
    gl_Position = projectionMatrix * view;

    vAlpha = aStyle.y;
    #ifdef FALLING
      vAlpha *= twinkle * uIntro;
      vAlpha *= smoothstep(2.0, 7.0, -view.z) * smoothstep(-3.0, -1.0, centre.y);
    #else
      // Dim the far side: the depth cue that makes the cloud read as solid.
      vec4 axis = modelViewMatrix * vec4(0.0, centre.y, 0.0, 1.0);
      // Faint particles of the tree still have to draw the other two shapes.
      vAlpha = mix(max(vAlpha, 0.6), vAlpha, tree) * twinkle;
      vAlpha *= smoothstep(0.0, 0.35, uIntro) * mix(0.35, 1.0, intro);
      float near = smoothstep(-1.6, 1.2, view.z - axis.z);
      vAlpha *= mix(mix(0.6, 0.75, flake), mix(0.16, 1.0, near), tree);
      // Keep the shards clear of the first frame's text while it is shown.
      vec2 gap = abs(gl_Position.xy / gl_Position.w - uText.xy) / uText.zw;
      float outside = smoothstep(0.9, 1.6, max(gap.x, gap.y));
      vAlpha *= mix(0.08 + 0.92 * outside, 1.0, smoothstep(0.08, 0.3, uFlake));
    #endif
    vColor = aColor;
    // Barycentric coordinates: 1 at one corner, 0 along the opposite side.
    vEdge = vec3(step(0.5, position.y), step(position.x, -0.5), step(0.5, position.x));
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uStroke;
  varying vec3 vColor, vEdge;
  varying float vAlpha;
  void main() {
    // Distance in pixels to the nearest side, so the outline stays thin.
    vec3 pixels = vEdge / max(fwidth(vEdge), vec3(1e-4));
    float side = min(pixels.x, min(pixels.y, pixels.z));
    float line = 1.0 - smoothstep(uStroke - 0.5, uStroke + 0.5, side);
    gl_FragColor = vec4(vColor, vAlpha * max(line, 0.07));
    #include <colorspace_fragment>
  }
`;

function createField(
  particles: Particle[],
  random: Random,
  uniforms: Record<string, THREE.IUniform>,
  falling = false,
) {
  const offsets: number[] = [];
  const colors: number[] = [];
  const seeds: number[] = [];
  const styles: number[] = [];
  const color = new THREE.Color();
  for (const particle of particles) {
    offsets.push(...particle.position.toArray());
    colors.push(...color.set(particle.color).toArray());
    const height = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const flat = Math.sqrt(1 - height * height);
    seeds.push(
      Math.cos(angle) * flat,
      height,
      Math.sin(angle) * flat,
      random(),
    );
    styles.push(particle.size, particle.alpha, particle.facing ? 1 : 0);
  }

  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [0, 1, 0, -0.866, -0.5, 0, 0.866, -0.5, 0],
      3,
    ),
  );
  const instanced = (name: string, data: number[], size: number) =>
    geometry.setAttribute(
      name,
      new THREE.InstancedBufferAttribute(new Float32Array(data), size),
    );
  instanced("aOffset", offsets, 3);
  instanced("aColor", colors, 3);
  instanced("aSeed", seeds, 4);
  if (!falling) {
    // Pair up the shapes backwards from the tree, whose order is fixed.
    const sampleSnowflake = createSnowflakeSampler(random);
    const flakes = matchByPlace(
      particles.map((particle) => particle.position),
      particles.map(sampleSnowflake),
    );
    const shards = matchByPlace(flakes, createShards(particles.length, random));
    instanced("aFlake", flakes.flatMap((p) => p.toArray()), 3);
    instanced("aShard", shards.flatMap((p) => p.toArray()), 4);
  }
  instanced("aStyle", styles, 3);
  geometry.instanceCount = particles.length;

  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      defines: {
        CENTRE_Y: CENTRE_Y.toFixed(2),
        KEPT_SHARE: KEPT_SHARE.toFixed(2),
        SPARE_SHARE: SPARE_SHARE.toFixed(2),
        ...(falling && { FALLING: "" }),
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  mesh.frustumCulled = false; // The shader moves particles past the bounds.
  return mesh;
}

/**
 * Draws the scenes on a canvas filling `container`. Scrolling from one of the
 * three `frames` to the next morphs the shape and moves it to the next stage.
 * `getPosition` returns where the page is between the frames, from 0 to 2.
 */
export function createTreeScene(
  container: HTMLElement,
  frames: FrameElements[],
  getPosition: () => number,
): TreeScene {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const random = createRandom(2412);
  const pixelRatio = Math.min(window.devicePixelRatio, 2);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor("#000000");
  container.appendChild(renderer.domElement);

  const uniforms = {
    uTime: { value: 0 },
    uFlake: { value: 0 },
    uBuild: { value: 0 },
    uReach: { value: 20 },
    uAzimuth: { value: 0 },
    uYaw: { value: 0 },
    uIntro: { value: 0 },
    uText: { value: new THREE.Vector4(0, 0, 1, 1) },
    uStroke: { value: 1.1 * pixelRatio },
  };

  const scene = new THREE.Scene();
  const fields = [
    createField(snowfall(random), random, uniforms, true),
    createField(
      [
        ...ground(random),
        ...trunk(random),
        ...foliage(random),
        ...gifts(random),
        ...garland(random),
        ...star(random),
      ],
      random,
      uniforms,
    ),
  ];
  scene.add(...fields);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(3, 5.1, 15);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, CENTRE_Y, 0);
  controls.enableZoom = false;
  controls.enablePan = false;
  // Vertical swipes scroll the page; sideways ones turn the tree.
  renderer.domElement.style.touchAction = "pan-y";
  controls.enableDamping = true;
  controls.minPolarAngle = Math.PI * 0.3;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotateSpeed = 0.9;

  let position = getPosition();
  let speed = 0;
  // Direction the shapes face while the camera orbits them.
  let heading = 0;
  let dragging = false;
  controls.addEventListener("start", () => {
    dragging = true;
  });
  controls.addEventListener("end", () => {
    dragging = false;
  });
  let width = 0;
  let height = 0;
  // Per frame: where the shape's centre sits on screen, and how far away it is.
  let shots: { x: number; y: number; distance: number }[] = [];

  const resize = () => {
    width = container.clientWidth;
    height = container.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;

    const { left } = container.getBoundingClientRect();
    const tangent = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    shots = frames.map(({ frame, stage }, i) => {
      const outer = frame.getBoundingClientRect();
      const inner = stage.getBoundingClientRect();
      const [worldWidth, worldHeight] = SCENE_SIZES[i];
      return {
        x: inner.left - left + inner.width / 2,
        y: inner.top - outer.top + inner.height / 2,
        distance:
          (height / tangent) *
          Math.max(
            worldHeight / Math.max(inner.height, 1),
            worldWidth / Math.max(inner.width, 1),
          ),
      };
    });

    // Farthest screen corner from the snowflake and the tree, in world units,
    // with a margin because pieces farther back appear closer to the centre.
    uniforms.uReach.value = Math.max(
      ...shots.slice(1).map(({ x, y, distance }) => {
        const corner = Math.hypot(
          Math.max(x, width - x),
          Math.max(y, height - y),
        );
        return ((corner * distance * tangent) / height) * 1.35;
      }),
    );

    const outer = frames[0].frame.getBoundingClientRect();
    const text = frames[0].text.getBoundingClientRect();
    uniforms.uText.value.set(
      ((text.left - left + text.width / 2) / width) * 2 - 1,
      1 - ((text.top - outer.top + text.height / 2) / height) * 2,
      text.width / width,
      text.height / height,
    );
  };

  const offset = new THREE.Vector3();
  const moveCamera = () => {
    if (!shots.length) return;
    const index = THREE.MathUtils.clamp(
      Math.floor(position),
      0,
      shots.length - 2,
    );
    // Between snowflake and tree, move along with the pieces that are kept.
    const [start, end] = index === 1 ? [0.1, 0.85] : [0, 1];
    const mix = THREE.MathUtils.smoothstep(position - index, start, end);
    const from = shots[index];
    const to = shots[index + 1];
    offset
      .copy(camera.position)
      .sub(controls.target)
      .setLength(THREE.MathUtils.lerp(from.distance, to.distance, mix));
    camera.position.copy(controls.target).add(offset);
    // Shift the picture so the orbit centre lands on the stage's centre.
    camera.setViewOffset(
      width,
      height,
      width / 2 - THREE.MathUtils.lerp(from.x, to.x, mix),
      height / 2 - THREE.MathUtils.lerp(from.y, to.y, mix),
      width,
      height,
    );
  };

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  for (const { stage } of frames) observer.observe(stage);
  observer.observe(frames[0].text);

  const timer = new THREE.Timer();
  timer.connect(document);
  // Counted from the second frame: the first one is slow, as it compiles the
  // shaders, and would swallow the beginning of the opening.
  let introStart = Infinity;
  let rendered = false;
  renderer.setAnimationLoop((now) => {
    if (rendered) introStart = Math.min(introStart, now);
    rendered = true;
    timer.update(now);
    const delta = Math.min(timer.getDelta(), 0.1);
    const still = reducedMotion.matches;
    if (!still) uniforms.uTime.value += delta;
    if (still) {
      position = getPosition();
    } else {
      // Critically damped spring: smooths out the steps of a mouse wheel.
      const target = getPosition();
      const gap = position - target;
      const pull = (speed + FOLLOW_STIFFNESS * gap) * delta;
      const decay = Math.exp(-FOLLOW_STIFFNESS * delta);
      position = target + (gap + pull) * decay;
      speed = (speed - FOLLOW_STIFFNESS * pull) * decay;
    }
    uniforms.uFlake.value = THREE.MathUtils.clamp(position, 0, 1);
    uniforms.uBuild.value = THREE.MathUtils.clamp(position - 1, 0, 1);
    uniforms.uIntro.value = still
      ? 1
      : THREE.MathUtils.clamp((now - introStart) / 1000 / INTRO_SECONDS, 0, 1);
    moveCamera();
    controls.autoRotate = !still;
    controls.update(delta);

    // Shapes hold their heading while the camera orbits them, so dragging turns
    // every one of them. Left alone, the flat snowflake eases back to face the
    // camera; the closer the scroll is to its frame, the stronger the pull.
    const azimuth = controls.getAzimuthalAngle();
    if (!dragging) {
      const pull = 1 - THREE.MathUtils.smoothstep(Math.abs(position - 1), 0, 1);
      const away = Math.atan2(
        Math.sin(azimuth - heading),
        Math.cos(azimuth - heading),
      );
      heading += away * (still ? pull : 1 - Math.exp(-3 * pull * delta));
    }
    uniforms.uAzimuth.value = azimuth;
    uniforms.uYaw.value = heading;
    renderer.render(scene, camera);
  });

  return {
    dispose: () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      timer.dispose();
      controls.dispose();
      for (const field of fields) {
        field.geometry.dispose();
        field.material.dispose();
      }
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
