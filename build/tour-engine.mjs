import { createReadStream } from 'node:fs';
import { cp, mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

export const engineEntries = [
  'index.htm',
  'script.js', 'script_general.js', 'tour-bootstrap.js', 'tour-config.js', 'tour-base.css',
  'sidebar.css', 'live-map.css',
  'promo-video.css', 'brochure-gallery.css',
  'arcadia.logo.png', 'socialThumbnail.jpg', 'thumbnail.png',
  'assets', 'lib', 'locale', 'media',
];

// Public filenames remain stable; React feature styles are served inside the iframe.
export const featureStyles = {
  'sidebar.css': 'src/features/sidebar/sidebar.css',
  'live-map.css': 'src/features/live-map/live-map.css',
  'promo-video.css': 'src/features/promo-video/promo-video.css',
  'brochure-gallery.css': 'src/features/brochure/brochure-gallery.css',
};
export const publicThumbnails = ['socialThumbnail.jpg', 'thumbnail.png', 'arcadia.logo.png'];
export function engineSource(root, entry) {
  return resolve(root, featureStyles[entry] || 'tour-engine/' + entry);
}

const contentTypes = {
  '.htm': 'text/html; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.mp4': 'video/mp4', '.webm': 'video/webm',
};

export function tourMiddleware(projectRoot, prefix = '/tour/') {
  const root = resolve(projectRoot);
  return async (request, response, next) => {
    let pathname;
    try {
      pathname = new URL(request.url, 'http://localhost').pathname;
    } catch {
      next();
      return;
    }
    if (!pathname.startsWith(prefix)) return next();
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { Allow: 'GET, HEAD' });
      response.end();
      return;
    }
    try {
      const relative = decodeURIComponent(pathname.slice(prefix.length)) || 'index.htm';
      const first = relative.split(/[\\/]/)[0];
      if (relative.split(/[\\/]/).some(part => part === '..' || part === '.') ||
          !engineEntries.includes(first)) throw new Error('Unknown engine asset');
      const filename = featureStyles[first]
        ? (relative === first ? engineSource(root, first) : '')
        : resolve(root, 'tour-engine', relative);
      if (!filename) throw new Error('Invalid feature style path');
      const actualPath = await realpath(filename);
      if (!actualPath.startsWith(root + sep)) throw new Error('Invalid asset path');
      const info = await stat(actualPath);
      if (!info.isFile()) throw new Error('Not an engine asset');
      response.writeHead(200, {
        'Content-Type': contentTypes[extname(filename).toLowerCase()] || 'application/octet-stream',
        'Content-Length': info.size,
        'Cache-Control': 'no-cache',
      });
      if (request.method === 'HEAD') return response.end();
      const stream = createReadStream(actualPath);
      stream.on('error', () => response.destroy());
      stream.pipe(response);
    } catch {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Tour asset not found');
    }
  };
}

export async function copyTourEngine(root, outputDirectory) {
  const destination = resolve(outputDirectory, 'tour');
  await mkdir(destination, { recursive: true });
  for (const entry of engineEntries) {
    await cp(engineSource(root, entry), resolve(destination, entry), { recursive: true });
  }
  // Preserve existing public thumbnail URLs as well as the iframe asset URLs.
  for (const entry of publicThumbnails) {
    await cp(engineSource(root, entry), resolve(outputDirectory, entry));
  }
}

export function shellEntryRedirect(base = '/') {
  return (request, response, next) => {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname !== base + 'index.htm') return next();
    response.writeHead(302, { Location: base + 'index.html' + url.search });
    response.end();
  };
}

export function publicThumbnailMiddleware(root, base = '/') {
  const serve = tourMiddleware(root, base);
  return (request, response, next) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    if (!publicThumbnails.some(name => pathname === base + name)) return next();
    return serve(request, response, next);
  };
}

export function tourEnginePlugin() {
  let config;
  return {
    name: 'atlas-tour-engine',
    configResolved(resolved) { config = resolved; },
    configureServer(server) {
      const base = server.config.base.startsWith('/') ? server.config.base : '/';
      server.middlewares.use(shellEntryRedirect(base));
      server.middlewares.use(publicThumbnailMiddleware(server.config.root, base));
      server.middlewares.use(tourMiddleware(server.config.root, base + 'tour/'));
    },
    async closeBundle() {
      if (config?.command !== 'build') return;
      const output = resolve(config.root, config.build.outDir);
      await copyTourEngine(config.root, output);
      // Existing links to index.htm now open the built React shell.
      await writeFile(resolve(output, 'index.htm'), await readFile(resolve(output, 'index.html')));
    },
  };
}
