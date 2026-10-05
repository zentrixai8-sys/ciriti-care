import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'fs';
import path from 'path';

// Node.js FileReader polyfill for GLTFExporter
if (typeof global.FileReader === 'undefined') {
  global.FileReader = class FileReader {
    constructor() {
      this.listeners = {};
    }
    addEventListener(event, callback) {
      if (!this.listeners[event]) this.listeners[event] = [];
      this.listeners[event].push(callback);
    }
    dispatch(event, e) {
      if (this['on' + event]) this['on' + event](e);
      if (this.listeners[event]) {
        this.listeners[event].forEach((cb) => cb(e));
      }
    }
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        this.dispatch('load', { target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const base64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${base64}`;
        this.dispatch('load', { target: this });
      });
    }
  };
}

// Setup output directory
const outDir = path.resolve('public', 'models');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}
const outPath = path.join(outDir, 'cvent1200t.glb');

// Create Three scene
const scene = new THREE.Scene();
scene.name = 'Cardiolabs_Cvent_1200T_ICU_Ventilator';

// Materials
const matWhitePolymer = new THREE.MeshStandardMaterial({
  color: 0xFAFAFA,
  roughness: 0.25,
  metalness: 0.1,
  name: 'Medical_Polymer_White'
});

const matDarkSlate = new THREE.MeshStandardMaterial({
  color: 0x1E293B,
  roughness: 0.35,
  metalness: 0.2,
  name: 'Slate_Enclosure'
});

const matChrome = new THREE.MeshStandardMaterial({
  color: 0xE2E8F0,
  roughness: 0.15,
  metalness: 0.9,
  name: 'Stainless_Steel'
});

const matGoldSensor = new THREE.MeshStandardMaterial({
  color: 0xD97706,
  roughness: 0.2,
  metalness: 0.85,
  name: 'Swiss_CMOSens_Gold'
});

const matCyanAccent = new THREE.MeshStandardMaterial({
  color: 0x0891B2,
  roughness: 0.3,
  metalness: 0.3,
  name: 'Cyan_Medical_Trim'
});

const matRubberBlack = new THREE.MeshStandardMaterial({
  color: 0x0F172A,
  roughness: 0.8,
  metalness: 0.05,
  name: 'Rubber_Antistatic'
});

const matScreenGlass = new THREE.MeshStandardMaterial({
  color: 0x030712,
  roughness: 0.1,
  metalness: 0.5,
  emissive: 0x064E3B,
  emissiveIntensity: 0.4,
  name: 'Screen_Glass'
});

const matAlarmBar = new THREE.MeshStandardMaterial({
  color: 0x10B981,
  roughness: 0.2,
  metalness: 0.1,
  emissive: 0x10B981,
  emissiveIntensity: 0.8,
  name: 'Alarm_Bar_Green'
});

const root = new THREE.Group();
root.name = 'Cvent_1200T_Assembly';
scene.add(root);

// ── 1. MOBILE TROLLEY BASE ──
const baseGroup = new THREE.Group();
baseGroup.name = 'Mobile_Trolley_Base';
root.add(baseGroup);

// Castor wheels (4 antistatic hospital wheels)
const wheelGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16);
const wheelPositions = [
  [-0.24, 0.045, -0.24],
  [0.24, 0.045, -0.24],
  [-0.24, 0.045, 0.24],
  [0.24, 0.045, 0.24]
];

wheelPositions.forEach((pos, idx) => {
  const wheel = new THREE.Mesh(wheelGeo, matRubberBlack);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(pos[0], pos[1], pos[2]);
  wheel.name = `Castor_Wheel_${idx + 1}`;
  baseGroup.add(wheel);

  // Wheel fork bracket
  const forkGeo = new THREE.BoxGeometry(0.04, 0.06, 0.04);
  const fork = new THREE.Mesh(forkGeo, matChrome);
  fork.position.set(pos[0], pos[1] + 0.035, pos[2]);
  baseGroup.add(fork);
});

// Trolley star/X cross base
const crossBarX = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.09), matChrome);
crossBarX.position.y = 0.09;
baseGroup.add(crossBarX);

const crossBarZ = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.56), matChrome);
crossBarZ.position.y = 0.09;
baseGroup.add(crossBarZ);

// Base center cap
const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.04, 24), matCyanAccent);
baseCap.position.y = 0.12;
baseGroup.add(baseCap);

// ── 2. VERTICAL COLUMN & COMPRESSOR HOUSING ──
const column = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.65, 24), matChrome);
column.position.y = 0.45;
baseGroup.add(column);

// AF-12 Silent Compressor lower box
const compBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.32), matWhitePolymer);
compBox.position.set(0, 0.26, 0);
baseGroup.add(compBox);

// Compressor vents
for (let i = -0.08; i <= 0.08; i += 0.04) {
  const vent = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.01), matDarkSlate);
  vent.position.set(0, 0.26 + i, 0.162);
  baseGroup.add(vent);
}

// ── 3. MAIN VENTILATOR UNIT (UPPER CONSOLE) ──
const unitGroup = new THREE.Group();
unitGroup.position.set(0, 0.85, 0);
unitGroup.name = 'Ventilator_Main_Unit';
root.add(unitGroup);

// Main chassis box with rounded profile
const chassisGeo = new THREE.BoxGeometry(0.42, 0.32, 0.36);
const chassis = new THREE.Mesh(chassisGeo, matWhitePolymer);
chassis.name = 'Chassis_Body';
unitGroup.add(chassis);

// Bottom trim band (Cyan)
const chassisTrim = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.02, 0.37), matCyanAccent);
chassisTrim.position.y = -0.15;
unitGroup.add(chassisTrim);

// Side ventilation grilles
[-0.212, 0.212].forEach((xPos) => {
  for (let z = -0.08; z <= 0.08; z += 0.04) {
    const sideSlot = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.16, 0.016), matDarkSlate);
    sideSlot.position.set(xPos, 0.02, z);
    unitGroup.add(sideSlot);
  }
});

// Rear gas supply inputs (O2 and Medical Air DISS connectors)
const gasO2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 16), matCyanAccent);
gasO2.rotation.x = Math.PI / 2;
gasO2.position.set(-0.08, -0.05, -0.19);
unitGroup.add(gasO2);

const gasAir = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 16), matChrome);
gasAir.rotation.x = Math.PI / 2;
gasAir.position.set(0.08, -0.05, -0.19);
unitGroup.add(gasAir);

// ── 4. EXHALATION & INSPIRATION VALVE MODULE ──
const valveGroup = new THREE.Group();
valveGroup.position.set(0, -0.06, 0.19);
valveGroup.name = 'Exhalation_Valve_Module';
unitGroup.add(valveGroup);

// Valve mounting plate
const valvePlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.03), matDarkSlate);
valveGroup.add(valvePlate);

// Inspiratory Port (Left)
const inspPort = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.05, 20), matCyanAccent);
inspPort.rotation.x = Math.PI / 2;
inspPort.position.set(-0.06, 0, 0.025);
valveGroup.add(inspPort);

// Expiratory Port & Heated Module (Right)
const expPort = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.05, 20), matChrome);
expPort.rotation.x = Math.PI / 2;
expPort.position.set(0.06, 0, 0.025);
valveGroup.add(expPort);

// Swiss CMOSens Sensor Ring (Gold)
const sensorRing = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.005, 12, 24), matGoldSensor);
sensorRing.position.set(0.06, 0, 0.045);
valveGroup.add(sensorRing);

// ── 5. 12.1" ROTATABLE TOUCHSCREEN CONSOLE ──
const screenArm = new THREE.Group();
screenArm.position.set(0, 0.18, 0.08);
screenArm.rotation.x = -Math.PI * 0.08; // Ergonomic 15° clinical tilt
screenArm.name = 'Articulated_Touchscreen';
unitGroup.add(screenArm);

// Screen Bezel
const bezelGeo = new THREE.BoxGeometry(0.38, 0.28, 0.035);
const screenBezel = new THREE.Mesh(bezelGeo, matDarkSlate);
screenArm.add(screenBezel);

// 12.1" Active Display Panel
const displayGeo = new THREE.PlaneGeometry(0.33, 0.22);
const displayMesh = new THREE.Mesh(displayGeo, matScreenGlass);
displayMesh.position.set(-0.015, 0.01, 0.018);
screenArm.add(displayMesh);

// Top 360° Alarm Bar (illuminated LED strip)
const alarmBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.012, 0.02), matAlarmBar);
alarmBar.position.set(0, 0.135, 0.012);
screenArm.add(alarmBar);

// Optical Encoder Navigation Dial (Right Knob)
const knobBase = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.018, 24), matChrome);
knobBase.rotation.x = Math.PI / 2;
knobBase.position.set(0.16, -0.06, 0.025);
screenArm.add(knobBase);

const knobRing = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 12, 24), matCyanAccent);
knobRing.position.set(0.16, -0.06, 0.035);
screenArm.add(knobRing);

// Membrane Keys below knob
for (let k = 0; k < 3; k++) {
  const key = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.012, 0.005), matWhitePolymer);
  key.position.set(0.16, -0.01 + k * 0.025, 0.02);
  screenArm.add(key);
}

// ── 6. CIRCUIT SUPPORT ARM & HUMIDIFIER BRACKET ──
const armGroup = new THREE.Group();
armGroup.position.set(-0.21, 0, 0);
unitGroup.add(armGroup);

const armSegment1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 16), matChrome);
armSegment1.rotation.z = Math.PI / 6;
armSegment1.position.set(-0.08, 0.15, 0.05);
armGroup.add(armSegment1);

const armJoint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 16), matCyanAccent);
armJoint.position.set(-0.16, 0.3, 0.05);
armGroup.add(armJoint);

// Center the entire model vertically
root.position.y = 0.05;

const gltfOutPath = path.join(outDir, 'cvent1200t.gltf');
const exporter = new GLTFExporter();
try {
  const gltf = await exporter.parseAsync(scene, { binary: false });
  fs.writeFileSync(gltfOutPath, JSON.stringify(gltf, null, 2));
  console.log(`GLTF Model successfully created at: ${gltfOutPath} (${fs.statSync(gltfOutPath).size} bytes)`);
} catch (err) {
  console.error('Error generating GLTF:', err);
  process.exit(1);
}
