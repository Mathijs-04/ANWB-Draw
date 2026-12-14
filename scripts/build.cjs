// De productie-uitvoer is dezelfde statische site als in GitHub Pages.
const fs = require('node:fs');
fs.mkdirSync('_site', { recursive: true });
for (const name of ['index.html', '.nojekyll', 'assets', 'teken', 'scherm']) {
  fs.cpSync(name, '_site/' + name, { recursive: true });
}
console.log('Statische productie-uitvoer staat in _site/');
