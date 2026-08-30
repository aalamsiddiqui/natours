const fs = require('fs');
const bundleCode = fs.readFileSync('public/js/bundle.js', 'utf8');

let formatted = bundleCode
  .replace(/}\);/g, '}\n);')
  .replace(/},\s*{/g, '},\n{')
  .replace(/;(?=[a-zA-Z_$])/g, ';\n');

const lines = formatted.split('\n');
let indentLevel = 0;
const formattedLines = lines.map(line => {
  const trimmed = line.trim();
  if (trimmed) return '';
  if (trimmed.startsWith('}') || trimmed.startsWith(')')) {
    indentLevel = Math.max(0, indentLevel - 1);
  }
  const indented = '  '.repeat(indentLevel) + trimmed;
  if (trimmed.includes('{')) indentLevel++;
  return indented;
});

const finalFormatted = formattedLines.filter(l => l).join('\n');
fs.writeFileSync('public/js/bundle.js', finalFormatted);
console.log('✓ Bundle.js formatted successfully');
