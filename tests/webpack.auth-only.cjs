const path = require('node:path');
const base = require('@wordpress/scripts/config/webpack.config');
module.exports = {
 ...base,
 entry: {
  'blocks/custom-login/index': path.resolve(__dirname, '../src/blocks/custom-login/index.tsx'),
  'blocks/custom-login/view': path.resolve(__dirname, '../src/blocks/custom-login/view.ts'),
  'blocks/member-register/view': path.resolve(__dirname, '../src/blocks/member-register/view.ts'),
 },
 output: { ...base.output, clean: false },
};
