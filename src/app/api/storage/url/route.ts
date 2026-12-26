import { NextResponse } from 'next/server';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { isSafeStoragePath } from '@/lib/security';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const key = (searchParams.get('path') ?? '').trim();

  // Validate allowlisted key before checking S3 config so invalid paths always return 400.
  if (!isSafeStoragePath(key)) {
    return NextResponse.json(
      { error: 'Ruta de archivo inválida.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const bucket = process.env.BUCKET_NAME;
  if (!bucket) {
    return NextResponse.json(
      { error: 'Integración de Amazon S3 no configurada (BUCKET_NAME).' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const client = new S3Client({
      region: process.env.BUCKET_REGION || process.env.AWS_REGION || 'us-east-1',
    });
    const url = await getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), {
      expiresIn: 900,
    });
    return NextResponse.json({ url }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('[api/storage/url] Failed to sign S3 URL:', error);
    return NextResponse.json(
      { error: 'No se pudo generar URL de descarga.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
