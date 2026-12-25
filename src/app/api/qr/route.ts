import QRCode from 'qrcode';
import { NextResponse } from 'next/server';

/**
 * POST /api/qr
 * Body: { uri: string }
 * Returns: { dataUrl: string }
 *
 * Generates a QR code data URL server-side so the `qrcode` package
 * (which requires Node.js `fs` and `pngjs`) never enters the browser bundle.
 */
export async function POST(request: Request): Promise<NextResponse> {
  let uri: string;
  try {
    const body = (await request.json()) as { uri?: unknown };
    if (!body?.uri || typeof body.uri !== 'string') {
      return NextResponse.json({ error: 'Missing uri' }, { status: 400 });
    }
    uri = body.uri;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  try {
    const dataUrl = await QRCode.toDataURL(uri, {
      width: 220,
      margin: 2,
      color: { dark: '#10182C', light: '#FFFFFF' },
    });
    return NextResponse.json({ dataUrl });
  } catch {
    return NextResponse.json({ error: 'Failed to generate QR code' }, { status: 500 });
  }
}
