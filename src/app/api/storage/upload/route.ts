import { NextResponse } from 'next/server';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { verifyAdminRequest } from '@/lib/backend-server';

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

function isAllowedPath(path: string): boolean {
  if (!path || path.includes('..') || path.includes('\\')) return false;
  return path.startsWith('public/media/') || path.startsWith('public/cv/');
}

export async function POST(request: Request) {
  const authorized = await verifyAdminRequest(request);
  if (!authorized) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  const bucket = process.env.BUCKET_NAME;
  if (!bucket) {
    return NextResponse.json(
      { error: 'Conecta un bucket S3 en Amplify Console → Integrations → Amazon S3.' },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const rawPath = formData.get('path');
    const contentTypeOverride = formData.get('contentType');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Archivo requerido.' }, { status: 400 });
    }

    const key = typeof rawPath === 'string' ? rawPath.trim() : '';
    if (!isAllowedPath(key)) {
      return NextResponse.json({ error: 'Ruta de destino inválida.' }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'El archivo debe ser mayor a 0 bytes y menor a 6 MB.' },
        { status: 400 }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType =
      (typeof contentTypeOverride === 'string' && contentTypeOverride.trim()) ||
      file.type ||
      'application/octet-stream';

    const client = new S3Client({
      region: process.env.BUCKET_REGION || process.env.AWS_REGION || 'us-east-1',
    });

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: bytes,
        ContentType: contentType,
      })
    );

    return NextResponse.json({ path: key });
  } catch (error) {
    console.error('[api/storage/upload] S3 upload error:', error);
    return NextResponse.json({ error: 'Error al subir archivo a Amazon S3.' }, { status: 500 });
  }
}
