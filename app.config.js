// app.config.js
module.exports = ({ config }) => {
  const iconPath = 'assets/images/prod/logo.png';
  const splashIconPath = 'assets/images/prod/logo.png';

  return {
    ...config,
    name: "智慧配电箱",
    icon: iconPath,
    android: {
      ...config.android,
      package: "com.xdd123.xddApp",
      adaptiveIcon: {
        foregroundImage: iconPath,
        backgroundColor: "#000000"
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
      "./plugins/withDebugVariant",
      
      // ✅ 插件声明必须在 root 层级
      [
        "expo-build-properties",
        {
          android: {
            enableProguardInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
            enablePngCrunchInReleaseBuilds: true,
            usesCleartextTraffic: true
          }
        }
      ],

      [
        "expo-splash-screen",
        {
          image: splashIconPath,
          imageWidth: 320,
          resizeMode: "contain",
          backgroundColor: "#000000"
        }
      ]
    ]
  };
};
