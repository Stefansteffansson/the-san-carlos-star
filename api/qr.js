import QRCode from 'qrcode';

export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code') ?? '';
  if (!/^[A-Z]{5}$/.test(code)) return new Response('Bad code', { status: 400 });
  const back = url.searchParams.get('back');
  if (back && !/^[\w-]{43}$/.test(back)) return new Response('Bad key', { status: 400 });
  const svg = await QRCode.toString(`${url.origin}/?game=${code}${back ? `&back=${back}` : ''}`, { type: 'svg', margin: 2 });
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml' } });
}
