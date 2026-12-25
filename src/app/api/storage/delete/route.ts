import { NextResponse } from 'next/server';
import { DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { verifyAdminRequest } from '@/lib/backend-server';

function isAllowedPath(path: string): boolean {
  if (!path || path.includes('..') || path.includes('\\')) return false;
  return path.startsWith('public/media/') || path.startsWith('public/cv/');
}

export async function DELETE(request: Request) {
  const authorized = await verifyAdminRequest(request);
  if (!authorized) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  const bucket = process.env.BUCKET_NAME;
  if (!bucket) {
    return NextResponse.json(
      { error: 'Integración de Amazon S3 no configurada.' },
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

    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[api/storage/delete] S3 delete error:', error);
    return NextResponse.json({ error: 'Error al eliminar archivo en Amazon S3.' }, { status: 500 });
  }
}
