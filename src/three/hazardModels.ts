import * as THREE from 'three';
import type { ProceduralTextureSet } from './proceduralTextures';

export type HazardModelId =
  | 'open-manhole'
  | 'exposed-wires'
  | 'pothole'
  | 'broken-streetlight';

export interface HazardModelMeta {
  id: HazardModelId;
  title: string;
  severityLabel: string;
  severityTone: 'red' | 'yellow';
  summary: string;
  department: string;
}

export const HAZARD_MODELS: HazardModelMeta[] = [
  {
    id: 'open-manhole',
    title: 'Uncovered Storm Drain Manhole',
    severityLabel: 'Critical Risk',
    severityTone: 'red',
    summary: 'Missing RCC cover slab, fractured collar, and unbarricaded footpath drop.',
    department: 'Storm Water Drains & Sewerage Wing',
  },
  {
    id: 'exposed-wires',
    title: 'Open Feeder Box & Live Cables',
    severityLabel: 'High Risk',
    severityTone: 'red',
    summary: 'Unlatched corroded steel feeder cabinet with low-hanging uninsulated wires.',
    department: 'Electrical Safety & Distribution Wing',
  },
  {
    id: 'pothole',
    title: 'Waterlogged Carriageway Pothole',
    severityLabel: 'Medium Risk',
    severityTone: 'yellow',
    summary: 'Excavated bitumen wearing-coat cavity retaining rainwater along lane.',
    department: 'Road Maintenance & Infrastructure Division',
  },
  {
    id: 'broken-streetlight',
    title: 'Tilted Streetlight & Shattered Luminaire',
    severityLabel: 'Low Risk',
    severityTone: 'yellow',
    summary: 'Bent anchor bolts leaning pole and fractured LED luminaire casing.',
    department: 'Public Street Lighting Cell',
  },
];

function tagExplodePart(
  obj: THREE.Object3D,
  dx: number,
  dy: number,
  dz: number
): THREE.Object3D {
  obj.userData.basePosition = obj.position.clone();
  obj.userData.explodeOffset = new THREE.Vector3(dx, dy, dz);
  return obj;
}

