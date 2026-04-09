module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './',
            '@store': './store',
            '@lib': './lib',
            '@services': './services',
            '@hooks': './hooks',
            '@components': './components',
            '@types': './types',
            '@constants': './constants',
          },
        },
      ],
      'react-native-reanimated/plugin', // MUST be last
    ],
  };
};
