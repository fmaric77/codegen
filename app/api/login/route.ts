import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Molimo unesite e-mail i lozinku' },
        { status: 400 }
      );
    }

    // Pronađi korisnika
    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json(
        { error: 'Neispravni podaci za prijavu' },
        { status: 401 }
      );
    }

    // Provjeri lozinku
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Neispravni podaci za prijavu' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        message: 'Uspješna prijava!',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          qrCodes: user.qrCodes || [],
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Greška pri prijavi' },
      { status: 500 }
    );
  }
}
