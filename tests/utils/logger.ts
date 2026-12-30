export function log(level: 'info' | 'error', message: string) {
  console[level](`${new Date().toISOString()} [${level.toUpperCase()}] ${message}`);
}
