import { readFileSync } from 'node:fs';
import { libBuild } from '@wikibonsai/soil-kit/rollup';

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'));

export default libBuild(pkg);
