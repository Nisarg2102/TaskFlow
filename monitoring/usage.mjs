import { pathToFileURL } from 'node:url';
import { estimate } from './office.mjs';
export { estimate };
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [used, days, season, extra = '0'] = process.argv.slice(2);
  console.log(estimate(Number(used), Number(days), season, Number(extra)));
}