function createSafetyCone(textures: ProceduralTextureSet): THREE.Group {
  const coneGroup = new THREE.Group();

  const baseGeo = new THREE.BoxGeometry(0.46, 0.06, 0.46);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
    metalness: 0.05,
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.03;
  base.castShadow = true;
  base.receiveShadow = true;

  // Lathe profile for realistic flared Indian traffic cone
  const conePoints = [
    new THREE.Vector2(0.18, 0.06),
    new THREE.Vector2(0.13, 0.25),
    new THREE.Vector2(0.095, 0.46),
    new THREE.Vector2(0.06, 0.68),
    new THREE.Vector2(0.052, 0.72),
    new THREE.Vector2(0.0, 0.72),
  ];
  const coneGeo = new THREE.LatheGeometry(conePoints, 24);
  const coneMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.35,
    metalness: 0.05,
  });
  const coneBody = new THREE.Mesh(coneGeo, coneMat);
  coneBody.castShadow = true;
  coneBody.receiveShadow = true;

  const bandGeo = new THREE.CylinderGeometry(0.098, 0.125, 0.14, 24, 1, true);
  const bandMat = new THREE.MeshStandardMaterial({
    map: textures.hazardStripe,
    roughness: 0.22,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const band = new THREE.Mesh(bandGeo, bandMat);
  band.position.y = 0.37;

  coneGroup.add(base, coneBody, band);
  return coneGroup;
}

function createStreetBase(textures: ProceduralTextureSet): THREE.Group {
  const baseGroup = new THREE.Group();

  // Extended urban horizon apron so ground blends into fog instead of floating slab
  const horizonGeo = new THREE.PlaneGeometry(80, 80);
  const horizonMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.95,
    metalness: 0.0,
  });
  const horizonGround = new THREE.Mesh(horizonGeo, horizonMat);
  horizonGround.rotation.x = -Math.PI / 2;
  horizonGround.position.y = -0.02;
  horizonGround.receiveShadow = true;

  // Road carriageway slab (offset >= 0.02 from horizon to avoid Z-fighting)
  const roadGeo = new THREE.BoxGeometry(12.5, 0.18, 12.5);
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltAlbedo,
    roughnessMap: textures.asphaltRoughness,
    roughness: 0.88,
    metalness: 0.04,
  });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.position.y = -0.09;
  road.receiveShadow = true;
  tagExplodePart(road, 0, -0.45, 0);

  // Sub-base gravel cutaway layer beneath road
  const subBaseGeo = new THREE.BoxGeometry(12.3, 0.22, 12.3);
  const subBaseMat = new THREE.MeshStandardMaterial({
    color: 0x785d44,
    roughness: 0.96,
    metalness: 0.0,
  });
  const subBase = new THREE.Mesh(subBaseGeo, subBaseMat);
  subBase.position.y = -0.32;
  subBase.receiveShadow = true;
  tagExplodePart(subBase, 0, -1.05, 0);

  // Raised pedestrian footpath
  const pathGeo = new THREE.BoxGeometry(3.4, 0.24, 12.5);
  const pathMat = new THREE.MeshStandardMaterial({
    map: textures.concreteAlbedo,
    roughness: 0.82,
    metalness: 0.02,
  });
  const footpath = new THREE.Mesh(pathGeo, pathMat);
  footpath.position.set(-4.55, 0.12, 0);
  footpath.receiveShadow = true;
  footpath.castShadow = true;
  tagExplodePart(footpath, -0.45, 0.25, 0);

  // Painted yellow/black Indian roadside kerb
  const kerbGeo = new THREE.BoxGeometry(0.28, 0.26, 12.5);
  const kerbMat = new THREE.MeshStandardMaterial({
    map: textures.hazardStripe,
    roughness: 0.52,
    metalness: 0.05,
  });
  const kerb = new THREE.Mesh(kerbGeo, kerbMat);
  kerb.position.set(-2.72, 0.13, 0);
  kerb.receiveShadow = true;
  kerb.castShadow = true;
  tagExplodePart(kerb, -0.22, 0.4, 0);

  baseGroup.add(horizonGround, road, subBase, footpath, kerb);
  return baseGroup;
}

function buildOpenManholeModel(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  // 1. Subterranean concrete shaft cylinder
  const shaftGeo = new THREE.CylinderGeometry(0.72, 0.72, 1.4, 32, 1, true);
  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.92,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.set(-0.6, -0.55, 0);
  tagExplodePart(shaft, 0, -0.6, 0);

  // 2. Dark pit void bottom
  const voidGeo = new THREE.CircleGeometry(0.71, 32);
  const voidMat = new THREE.MeshStandardMaterial({
    color: 0x090d14,
    roughness: 0.95,
    metalness: 0.0,
  });
  const pitVoid = new THREE.Mesh(voidGeo, voidMat);
  pitVoid.rotation.x = -Math.PI / 2;
  pitVoid.position.set(-0.6, 0.025, 0);

  // 3. Fractured cast-iron & RCC rim collar
  const collarGeo = new THREE.TorusGeometry(0.78, 0.11, 14, 36);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.45,
    metalness: 0.72,
  });
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(-0.6, 0.08, 0);
  collar.castShadow = true;
  collar.receiveShadow = true;
  tagExplodePart(collar, 0, 0.65, 0);

  // 4. Displaced broken manhole cover slab leaning beside collar
  const coverShape = new THREE.Shape();
  coverShape.absarc(0, 0, 0.7, 0.25, Math.PI * 1.9, false);
  coverShape.lineTo(0.25, -0.08);
  coverShape.closePath();
  const coverGeo = new THREE.ExtrudeGeometry(coverShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  coverGeo.computeTangents();
  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.32,
    metalness: 0.85,
  });
  const displacedCover = new THREE.Mesh(coverGeo, coverMat);
  displacedCover.rotation.set(-Math.PI / 2 + 0.18, 0, 0.4);
  displacedCover.position.set(0.62, 0.14, 0.45);
  displacedCover.castShadow = true;
  tagExplodePart(displacedCover, 0.65, 0.85, 0.3);

  // 5. Safety cones + steel barricade bar
  const cone1 = createSafetyCone(textures);
  cone1.position.set(-1.65, 0, 1.05);
  tagExplodePart(cone1, -0.45, 0.55, 0.45);

  const cone2 = createSafetyCone(textures);
  cone2.position.set(0.55, 0, -1.1);
  tagExplodePart(cone2, 0.45, 0.55, -0.45);

  const barGeo = new THREE.BoxGeometry(2.6, 0.16, 0.06);
  const barMat = new THREE.MeshStandardMaterial({
    map: textures.hazardStripe,
    roughness: 0.35,
    metalness: 0.25,
  });
  const barricadeBar = new THREE.Mesh(barGeo, barMat);
  barricadeBar.position.set(-0.55, 0.52, -0.02);
  barricadeBar.rotation.y = 0.76;
  barricadeBar.castShadow = true;
  tagExplodePart(barricadeBar, 0, 1.15, 0);

  // Contact shadow grounding
  const contactGeo = new THREE.PlaneGeometry(3.8, 3.8);
  const contactMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.45,
  });
  const contactPlane = new THREE.Mesh(contactGeo, contactMat);
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.set(-0.5, 0.02, 0);

  group.add(shaft, pitVoid, collar, displacedCover, cone1, cone2, barricadeBar, contactPlane);
  return group;
}

