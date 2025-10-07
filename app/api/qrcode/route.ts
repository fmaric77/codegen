import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import dbConnect from '@/lib/mongodb';
import User, { IQRCode } from '@/models/User';

function normalizeQRCodeId(rawId: unknown): string {
  if (!rawId) {
    return '';
  }

  if (typeof rawId === 'string') {
    return rawId;
  }

  if (
    typeof rawId === 'object' &&
    'toString' in rawId &&
    typeof (rawId as { toString: unknown }).toString === 'function'
  ) {
    return (rawId as { toString: () => string }).toString();
  }

  return String(rawId);
}

function serializeQRCode(qr: IQRCode) {
  return {
    _id: normalizeQRCodeId(qr._id),
    title: qr.title,
    content: qr.content,
    qrCodeImage: qr.qrCodeImage,
    createdAt:
      qr.createdAt instanceof Date
        ? qr.createdAt.toISOString()
        : new Date(qr.createdAt).toISOString(),
  };
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const { userId, title, content } = await request.json();

    if (!userId || !title || !content) {
      return NextResponse.json({ error: 'Molimo popunite sva polja' }, { status: 400 });
    }

    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ error: 'Korisnik nije pronađen' }, { status: 404 });
    }

    const qrCodeImage = await QRCode.toDataURL(content, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 400,
    });

    if (!user.qrCodes) {
      user.qrCodes = [];
    }

    user.qrCodes.push({
      title,
      content,
      qrCodeImage,
      createdAt: new Date(),
    } as IQRCode);

    await user.save();

    const savedQRCode = user.qrCodes[user.qrCodes.length - 1];
    const serialized = serializeQRCode(savedQRCode);

    return NextResponse.json(
      {
        message: 'QR kod uspješno kreiran!',
        qrCode: serialized,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('QR Code generation error:', error);
    return NextResponse.json({ error: 'Greška pri kreiranju QR koda' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await dbConnect();

    const { userId, qrCodeId } = await request.json();

    if (!userId || !qrCodeId) {
      return NextResponse.json({ error: 'Nedostaju potrebni parametri' }, { status: 400 });
    }

    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ error: 'Korisnik nije pronađen' }, { status: 404 });
    }

    if (!user.qrCodes) {
      user.qrCodes = [];
    }

    user.qrCodes = user.qrCodes.filter((qr: IQRCode) => {
      const id = normalizeQRCodeId(qr._id);
      return id !== qrCodeId;
    });
    await user.save();

    return NextResponse.json({ message: 'QR kod uspješno obrisan!' }, { status: 200 });
  } catch (error) {
    console.error('QR Code deletion error:', error);
    return NextResponse.json({ error: 'Greška pri brisanju QR koda' }, { status: 500 });
  }
}
