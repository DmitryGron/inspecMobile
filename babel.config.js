module.exports = function (api) {
  api.cache.using(() => process.env.NODE_ENV);
  const isTest = process.env.NODE_ENV === 'test';
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      // nativewind/babel requires react-native-worklets/plugin (reanimated v4 peer)
      // Skip in test env to avoid missing module errors in jest
      ...(!isTest ? ['nativewind/babel'] : []),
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
      // react-native-reanimated/plugin is a no-op in test env and can cause issues
      ...(!isTest ? ['react-native-reanimated/plugin'] : []),
    ],
  };
};
