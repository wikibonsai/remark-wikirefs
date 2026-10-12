module.exports = {
  extension: ['ts'],
  spec: 'test/**/*.spec.ts',
  // babel ESM loader transpiles .ts AND wraps it with babel-plugin-istanbul so
  // istanbul (collected by nyc with instrument: false) gets real func/branch
  // counts. the loader also resolves extensionless .ts imports, so no
  // experimental-specifier-resolution flag is needed.
  'node-option': [
    'loader=./babel-loader.mjs',
  ],
};