function buildExposedWiresModel(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  // 1. Concrete plinth base on footpath
  const plinthGeo = new THREE.BoxGeometry(1.4, 0.32, 1.1);
  const plinthMat = new THREE.MeshStandardMaterial({
    map: textures.concreteAlbedo,
    roughness: 0.88,
    metalness: 0.02,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.set(-3.4, 0.4, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  tagExplodePart(plinth, 0, 0.2, 0);

  // 2. Corroded steel utility pole
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.14, 3.8, 16);
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.42,
    metalness: 0.78,
  });
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.set(-3.4, 2.46, -0.2);
  pole.castShadow = true;
  tagExplodePart(pole, -0.25, 0.65, -0.25);

  // 3. Open steel feeder box enclosure
  const cabinetGeo = new THREE.BoxGeometry(0.95, 1.32, 0.58);
  const cabinetMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.48,
    metalness: 0.72,
  });
  const cabinet = new THREE.Mesh(cabinetGeo, cabinetMat);
  cabinet.position.set(-3.4, 1.24, 0.08);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  tagExplodePart(cabinet, 0, 0.5, 0);

  // 4. Hinged open steel door swung outward
  const doorGeo = new THREE.BoxGeometry(0.9, 1.26, 0.06);
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.44,
    metalness: 0.78,
  });
  const openDoor = new THREE.Mesh(doorGeo, doorMat);
  openDoor.position.set(-2.58, 1.24, 0.68);
  openDoor.rotation.y = -0.95;
  openDoor.castShadow = true;
  tagExplodePart(openDoor, 0.65, 0.5, 0.45);

  // 5. Internal copper busbars & warning breaker plate
  const breakerGroup = new THREE.Group();
  const backplate = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 1.04, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.3 })
  );
  breakerGroup.add(backplate);

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.25,
    metalness: 0.92,
  });
  for (let i = -1; i <= 1; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.75, 0.08), copperMat);
    bar.position.set(i * 0.21, 0, 0.06);
    breakerGroup.add(bar);
  }
  breakerGroup.position.set(-3.4, 1.24, 0.35);
  tagExplodePart(breakerGroup, 0, 0.5, 0.55);

  // 6. Sagging live cables (TubeGeometry) hanging toward road
  const cableCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.55, 1.55, 0.38),
      new THREE.Vector3(-2.75, 0.78, 0.85),
      new THREE.Vector3(-1.95, 0.52, 0.55),
      new THREE.Vector3(-1.45, 0.92, 0.22),
      new THREE.Vector3(-3.18, 1.05, 0.38),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.22, 1.38, 0.4),
      new THREE.Vector3(-2.45, 0.62, 0.95),
      new THREE.Vector3(-1.65, 0.42, 0.15),
      new THREE.Vector3(-3.38, 0.85, 0.38),
    ]),
  ];

  const cableColors = [0xdc2626, 0xfacc15];
  cableCurves.forEach((curve, idx) => {
    const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.032, 10, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: cableColors[idx],
      roughness: 0.38,
      metalness: 0.1,
    });
    const cableMesh = new THREE.Mesh(tubeGeo, tubeMat);
    cableMesh.castShadow = true;
    tagExplodePart(cableMesh, 0.45, 0.2, 0.6);
    group.add(cableMesh);
  });

  // 7. High-voltage danger sign on cabinet side
  const signGeo = new THREE.BoxGeometry(0.45, 0.32, 0.03);
  const signMat = new THREE.MeshStandardMaterial({
    map: textures.hazardStripe,
    roughness: 0.3,
    metalness: 0.15,
  });
  const sign = new THREE.Mesh(signGeo, signMat);
  sign.position.set(-2.9, 1.65, 0.08);
  sign.rotation.y = Math.PI / 2;
  tagExplodePart(sign, 0.4, 0.7, 0);

  const cone = createSafetyCone(textures);
  cone.position.set(-2.05, 0, 1.05);
  tagExplodePart(cone, 0.3, 0.35, 0.4);

  group.add(plinth, pole, cabinet, openDoor, breakerGroup, sign, cone);
  return group;
}

