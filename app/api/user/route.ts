import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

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
    const qrCodes = (user.qrCodes || []).map((qr: any) => ({
      _id: qr._id.toString(),
      title: (qr as any).title,
      content: (qr as any).content,
      qrCodeImage: (qr as any).qrCodeImage,
      createdAt: (qr as any).createdAt.toISOString(),
    }));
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
  } catch (error: any) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { error: 'Greška pri dohvaćanju korisnika' },
      { status: 500 }
    );
  }
}
