'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';

interface QRCode {
  _id?: string; // Optional jer može nedostajati
  title: string;
  content: string;
  qrCodeImage: string;
  createdAt: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  qrCodes?: QRCode[]; // Optional za backward compatibility
}

export default function Home() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true); // Za početno učitavanje
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [qrFormData, setQrFormData] = useState({
    title: '',
    content: '',
  });

  // Učitaj korisnika iz localStorage pri montiranju komponente
  useEffect(() => {
    const loadUser = async () => {
      const savedUserId = localStorage.getItem('qrCodeUserId');
      if (savedUserId) {
        try {
          const response = await fetch(`/api/user?userId=${savedUserId}`);
          
          if (!response.ok) {
            // Ako korisnik nije pronađen, obriši ga iz localStorage
            localStorage.removeItem('qrCodeUserId');
            return;
          }

          const data = await response.json();
          setUser(data.user);
        } catch (err) {
          console.error('Error loading user:', err);
          localStorage.removeItem('qrCodeUserId');
        }
      }
      setInitialLoading(false);
    };

    loadUser();
  }, []);

  // Spremi user ID u localStorage kad se korisnik promijeni
  useEffect(() => {
    if (user) {
      localStorage.setItem('qrCodeUserId', user.id);
    } else {
      localStorage.removeItem('qrCodeUserId');
    }
  }, [user]);

  // Funkcija za osvježavanje korisničkih podataka
  const refreshUserData = async () => {
    if (!user) {
      console.log('No user to refresh');
      return;
    }
    
    console.log('Refreshing user data for:', user.id);
    
    try {
      const response = await fetch(`/api/user?userId=${user.id}`);
      console.log('Refresh response:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('Refreshed user data:', data.user);
        setUser(data.user);
      } else {
        console.error('Failed to refresh user data:', response.status);
      }
    } catch (err) {
      console.error('Error refreshing user data:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isLogin ? '/api/login' : '/api/register';
      const body = isLogin
        ? { email: formData.email, password: formData.password }
        : formData;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Došlo je do greške');
        setLoading(false);
        return;
      }

      setUser(data.user);
      setFormData({ name: '', email: '', password: '' });
    } catch (err) {
      setError('Greška pri povezivanju sa serverom');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateQRCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/qrcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          title: qrFormData.title,
          content: qrFormData.content,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Greška pri kreiranju QR koda');
        setLoading(false);
        return;
      }

      console.log('QR code created successfully:', data);
      console.log('Current user qrCodes:', user.qrCodes);
      console.log('New QR code from server:', data.qrCode);

      // Odmah dodaj QR kod u state za trenutni prikaz
      if (data.qrCode) {
        const updatedUser = {
          ...user,
          qrCodes: [...(user.qrCodes || []), data.qrCode],
        };
        console.log('Updated user qrCodes:', updatedUser.qrCodes);
        setUser(updatedUser);
      }
    } catch (err) {
      setError('Greška pri povezivanju sa serverom');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteQRCode = async (qrCodeId: string) => {
    if (!user || !confirm('Jeste li sigurni da želite obrisati ovaj QR kod?')) return;

    console.log('Deleting QR code:', { userId: user.id, qrCodeId }); // Debug log

    try {
      const response = await fetch('/api/qrcode', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          qrCodeId,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || 'Greška pri brisanju QR koda');
        return;
      }

      // Odmah ukloni QR kod iz state-a
      setUser({
        ...user,
        qrCodes: (user.qrCodes || []).filter((qr) => qr._id !== qrCodeId),
      });
    } catch (err) {
      setError('Greška pri povezivanju sa serverom');
    }
  };

  const handleDownloadQR = (qrCode: QRCode) => {
    const link = document.createElement('a');
    link.href = qrCode.qrCodeImage;
    link.download = `${qrCode.title.replace(/\s+/g, '-')}-qrcode.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleLogout = () => {
    setUser(null);
    setFormData({ name: '', email: '', password: '' });
    setError('');
    setShowCreateForm(false);
  };

  // Prikaz loading screena dok se učitavaju podaci
  if (initialLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400 text-lg">Učitavanje...</p>
        </div>
      </div>
    );
  }

  if (user) {
    // Dodaj fallback ako qrCodes nije definiran (za stare korisnike)
    const qrCodes = user.qrCodes || [];
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  Dobrodošli, {user.name}!
                </h1>
                <p className="text-gray-600 dark:text-gray-400">{user.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-700 text-gray-900 dark:text-white font-semibold py-2 px-6 rounded-lg transition duration-200"
              >
                Odjava
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {/* Create QR Code Button */}
          <div className="mb-6">
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 px-6 rounded-xl transition duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              <span className="text-2xl">+</span>
              {showCreateForm ? 'Zatvori obrazac' : 'Kreiraj novi QR kod'}
            </button>
          </div>

          {/* Create QR Code Form */}
          {showCreateForm && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                Kreiraj novi QR kod
              </h2>
              <form onSubmit={handleCreateQRCode} className="space-y-4">
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2">
                    Naslov QR koda
                  </label>
                  <input
                    type="text"
                    value={qrFormData.title}
                    onChange={(e) =>
                      setQrFormData({ ...qrFormData, title: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200"
                    placeholder="npr. Moja web stranica"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2">
                    Sadržaj QR koda
                  </label>
                  <textarea
                    value={qrFormData.content}
                    onChange={(e) =>
                      setQrFormData({ ...qrFormData, content: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200"
                    placeholder="npr. https://www.example.com ili bilo koji tekst"
                    rows={3}
                    required
                  />
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Može biti URL, tekst, kontakt podaci, ili bilo šta drugo
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-bold py-3 px-6 rounded-lg transition duration-200 shadow-md hover:shadow-lg disabled:cursor-not-allowed"
                >
                  {loading ? 'Kreiranje...' : '✨ Kreiraj QR kod'}
                </button>
              </form>
            </div>
          )}

          {/* QR Codes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {qrCodes.length === 0 ? (
              <div className="col-span-full bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-12 text-center">
                <div className="text-6xl mb-4">📱</div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Još nemate nijedan QR kod
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Kliknite na gumb gore da kreirate svoj prvi QR kod
                </p>
              </div>
            ) : (
              qrCodes.map((qrCode, index) => (
                <div
                  key={qrCode._id || `qr-${index}`}
                  className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 hover:shadow-xl transition duration-200"
                >
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 truncate">
                    {qrCode.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 break-words line-clamp-2">
                    {qrCode.content}
                  </p>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 mb-4 flex justify-center">
                    <Image
                      src={qrCode.qrCodeImage}
                      alt={qrCode.title}
                      width={200}
                      height={200}
                      className="rounded-lg"
                    />
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                    Kreirano: {new Date(qrCode.createdAt).toLocaleDateString('hr-HR')}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDownloadQR(qrCode)}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 text-sm"
                    >
                      📥 Preuzmi
                    </button>
                    <button
                      onClick={() => qrCode._id && handleDeleteQRCode(qrCode._id)}
                      disabled={!qrCode._id}
                      className="bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded-lg transition duration-200 text-sm"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            QR Code Generator
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {isLogin ? 'Prijavite se na svoj račun' : 'Registrirajte se i dobijte svoj QR kod'}
          </p>
        </div>

        <div className="flex gap-2 mb-6">
          <button
            onClick={() => {
              setIsLogin(true);
              setError('');
            }}
            className={`flex-1 py-2 px-4 rounded-lg font-semibold transition duration-200 ${
              isLogin
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Prijava
          </button>
          <button
            onClick={() => {
              setIsLogin(false);
              setError('');
            }}
            className={`flex-1 py-2 px-4 rounded-lg font-semibold transition duration-200 ${
              !isLogin
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Registracija
          </button>
        </div>

        {error && (
          <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2">
                Ime
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200"
                placeholder="Unesite vaše ime"
                required={!isLogin}
              />
            </div>
          )}

          <div>
            <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2">
              E-mail
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200"
              placeholder="vas@email.com"
              required
            />
          </div>

          <div>
            <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-2">
              Lozinka
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition duration-200"
              placeholder={isLogin ? 'Vaša lozinka' : 'Minimalno 6 znakova'}
              required
              minLength={6}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold py-3 px-6 rounded-lg transition duration-200 shadow-md hover:shadow-lg disabled:cursor-not-allowed"
          >
            {loading
              ? 'Molimo pričekajte...'
              : isLogin
              ? 'Prijava'
              : 'Registracija i kreiranje QR koda'}
          </button>
        </form>
      </div>
    </div>
  );
}
