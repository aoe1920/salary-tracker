import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');

function readEnvFile() {
  const envPath = path.join(ROOT, '.env');
  const vars = {};
  if (!fs.existsSync(envPath)) return vars;
  const lines = fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (m) vars[m[1].trim()] = m[2].trim();
  }
  return vars;
}

const fileVars = readEnvFile();
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || fileVars.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || fileVars.SUPABASE_ANON_KEY || '';

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'pages'), { recursive: true });
fs.mkdirSync(path.join(DIST, 'js'), { recursive: true });

fs.cpSync(path.join(ROOT, 'js'), path.join(DIST, 'js'), { recursive: true });

const envPayload = JSON.stringify({
  SUPABASE_URL: supabaseUrl,
  SUPABASE_ANON_KEY: supabaseAnonKey
});
fs.writeFileSync(path.join(DIST, 'js', 'env.js'), `window.__SALARY_ENV__ = ${envPayload};\n`, 'utf8');

function copyHtml(srcRel, envScriptSrc) {
  const src = path.join(ROOT, srcRel);
  const dst = path.join(DIST, srcRel);
  let html = fs.readFileSync(src, 'utf8');
  if (!html.includes(envScriptSrc)) {
    html = html.replace('<script type="module"', `<script src="${envScriptSrc}"></script>\n  <script type="module"`);
  }
  fs.writeFileSync(dst, html, 'utf8');
}

copyHtml('index.html', './js/env.js');
for (const file of fs.readdirSync(path.join(ROOT, 'pages'))) {
  if (file.endsWith('.html')) {
    copyHtml(path.join('pages', file), '../js/env.js');
  }
}

console.log(`Built dist/ (supabaseConfigured=${Boolean(supabaseUrl && supabaseAnonKey)})`);
