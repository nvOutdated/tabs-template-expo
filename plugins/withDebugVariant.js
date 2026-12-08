const fs = require('fs');
const path = require('path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

// debug 构建使用独立应用名和应用 ID，便于与发行版同时安装
module.exports = function withDebugVariant(config) {
  config = withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('applicationIdSuffix')) {
      contents = contents.replace(
        /(debug\s*\{\s*\n\s*signingConfig signingConfigs\.debug)/,
        '$1\n            applicationIdSuffix ".dev"'
      );
      cfg.modResults.contents = contents;
    }
    return cfg;
  });

  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const dir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'src',
        'debug',
        'res',
        'values'
      );
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'strings.xml'),
        `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="app_name">develop</string>
</resources>
`
      );
      return cfg;
    },
  ]);
};
