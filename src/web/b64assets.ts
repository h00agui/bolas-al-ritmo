// Versión publicada como artefacto de Claude (npm run build:artifact): el servidor solo sirve ciertas
// extensiones, así que los binarios (.pack, .bin, .mid) van en base64 con extensión .txt y aquí se
// decodifican al vuelo envolviendo fetch(). Vale tanto en la página como en los workers.
if (import.meta.env.VITE_ASSETS_B64 === '1') {
  const orig = globalThis.fetch.bind(globalThis);
  const RE = /\.(pack|bin|mid)(\?[^#]*)?(#.*)?$/;
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!RE.test(url)) return orig(input, init);
    const r = await orig(url.replace(RE, '.$1.txt'), init);
    if (!r.ok) return r;
    const bin = atob((await r.text()).replace(/\s+/g, ''));
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Response(u8, { status: 200, headers: { 'content-type': 'application/octet-stream' } });
  };
}
export {};
