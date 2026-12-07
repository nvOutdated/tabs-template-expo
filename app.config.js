// app.config.js
module.exports = ({ config }) => {
  const iconPath = 'assets/images/prod/icon.png';
  const splashIconPath = 'assets/images/prod/splash-icon.png';

  return {
    ...config,
    name: "tabs-component-app",
    icon: iconPath,
    android: {
      ...config.android,
      package: "com.xdd123.xddApp",
      adaptiveIcon: {
        foregroundImage: iconPath,
        backgroundColor: "#ffffff"
      },
      usesCleartextTraffic: true, // ✅ 明文请求
      networkSecurityConfig: {
        cleartextTrafficPermitted: true,
      }
    },
    ios: {
      ...config.ios,
      bundleIdentifier: "com.xdd123.xddApp",
      infoPlist: {
        ...config.ios?.infoPlist,
        NSAppTransportSecurity: {
          NSAllowsArbitraryLoads: true,
          NSAllowsArbitraryLoadsInWebContent: true,
          NSAllowsLocalNetworking: true,
          NSExceptionDomains: {
            "*": {
              NSExceptionAllowsInsecureHTTPLoads: true,
              NSIncludesSubdomains: true
            }
          }
        }
      }
    },
    plugins: [
      ...(config.plugins || []),
      
      // ✅ 插件声明必须在 root 层级
      [
        "expo-build-properties",
        {
          android: {
            enableProguardInReleaseBuilds: true,
            enableShrinkResources: true,
            enableR8: true,
            jsEngine: "hermes",
            usesCleartextTraffic: true,
            networkSecurityConfig: {
              cleartextTrafficPermitted: true
            }
          }
        }
      ],

      [
        "expo-splash-screen",
        {
          image: splashIconPath,
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff"
        }
      ]
    ]
  };
};
