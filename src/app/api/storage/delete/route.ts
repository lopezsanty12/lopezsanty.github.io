import { NextResponse } from 'next/server';
import { DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { verifyAdminRequest } from '@/lib/backend-server';
import { isSafeStoragePath } from '@/lib/security';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

export async function DELETE(request: Request) {
  const authorized = await verifyAdminRequest(request);
  if (!authorized) {
    return NextResponse.json(
      { error: 'No autorizado.' },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const { searchParams } = new URL(request.url);
  const key = (searchParams.get('path') ?? '').trim();

  if (!isSafeStoragePath(key)) {
    return NextResponse.json(
      { error: 'Ruta de archivo inválida.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const bucket = process.env.BUCKET_NAME;
  if (!bucket) {
    return NextResponse.json(
      { error: 'Integración de Amazon S3 no configurada.' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const client = new S3Client({
      region: process.env.BUCKET_REGION || process.env.AWS_REGION || 'us-east-1',
    });

    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );

    return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('[api/storage/delete] S3 delete error:', error);
    return NextResponse.json(
      { error: 'Error al eliminar archivo en Amazon S3.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
