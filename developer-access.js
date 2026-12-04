export function isLocalHost(url) { return ['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname); }
export function isLocalDeveloper(url) {
  const parsed = new URL(url);
  return isLocalHost(url) && parsed.searchParams.get('dev') === '1';
}
