'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const routesDir = path.join(root, 'routes');
const controllersDir = path.join(root, 'controllers');
const modelsDir = path.join(root, 'models');

const methods = new Set([
  'get', 'post', 'put', 'patch', 'delete'
]);

const lines = [];

function add(value = '') {
  lines.push(value);
  console.log(value);
}

function files(dir) {
  return fs.readdirSync(dir)
    .filter(name => name.endsWith('.js'))
    .sort();
}

add('===== BAO CAO RA SOAT BACKEND V2 AUTO =====');
add('Ngay tao: ' + new Date().toISOString());
add();

add('===== 1. DANH SACH ROUTES =====');

for (const file of files(routesDir)) {
  add();
  add('FILE: ' + file);

  const content = fs.readFileSync(
    path.join(routesDir, file),
    'utf8'
  );

  const rows = content.split(/\r?\n/);

  let found = 0;

  rows.forEach((line, index) => {
    const match = line.match(
      /router\s*\.\s*(get|post|put|patch|delete)\s*\(\s*['"`]([^'"`]+)['"`]/i
    );

    if (!match) return;

    const method = match[1].toLowerCase();

    if (!methods.has(method)) return;

    found++;

    add(
      String(index + 1).padStart(4) +
      ' | ' +
      method.toUpperCase().padEnd(6) +
      ' | ' +
      match[2]
    );

    if (/requireRole\s*\(/.test(line)) {
      add('       PHAN QUYEN: ' + line.trim());
    }
  });

  if (!found) {
    add('Khong tim thay khai bao router.method truc tiep');
  }
}

add();
add('===== 2. CONTROLLERS =====');

for (const file of files(controllersDir)) {
  add(file);
}

add();
add('===== 3. MODELS =====');

for (const file of files(modelsDir)) {
  add(file);
}

add();
add('===== 4. KIEM TRA SERVER.JS =====');

const server = fs.readFileSync(
  path.join(root, 'server.js'),
  'utf8'
);

server.split(/\r?\n/).forEach((line, index) => {
  if (
    line.includes('app.use(') &&
    line.includes('/api/')
  ) {
    add(
      String(index + 1).padStart(4) +
      ' | ' +
      line.trim()
    );
  }
});

add();
add('===== KET THUC BAO CAO =====');

const output = path.join(
  root,
  'scripts',
  'bao-cao-ra-soat-backend.txt'
);

fs.writeFileSync(
  output,
  lines.join('\n'),
  'utf8'
);

console.log('\nDA LUU BAO CAO: ' + output);
