import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const { name, email, password } = await request.json();

    // Validacija
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Molimo popunite sva polja' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Lozinka mora imati najmanje 6 znakova' },
        { status: 400 }
      );
    }

    // Provjera postoji li korisnik
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: 'Korisnik s ovom e-mail adresom već postoji' },
        { status: 400 }
      );
    }

    // Hashiranje lozinke
    const hashedPassword = await bcrypt.hash(password, 10);

    // Kreiranje korisnika bez inicijalnog QR koda
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      qrCodes: [],
    });

    return NextResponse.json(
      {
        message: 'Uspješna registracija!',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          qrCodes: user.qrCodes,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Greška pri registraciji' },
      { status: 500 }
    );
  }
}
