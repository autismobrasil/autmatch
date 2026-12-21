// Runs every check_*.js in this folder, even if one of them fails, and prints the total at the end. Used by npm test.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const files = fs.readdirSync(__dirname).filter(f => /^check_.*\.js$/.test(f)).sort();
const one = f => new Promise(ok => {
  let out = '';
  const c = spawn(process.execPath, [path.join(__dirname, f)], { cwd: path.join(__dirname, '..') });
  c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d);
  c.on('close', code => ok({ f, code, out }));
});
(async () => {
  const res = []; const queue = files.slice();
  await Promise.all([0, 1].map(async () => { while (queue.length) res.push(await one(queue.shift())); }));
  let pass = 0; const bad = [];
  for (const r of res.sort((a, b) => a.f < b.f ? -1 : 1)) {
    console.log(`== ${r.f}\n${r.out.trimEnd()}`);
    pass += (r.out.match(/^\s*(PASS|ok)\b/gm) || []).length;
    if (r.code) bad.push(r.f);
  }
  console.log(`\n${pass} checks passed in ${files.length} files` + (bad.length ? `. Failed: ${bad.join(', ')}` : ''));
  process.exit(bad.length ? 1 : 0);
})();
