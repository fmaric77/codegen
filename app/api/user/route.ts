import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User, { IQRCode } from '@/models/User';

type SerializedQRCode = {
  _id: string;
  title: string;
  content: string;
  qrCodeImage: string;
  createdAt: string;
};

type QRSubdocument = Omit<IQRCode, '_id' | 'createdAt'> & {
  _id?: unknown;
  createdAt: Date | string;
};

function serializeQRCode(qr: QRSubdocument): SerializedQRCode {
  const rawId = qr._id;
  let idValue = '';

  if (typeof rawId === 'string') {
    idValue = rawId;
  } else if (rawId && typeof rawId === 'object' && 'toString' in rawId) {
    idValue = (rawId as { toString: () => string }).toString();
  }

  const createdAtValue =
    qr.createdAt instanceof Date
      ? qr.createdAt.toISOString()
      : new Date(qr.createdAt).toISOString();

  return {
    _id: idValue,
    title: qr.title,
    content: qr.content,
    qrCodeImage: qr.qrCodeImage,
    createdAt: createdAtValue,
  };
}

export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const userId = request.nextUrl.searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID nije prosleđen' },
        { status: 400 }
      );
    }

    // Pronađi korisnika
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return NextResponse.json(
        { error: 'Korisnik nije pronađen' },
        { status: 404 }
      );
    }

    // Serialize subdocuments for JSON
    const qrCodes = (user.qrCodes ?? []).map((qr: IQRCode) =>
      serializeQRCode(qr as QRSubdocument)
    );
    return NextResponse.json(
      {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          qrCodes,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { error: 'Greška pri dohvaćanju korisnika' },
      { status: 500 }
    );
  }
}
