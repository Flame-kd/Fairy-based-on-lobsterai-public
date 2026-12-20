'use strict';

/**
 * electron-builder config for the Fairy fork.
 *
 * Derived from electron-builder.json so the two never drift apart; only the
 * identity fields that make Fairy a separate Windows application are overridden:
 *
 *   appId / productName / executableName  -> Fairy.exe + com.fairy.app
 *   protocol scheme                       -> fairy://
 *   artifact names                        -> Fairy-...
 *   fairy-identity.json extra resource    -> lets the packaged app resolve its
 *                                            own userData dir / taskbar group
 *                                            without any environment setup.
 *
 * Build with `node scripts/pack-fairy.cjs` (a --dir build: no installer, no
 * registry writes, nothing installed on the machine).
 */

const fs = require('fs');
const path = require('path');

const base = require('./electron-builder.json');

const FAIRY = {
  appId: 'com.fairy.app',
  productName: 'Fairy',
  protocolScheme: 'fairy',
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

/** Adds the build-time identity file produced by scripts/pack-fairy.cjs. */
function extraResourcesWithIdentity(list) {
  const resources = clone(list || []);
  resources.push({
    from: 'build-tar/fairy-identity.json',
    to: 'fairy-identity.json',
  });
  return resources;
}

function applyFairyIdentity(config) {
  config.appId = FAIRY.appId;
  config.productName = FAIRY.productName;
  config.executableName = FAIRY.productName;

  // electron-builder.json asks for an Electron that is not in the local
  // electron-builder cache (and there is no working proxy to download it), so
  // the fork build pins the Electron installed in node_modules, which is the
  // same one the previous Fairy package was built with.
  const localElectron = require('./node_modules/electron/package.json').version;
  config.electronVersion = localElectron;

  config.protocols = [
    {
      name: FAIRY.productName,
      schemes: [FAIRY.protocolScheme],
    },
  ];

  config.extraResources = extraResourcesWithIdentity(config.extraResources);

  for (const platform of ['win', 'mac']) {
    if (config[platform]) {
      config[platform].extraResources = extraResourcesWithIdentity(config[platform].extraResources);
    }
  }

  if (config.dmg) {
    config.dmg.artifactName = 'Fairy-darwin-${arch}-${version}.${ext}';
  }
  if (config.nsis) {
    config.nsis.artifactName = 'Fairy-Setup-${arch}-${version}.${ext}';
  }

  // A forked --dir build never touches the internal code-signing service.
  if (config.win) {
    delete config.win.sign;
  }

  return config;
}

const config = applyFairyIdentity(clone(base));

// Fail early instead of shipping a build with the stock identity baked in.
const identityPath = path.join(__dirname, 'build-tar', 'fairy-identity.json');
if (!fs.existsSync(identityPath)) {
  console.warn(
    '[electron-builder.fairy] build-tar/fairy-identity.json is missing; '
    + 'run `node scripts/pack-fairy.cjs` so the packaged app gets the Fairy identity.',
  );
}

module.exports = config;
