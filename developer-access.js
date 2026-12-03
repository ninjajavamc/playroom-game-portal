export function isLocalDeveloper(url) {
  const parsed = new URL(url);
  return ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) && parsed.searchParams.get('dev') === '1';
}