function buildPotholeModel(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  // 1. Fractured asphalt crater rim extruded ring
  const outer = new THREE.Shape();
  outer.absellipse(0, 0, 1.45, 1.05, 0, Math.PI * 2, false, 0);
  const inner = new THREE.Path();
  inner.absellipse(0.05, -0.03, 1.02, 0.72, 0, Math.PI * 2, true, 0);
  outer.holes.push(inner);

  const rimGeo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  rimGeo.computeTangents();
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    roughness: 0.92,
    metalness: 0.04,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = -Math.PI / 2;
  rim.position.set(0.35, 0.02, 0);
  rim.castShadow = true;
  rim.receiveShadow = true;
  tagExplodePart(rim, 0, 0.5, 0);

  // 2. Glossy rainwater puddle inside crater (contrasting low roughness)
  const puddleGeo = new THREE.CircleGeometry(0.96, 36);
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4d63,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const puddle = new THREE.Mesh(puddleGeo, puddleMat);
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.set(1.04, 0.72, 1);
  puddle.position.set(0.4, 0.035, -0.02);
  puddle.receiveShadow = true;
  tagExplodePart(puddle, 0, 0.95, 0);

  // 3. Exposed gravel chunks around pothole lip (InstancedMesh for crisp debris)
  const stoneGeo = new THREE.DodecahedronGeometry(0.065, 0);
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.9,
    metalness: 0.02,
  });
  const stoneCount = 24;
  const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, stoneCount);
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  for (let i = 0; i < stoneCount; i++) {
    const angle = (i / stoneCount) * Math.PI * 2;
    const radius = 1.08 + ((i * 37) % 10) * 0.035;
    dummy.position.set(
      0.38 + Math.cos(angle) * radius * 1.25,
      0.045,
      Math.sin(angle) * radius * 0.9
    );
    dummy.rotation.set(i * 0.4, i * 0.7, 0);
    const s = 0.75 + ((i * 19) % 10) * 0.05;
    dummy.scale.set(s, s * 0.65, s);
    dummy.updateMatrix();
    stones.setMatrixAt(i, dummy.matrix);
    tintColor.setHSL(0.58, 0.08, 0.32 + ((i * 13) % 10) * 0.02);
    stones.setColorAt(i, tintColor);
  }
  stones.instanceMatrix.needsUpdate = true;
  if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
  stones.computeBoundingSphere();
  stones.castShadow = true;
  tagExplodePart(stones, 0, 0.75, 0);

  // 4. Warning cone & reflective road stud
  const cone = createSafetyCone(textures);
  cone.position.set(1.95, 0, -0.85);
  tagExplodePart(cone, 0.45, 0.45, -0.35);

  const studGeo = new THREE.BoxGeometry(0.18, 0.04, 0.18);
  const studMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.5,
  });
  const roadStud = new THREE.Mesh(studGeo, studMat);
  roadStud.position.set(-1.35, 0.03, 0.85);
  tagExplodePart(roadStud, -0.3, 0.35, 0.25);

  group.add(rim, puddle, stones, cone, roadStud);
  return group;
}

