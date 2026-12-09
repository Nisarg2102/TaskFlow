import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { builtinModules } from 'node:module';

// Frontend-safe shared packages must not depend on server frameworks or Node builtins.
const forbidden = /^(?:node:|@nestjs\/|@prisma\/|prisma(?:\/|$))/;
const builtins = new Set(builtinModules.flatMap((name) => [name, `node:${name}`]));
const packages = ['contracts', 'utils'];
let failed = false;
for (const name of packages) {
  const root = join('packages', name);
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  for (const dependency of Object.keys(manifest.dependencies ?? {})) {
    if (forbidden.test(dependency) || builtins.has(dependency)) {
      console.error(`${name}: server-only dependency ${dependency}`);
      failed = true;
    }
  }
  const visit = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (/\.[cm]?[jt]sx?$/.test(entry.name) && !/\.(?:test|spec)\./.test(entry.name)) {
        const contents = readFileSync(path, 'utf8');
        const imports = contents.matchAll(/(?:from\s*|import\s*\(|import\s+|require\s*\()\s*['"]([^'"]+)['"]/g);
        for (const [, specifier] of imports) {
          if (forbidden.test(specifier) || builtins.has(specifier)) {
            console.error(`${path}: server-only import ${specifier}`);
            failed = true;
          }
        }
      }
    }
  };
  visit(join(root, 'src'));
}
if (failed) process.exitCode = 1;
else console.log('Frontend-safe shared package boundary check passed.');
