module.exports = {
  extension: ['ts'],
  recursive: true,
  ignore: ['test/**/!(*.spec).ts'],
  // babel-loader.mjs transpiles .ts with istanbul counters and resolves extensionless imports
  'node-option': [
    'loader=./babel-loader.mjs',
  ],
};
