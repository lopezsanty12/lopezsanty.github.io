import { NextResponse } from 'next/server';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { verifyAdminRequest } from '@/lib/backend-server';
import {
  MAX_UPLOAD_BYTES,
  detectVerifiedMimeType,
  isMimeCompatibleWithPath,
  isSafeStoragePath,
} from '@/lib/security';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

export async function POST(request: Request) {
  const authorized = await verifyAdminRequest(request);
  if (!authorized) {
    return NextResponse.json(
      { error: 'No autorizado.' },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const bucket = process.env.BUCKET_NAME;
  if (!bucket) {
    return NextResponse.json(
      { error: 'Conecta un bucket S3 en Amplify Console → Integrations → Amazon S3.' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const rawPath = formData.get('path');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Archivo requerido.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const key = typeof rawPath === 'string' ? rawPath.trim() : '';
    if (!isSafeStoragePath(key)) {
      return NextResponse.json(
        { error: 'Ruta de destino inválida.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'El archivo debe ser mayor a 0 bytes y menor a 6 MB.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const verifiedMime = detectVerifiedMimeType(bytes);
    if (!verifiedMime || !isMimeCompatibleWithPath(key, verifiedMime)) {
      return NextResponse.json(
        {
          error:
            'Tipo de archivo no permitido o contenido inválido. Solo PDF en CV y JPG/PNG/WebP en imágenes.',
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const client = new S3Client({
      region: process.env.BUCKET_REGION || process.env.AWS_REGION || 'us-east-1',
    });

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: bytes,
        ContentType: verifiedMime,
        CacheControl: 'private, max-age=300',
      })
    );

    return NextResponse.json({ path: key }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('[api/storage/upload] S3 upload error:', error);
    return NextResponse.json(
      { error: 'Error al subir archivo a Amazon S3.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