function buildBrokenStreetlightModel(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  // 1. Cast-iron mounting flange & bent anchor bolts on footpath
  const flangeGeo = new THREE.CylinderGeometry(0.28, 0.32, 0.12, 8);
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.82,
  });
  const flange = new THREE.Mesh(flangeGeo, ironMat);
  flange.position.set(-3.35, 0.3, 0);
  flange.castShadow = true;
  tagExplodePart(flange, 0, 0.2, 0);

  // Tilted pole sub-assembly (leaning 14 degrees toward road)
  const polePivot = new THREE.Group();
  polePivot.position.set(-3.35, 0.36, 0);
  polePivot.rotation.z = -0.24;

  // 2. Tapered octagonal streetlight mast
  const mastGeo = new THREE.CylinderGeometry(0.075, 0.145, 4.4, 8);
  const mastMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.34,
    metalness: 0.84,
  });
  const mast = new THREE.Mesh(mastGeo, mastMat);
  mast.position.y = 2.2;
  mast.castShadow = true;
  tagExplodePart(mast, 0, 0.55, 0);

  // 3. Curved cantilever luminaire arm (TubeGeometry)
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 4.35, 0),
    new THREE.Vector3(0.55, 4.78, 0),
    new THREE.Vector3(1.45, 4.88, 0),
    new THREE.Vector3(1.95, 4.72, 0),
  ]);
  const armGeo = new THREE.TubeGeometry(armCurve, 24, 0.052, 10, false);
  const arm = new THREE.Mesh(armGeo, mastMat);
  arm.castShadow = true;
  tagExplodePart(arm, 0.4, 0.9, 0);

  // 4. Shattered luminaire hood dangling at angle + exposed cracked diffuser
  const hoodGroup = new THREE.Group();
  hoodGroup.position.set(1.95, 4.65, 0);
  hoodGroup.rotation.set(0.25, 0, -0.52);

  const hoodGeo = new THREE.BoxGeometry(0.68, 0.14, 0.34);
  const hoodMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.72,
  });
  const hood = new THREE.Mesh(hoodGeo, hoodMat);
  hood.castShadow = true;

  const lensGeo = new THREE.BoxGeometry(0.54, 0.06, 0.26);
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.1,
  });
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.position.y = -0.09;

  hoodGroup.add(hood, lens);
  tagExplodePart(hoodGroup, 0.75, 1.1, 0.2);

  // 5. Base inspection plate popped open
  const hatchGeo = new THREE.BoxGeometry(0.18, 0.38, 0.04);
  const hatch = new THREE.Mesh(hatchGeo, ironMat);
  hatch.position.set(0.15, 0.65, 0.08);
  hatch.rotation.y = 0.6;
  tagExplodePart(hatch, 0.35, 0.3, 0.35);

  polePivot.add(mast, arm, hoodGroup, hatch);

  const cone = createSafetyCone(textures);
  cone.position.set(-2.1, 0, 0.9);
  tagExplodePart(cone, 0.3, 0.35, 0.35);

  group.add(flange, polePivot, cone);
  return group;
}

export function buildHazardSceneAssembly(
  modelId: HazardModelId,
  textures: ProceduralTextureSet
): THREE.Group {
  const root = new THREE.Group();
  const streetBase = createStreetBase(textures);
  root.add(streetBase);

  let hazardGroup: THREE.Group;
  switch (modelId) {
    case 'open-manhole':
      hazardGroup = buildOpenManholeModel(textures);
      break;
    case 'exposed-wires':
      hazardGroup = buildExposedWiresModel(textures);
      break;
    case 'pothole':
      hazardGroup = buildPotholeModel(textures);
      break;
    case 'broken-streetlight':
      hazardGroup = buildBrokenStreetlightModel(textures);
      break;
  }

  root.add(hazardGroup);
  return root;
}
