import { NextResponse } from 'next/server';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

function isAllowedPath(path: string): boolean {
  if (!path || path.includes('..') || path.includes('\\')) return false;
  return path.startsWith('public/media/') || path.startsWith('public/cv/');
}

export async function GET(request: Request) {
  const bucket = process.env.BUCKET_NAME;
  if (!bucket) {
    return NextResponse.json(
      { error: 'Integración de Amazon S3 no configurada (BUCKET_NAME).' },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const key = (searchParams.get('path') ?? '').trim();

  if (!isAllowedPath(key)) {
    return NextResponse.json({ error: 'Ruta de archivo inválida.' }, { status: 400 });
  }

  try {
    const client = new S3Client({
      region: process.env.BUCKET_REGION || process.env.AWS_REGION || 'us-east-1',
    });
    const url = await getSignedUrl(
      client,
      new GetObjectCommand({ Bucket: bucket, Key: key }),
      { expiresIn: 3600 }
    );
    return NextResponse.json({ url });
  } catch (error) {
    console.error('[api/storage/url] Failed to sign S3 URL:', error);
    return NextResponse.json({ error: 'No se pudo generar URL de descarga.' }, { status: 500 });
  }
}
