const fs = require('fs');
const path = require('path');

const baseDir = path.resolve(__dirname, '..');
const srcDir = path.join(baseDir, 'logo and pic');

const pubLogos = path.join(baseDir, 'public', 'logos');
const pubProducts = path.join(baseDir, 'public', 'products');
const assetLogos = path.join(baseDir, 'src', 'assets', 'logos');
const assetProducts = path.join(baseDir, 'src', 'assets', 'products');

[pubLogos, pubProducts, assetLogos, assetProducts].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const logoMap = {
  'Cardiolabs logo.png': 'cardiolabs.png',
  'Contec Medical.webp': 'contec.webp',
  'Fisher & Paykel.webp': 'fisher_paykel.webp',
  'Fujifilm-Logo.png': 'fujifilm.png',
  'Life Line Logo.jpg.jpeg': 'lifeline.jpg',
  'medinain.jpg.jpeg': 'medinain.jpg',
  'Nebula Logo.webp': 'nebula.webp',
  'Plenumtek logo.webp': 'plenumtek.webp',
  'shalya-logo.png': 'shalya.png',
  'Yonker-Logo.webp': 'yonker.webp',
  'Youwell Logo.jpg.jpeg': 'youwell.jpg',
  'zeal-logo-ctc-ver14.jpg.jpeg': 'zeal.jpg',
};

const prodMap = {
  'Cardiolabs Ventilator.png': 'cardiolabs_cvent1200t_ventilator_real.png',
  'Briovent Ventilator.webp': 'briovent_r2_icu_ventilator_real.webp',
  'L108-Ventilator.jpg.jpeg': 'l108_turbine_icu_ventilator_real.jpg',
  'Airvo3 HFNC Device.jpg.jpeg': 'airvo3_device_real.jpg',
  'Airvo3 HFNC.png': 'airvo3_hfnc_transparent.png',
  'Airvo2 HFNC Device.webp': 'airvo2_hfnc_device_real.webp',
  'crest-syringe-pump.webp': 'crest_syringe_infusion_pump.webp',
};

console.log('Copying logos...');
for (const [orig, target] of Object.entries(logoMap)) {
  const fileSrc = path.join(srcDir, orig);
  if (fs.existsSync(fileSrc)) {
    fs.copyFileSync(fileSrc, path.join(pubLogos, target));
    fs.copyFileSync(fileSrc, path.join(assetLogos, target));
    console.log(`[LOGO] ${orig} -> ${target}`);
  } else {
    console.warn(`[MISSING LOGO] ${orig}`);
  }
}

console.log('Copying product images...');
for (const [orig, target] of Object.entries(prodMap)) {
  const fileSrc = path.join(srcDir, orig);
  if (fs.existsSync(fileSrc)) {
    fs.copyFileSync(fileSrc, path.join(pubProducts, target));
    fs.copyFileSync(fileSrc, path.join(assetProducts, target));
    console.log(`[PRODUCT] ${orig} -> ${target}`);
  } else {
    console.warn(`[MISSING PRODUCT] ${orig}`);
  }
}

console.log('Done!');
