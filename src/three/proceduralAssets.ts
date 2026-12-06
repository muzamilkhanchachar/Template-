import * as THREE from 'three';

export interface ProceduralTextureSet {
  walnutMap: THREE.CanvasTexture;
  walnutRoughness: THREE.CanvasTexture;
  brassRoughness: THREE.CanvasTexture;
  matPaperMap: THREE.CanvasTexture;
  floorMap: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  bokehDustMap: THREE.CanvasTexture;
}

export function createProceduralTextureSet(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Walnut wood grain (albedo sRGB + roughness linear)
  const woodColorCanvas = document.createElement('canvas');
  woodColorCanvas.width = 512;
  woodColorCanvas.height = 512;
  const wcCtx = woodColorCanvas.getContext('2d')!;
  wcCtx.fillStyle = '#4a3020';
  wcCtx.fillRect(0, 0, 512, 512);

  const woodRoughCanvas = document.createElement('canvas');
  woodRoughCanvas.width = 512;
  woodRoughCanvas.height = 512;
  const wrCtx = woodRoughCanvas.getContext('2d')!;
  wrCtx.fillStyle = '#8f8f8f';
  wrCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    const wave = Math.sin(y * 0.09) * 10 + Math.cos(y * 0.23) * 5;
    const tone = Math.floor(38 + (Math.sin(y * 0.14 + wave * 0.05) + 1) * 18);
    wcCtx.fillStyle = `rgb(${tone + 34}, ${tone + 14}, ${tone})`;
    wcCtx.fillRect(0, y, 512, 1);

    const rVal = Math.floor(110 + Math.sin(y * 0.18) * 35);
    wrCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
    wrCtx.fillRect(0, y, 512, 1);
  }
  for (let i = 0; i < 1600; i++) {
    const rx = Math.random() * 512;
    const ry = Math.random() * 512;
    const rw = 24 + Math.random() * 90;
    wcCtx.fillStyle = `rgba(28, 16, 10, ${0.06 + Math.random() * 0.08})`;
    wcCtx.fillRect(rx, ry, rw, 1);
  }

  const walnutMap = new THREE.CanvasTexture(woodColorCanvas);
  walnutMap.colorSpace = THREE.SRGBColorSpace;
  walnutMap.wrapS = THREE.RepeatWrapping;
  walnutMap.wrapT = THREE.RepeatWrapping;
  walnutMap.anisotropy = maxAnisotropy;

  const walnutRoughness = new THREE.CanvasTexture(woodRoughCanvas);
  walnutRoughness.wrapS = THREE.RepeatWrapping;
  walnutRoughness.wrapT = THREE.RepeatWrapping;

  // 2. Brushed antique brass roughness
  const brassCanvas = document.createElement('canvas');
  brassCanvas.width = 256;
  brassCanvas.height = 256;
  const brCtx = brassCanvas.getContext('2d')!;
  brCtx.fillStyle = '#555555';
  brCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const y = Math.random() * 256;
    const v = 50 + Math.floor(Math.random() * 55);
    brCtx.fillStyle = `rgb(${v},${v},${v})`;
    brCtx.fillRect(0, y, 256, 1);
  }
  const brassRoughness = new THREE.CanvasTexture(brassCanvas);
  brassRoughness.wrapS = THREE.RepeatWrapping;
  brassRoughness.wrapT = THREE.RepeatWrapping;

  // 3. Archival cotton-rag mat board paper
  const matCanvas = document.createElement('canvas');
  matCanvas.width = 256;
  matCanvas.height = 256;
  const matCtx = matCanvas.getContext('2d')!;
  matCtx.fillStyle = '#efe7da';
  matCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    matCtx.fillStyle =
      Math.random() > 0.5 ? 'rgba(255,252,246,0.22)' : 'rgba(182,166,144,0.12)';
    matCtx.fillRect(x, y, 2, 2);
  }
  const matPaperMap = new THREE.CanvasTexture(matCanvas);
  matPaperMap.colorSpace = THREE.SRGBColorSpace;
  matPaperMap.anisotropy = maxAnisotropy;

  // 4. Warm gallery limestone / travertine floor
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const flCtx = floorCanvas.getContext('2d')!;
  flCtx.fillStyle = '#26201b';
  flCtx.fillRect(0, 0, 512, 512);

  const floorRoughCanvas = document.createElement('canvas');
  floorRoughCanvas.width = 512;
  floorRoughCanvas.height = 512;
  const flrCtx = floorRoughCanvas.getContext('2d')!;
  flrCtx.fillStyle = '#a8a8a8';
  flrCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const size = 2 + Math.random() * 9;
    flCtx.fillStyle =
      Math.random() > 0.5 ? 'rgba(54, 44, 36, 0.14)' : 'rgba(20, 16, 13, 0.16)';
    flCtx.fillRect(x, y, size, size * 0.6);

    const rv = 135 + Math.floor(Math.random() * 60);
    flrCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.25)`;
    flrCtx.fillRect(x, y, size, size * 0.6);
  }
  // Subtle large stone tile seams
  flCtx.strokeStyle = 'rgba(14, 11, 9, 0.36)';
  flCtx.lineWidth = 2;
  flCtx.strokeRect(1, 1, 254, 254);
  flCtx.strokeRect(257, 257, 254, 254);

  const floorMap = new THREE.CanvasTexture(floorCanvas);
  floorMap.colorSpace = THREE.SRGBColorSpace;
  floorMap.wrapS = THREE.RepeatWrapping;
  floorMap.wrapT = THREE.RepeatWrapping;
  floorMap.repeat.set(8, 8);
  floorMap.anisotropy = maxAnisotropy;

  const floorRoughness = new THREE.CanvasTexture(floorRoughCanvas);
  floorRoughness.wrapS = THREE.RepeatWrapping;
  floorRoughness.wrapT = THREE.RepeatWrapping;
  floorRoughness.repeat.set(8, 8);

  // 5. Soft radial contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const shCtx = shadowCanvas.getContext('2d')!;
  const shGrad = shCtx.createRadialGradient(128, 128, 12, 128, 128, 122);
  shGrad.addColorStop(0, 'rgba(8, 6, 4, 0.72)');
  shGrad.addColorStop(0.55, 'rgba(8, 6, 4, 0.28)');
  shGrad.addColorStop(1, 'rgba(8, 6, 4, 0.0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);

  // 6. Soft dust mote / warm bokeh dot
  const dustCanvas = document.createElement('canvas');
  dustCanvas.width = 64;
  dustCanvas.height = 64;
  const duCtx = dustCanvas.getContext('2d')!;
  const duGrad = duCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  duGrad.addColorStop(0, 'rgba(255, 232, 194, 1.0)');
  duGrad.addColorStop(0.45, 'rgba(244, 200, 140, 0.45)');
  duGrad.addColorStop(1, 'rgba(244, 200, 140, 0.0)');
  duCtx.fillStyle = duGrad;
  duCtx.fillRect(0, 0, 64, 64);
  const bokehDustMap = new THREE.CanvasTexture(dustCanvas);
  bokehDustMap.colorSpace = THREE.SRGBColorSpace;

  return {
    walnutMap,
    walnutRoughness,
    brassRoughness,
    matPaperMap,
    floorMap,
    floorRoughness,
    contactShadowMap,
    bokehDustMap,
  };
}

function createFrameRingShape(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-outerW / 2, -outerH / 2);
  shape.lineTo(outerW / 2, -outerH / 2);
  shape.lineTo(outerW / 2, outerH / 2);
  shape.lineTo(-outerW / 2, outerH / 2);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-innerW / 2, -innerH / 2);
  hole.lineTo(-innerW / 2, innerH / 2);
  hole.lineTo(innerW / 2, innerH / 2);
  hole.lineTo(innerW / 2, -innerH / 2);
  hole.closePath();
  shape.holes.push(hole);

  return shape;
}

function safeComputeTangents(geo: THREE.BufferGeometry): void {
  const pos = geo.attributes.position;
  if (!pos || !geo.attributes.normal || !geo.attributes.uv) {
    return;
  }
  if (!geo.index) {
    const count = pos.count;
    const indices = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
      indices[i] = i;
    }
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
  }
  geo.computeTangents();
}

export interface PortraitMonumentHandle {
  group: THREE.Group;
  photoMaterial: THREE.MeshStandardMaterial;
  photoMesh: THREE.Mesh;
  brassRimMaterial: THREE.MeshPhysicalMaterial;
  focusAnchor: THREE.Vector3;
}

/**
 * Creates an 8-part composite heirloom walnut & brushed-brass portrait monument
 * grounded bottom-center at y = 0.
 */
export function createPortraitMonumentGroup(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): PortraitMonumentHandle {
  const group = new THREE.Group();

  const walnutMat = new THREE.MeshStandardMaterial({
    map: textures.walnutMap,
    roughnessMap: textures.walnutRoughness,
    roughness: 0.62,
    metalness: 0.06,
  });

  const darkBaseMat = new THREE.MeshStandardMaterial({
    color: 0x221812,
    roughness: 0.78,
    metalness: 0.1,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a86a,
    metalness: 0.92,
    roughness: 0.24,
    roughnessMap: textures.brassRoughness,
    anisotropy: 0.75,
    clearcoat: 0.35,
  });

  const matBoardMat = new THREE.MeshStandardMaterial({
    map: textures.matPaperMap,
    color: 0xf4ede1,
    roughness: 0.94,
    metalness: 0.0,
  });

  // 1. Contact shadow plane grounded at y = 0.004
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.004;
  group.add(contactShadow);

  // 2. Sculpted tiered plinth base (LatheGeometry, bottom at y = 0)
  const plinthPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.46, 0.055),
    new THREE.Vector2(0.41, 0.075),
    new THREE.Vector2(0.38, 0.13),
    new THREE.Vector2(0.28, 0.16),
    new THREE.Vector2(0.22, 0.18),
    new THREE.Vector2(0.0, 0.18),
  ];
  const plinthGeo = new THREE.LatheGeometry(plinthPoints, 32);
  safeComputeTangents(plinthGeo);
  const plinthMesh = new THREE.Mesh(plinthGeo, darkBaseMat);
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);

  // 3. Fluted walnut pedestal column
  const columnGeo = new THREE.CylinderGeometry(0.115, 0.145, 0.84, 24);
  const columnMesh = new THREE.Mesh(columnGeo, walnutMat);
  columnMesh.position.y = 0.18 + 0.42;
  columnMesh.castShadow = true;
  columnMesh.receiveShadow = true;
  group.add(columnMesh);

  // 4. Turned brass collar & cradle bracket
  const collarPoints = [
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.17, 0.01),
    new THREE.Vector2(0.19, 0.045),
    new THREE.Vector2(0.14, 0.075),
    new THREE.Vector2(0.14, 0.11),
    new THREE.Vector2(0.0, 0.11),
  ];
  const collarGeo = new THREE.LatheGeometry(collarPoints, 28);
  safeComputeTangents(collarGeo);
  const collarMesh = new THREE.Mesh(collarGeo, brassMat);
  collarMesh.position.y = 1.01;
  collarMesh.castShadow = true;
  group.add(collarMesh);

  // Frame assembly pivot centered at portrait eye height (y = 1.88)
  const frameHead = new THREE.Group();
  frameHead.position.set(0, 1.88, 0);
  frameHead.rotation.x = -0.04; // subtle welcoming upward tilt
  group.add(frameHead);

  // 5. Outer beveled walnut portrait frame (3:4 portrait proportion)
  const outerShape = createFrameRingShape(1.36, 1.72, 1.12, 1.48);
  const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  safeComputeTangents(outerGeo);
  const outerFrame = new THREE.Mesh(outerGeo, walnutMat);
  outerFrame.position.z = -0.02;
  outerFrame.castShadow = true;
  outerFrame.receiveShadow = true;
  frameHead.add(outerFrame);

  // 6. Inner brushed brass fillet liner
  const innerShape = createFrameRingShape(1.13, 1.49, 1.04, 1.4);
  const innerGeo = new THREE.ExtrudeGeometry(innerShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  safeComputeTangents(innerGeo);
  const brassFillet = new THREE.Mesh(innerGeo, brassMat);
  brassFillet.position.z = 0.002;
  frameHead.add(brassFillet);

  // 7. Archival cotton mat board + walnut backing board
  const backingMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 1.66, 0.025),
    darkBaseMat,
  );
  backingMesh.position.z = -0.03;
  backingMesh.castShadow = true;
  frameHead.add(backingMesh);

  const matBoardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 1.44, 0.016),
    matBoardMat,
  );
  matBoardMesh.position.z = -0.005;
  matBoardMesh.receiveShadow = true;
  frameHead.add(matBoardMesh);

  // 8. Recessed portrait photograph / video surface
  const photoMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.0,
    emissive: new THREE.Color(0x221a14),
    emissiveIntensity: 0.24,
  });
  const photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.24), photoMaterial);
  photoMesh.position.z = 0.008;
  photoMesh.receiveShadow = true;
  frameHead.add(photoMesh);

  // 9. Museum anti-reflective glass cover
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8ee,
    metalness: 0.0,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: isSoftwareGl ? 0.12 : 0.16,
    depthWrite: false,
    ior: 1.5,
  });
  const glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.4), glassMat);
  glassMesh.position.z = 0.028;
  glassMesh.renderOrder = 2;
  frameHead.add(glassMesh);

  return {
    group,
    photoMaterial,
    photoMesh,
    brassRimMaterial: brassMat,
    focusAnchor: new THREE.Vector3(0, 1.88, 0.1),
  };
}

export interface BrassLanternHandle {
  group: THREE.Group;
  flameMesh: THREE.Mesh;
  pointLight: THREE.PointLight;
}

/**
 * Creates a 6-part composite antique brass memorial lantern grounded at y = 0.
 */
export function createBrassLanternGroup(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): BrassLanternHandle {
  const group = new THREE.Group();

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc99c5e,
    metalness: 0.9,
    roughness: 0.26,
    roughnessMap: textures.brassRoughness,
    anisotropy: 0.7,
  });

  const waxMat = new THREE.MeshStandardMaterial({
    color: 0xf4e8d4,
    roughness: 0.82,
    metalness: 0.0,
    emissive: new THREE.Color(0x3a200a),
    emissiveIntensity: 0.3,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffeacc,
    roughness: 0.12,
    metalness: 0.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.22 : 0.26,
    depthWrite: false,
    clearcoat: 1.0,
  });

  // 1. Contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.65, 0.65),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.004;
  group.add(shadow);

  // 2. Stepped brass base (LatheGeometry)
  const basePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.16, 0),
    new THREE.Vector2(0.16, 0.025),
    new THREE.Vector2(0.13, 0.045),
    new THREE.Vector2(0.12, 0.06),
    new THREE.Vector2(0, 0.06),
  ];
  const baseGeo = new THREE.LatheGeometry(basePts, 24);
  safeComputeTangents(baseGeo);
  const baseMesh = new THREE.Mesh(baseGeo, brassMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // 3. Four corner brass struts
  const strutGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.34, 10);
  const strutRadius = 0.11;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const strut = new THREE.Mesh(strutGeo, brassMat);
    strut.position.set(
      Math.cos(angle) * strutRadius,
      0.06 + 0.17,
      Math.sin(angle) * strutRadius,
    );
    strut.castShadow = true;
    group.add(strut);
  }

  // 4. Glass sleeve
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.32, 24, 1, true), glassMat);
  sleeve.position.y = 0.23;
  sleeve.renderOrder = 3;
  group.add(sleeve);

  // 5. Roof cap + ring finial
  const capPts = [
    new THREE.Vector2(0.15, 0),
    new THREE.Vector2(0.15, 0.02),
    new THREE.Vector2(0.07, 0.08),
    new THREE.Vector2(0.025, 0.1),
    new THREE.Vector2(0, 0.1),
  ];
  const capGeo = new THREE.LatheGeometry(capPts, 24);
  const capMesh = new THREE.Mesh(capGeo, brassMat);
  capMesh.position.y = 0.4;
  capMesh.castShadow = true;
  group.add(capMesh);

  const finialRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 10, 20), brassMat);
  finialRing.position.y = 0.525;
  group.add(finialRing);

  // 6. Beeswax candle + glowing teardrop flame
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.16, 18), waxMat);
  candle.position.y = 0.06 + 0.08;
  group.add(candle);

  const flamePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.016, 0.015),
    new THREE.Vector2(0.012, 0.04),
    new THREE.Vector2(0, 0.065),
  ];
  const flameMesh = new THREE.Mesh(
    new THREE.LatheGeometry(flamePts, 14),
    new THREE.MeshBasicMaterial({ color: 0xffc978 }),
  );
  flameMesh.position.y = 0.22;
  group.add(flameMesh);

  const pointLight = new THREE.PointLight(0xffb86b, 1.35, 5.2, 2);
  pointLight.position.set(0, 0.27, 0);
  group.add(pointLight);

  return { group, flameMesh, pointLight };
}

/**
 * Creates a 4-part composite ceramic vase & organic olive-branch arrangement grounded at y = 0.
 */
export function createBotanicalVaseGroup(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xd8cec0,
    roughness: 0.72,
    metalness: 0.04,
  });

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x5c4a38,
    roughness: 0.88,
    metalness: 0.0,
  });

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x7e8a6b,
    roughness: 0.68,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  // 1. Contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.7),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.004;
  group.add(shadow);

  // 2. Lathe ceramic vessel
  const vasePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.17, 0.14),
    new THREE.Vector2(0.15, 0.29),
    new THREE.Vector2(0.08, 0.39),
    new THREE.Vector2(0.1, 0.44),
    new THREE.Vector2(0.075, 0.44),
    new THREE.Vector2(0.065, 0.36),
    new THREE.Vector2(0, 0.35),
  ];
  const vaseGeo = new THREE.LatheGeometry(vasePts, 28);
  const vaseMesh = new THREE.Mesh(vaseGeo, ceramicMat);
  vaseMesh.castShadow = true;
  vaseMesh.receiveShadow = true;
  group.add(vaseMesh);

  // 3. Curved TubeGeometry stems
  const stemConfigs = [
    [new THREE.Vector3(0, 0.35, 0), new THREE.Vector3(-0.08, 0.62, 0.04), new THREE.Vector3(-0.18, 0.92, 0.08)],
    [new THREE.Vector3(0, 0.35, 0), new THREE.Vector3(0.09, 0.64, -0.04), new THREE.Vector3(0.17, 0.98, -0.05)],
    [new THREE.Vector3(0, 0.35, 0), new THREE.Vector3(0.01, 0.68, 0.06), new THREE.Vector3(0.03, 1.05, 0.1)],
  ];

  const leafPositions: { pos: THREE.Vector3; rot: THREE.Euler; scale: number }[] = [];
  stemConfigs.forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.008, 8, false);
    const stemMesh = new THREE.Mesh(tubeGeo, stemMat);
    stemMesh.castShadow = true;
    group.add(stemMesh);

    for (let i = 0; i < 8; i++) {
      const t = 0.38 + (i / 8) * 0.6;
      const p = curve.getPoint(t);
      const side = i % 2 === 0 ? 1 : -1;
      leafPositions.push({
        pos: p.clone().add(new THREE.Vector3(side * 0.025, 0.01, 0)),
        rot: new THREE.Euler(0.35 * side, i * 0.8, side * 0.7),
        scale: 0.8 + (i % 3) * 0.14,
      });
    }
  });

  // 4. Instanced olive leaves
  const leafGeo = new THREE.SphereGeometry(0.035, 8, 6);
  leafGeo.scale(0.45, 1.35, 0.12);
  const leafInstanced = new THREE.InstancedMesh(leafGeo, leafMat, leafPositions.length);
  const dummy = new THREE.Object3D();
  leafPositions.forEach((lf, idx) => {
    dummy.position.copy(lf.pos);
    dummy.rotation.copy(lf.rot);
    dummy.scale.setScalar(lf.scale);
    dummy.updateMatrix();
    leafInstanced.setMatrixAt(idx, dummy.matrix);
  });
  leafInstanced.instanceMatrix.needsUpdate = true;
  leafInstanced.computeBoundingSphere();
  group.add(leafInstanced);

  return group;
}
