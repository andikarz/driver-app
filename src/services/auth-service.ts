import { API_URL } from './api';

interface RegisterData {
  full_name: string;
  email: string;
  password: string;
  phone_number: string;
}

interface LoginData {
  email: string;
  password: string;
}

interface LoginResponse {
  message: string;
  token: string;
  user: {
    id: number;
    full_name: string;
    email: string;
    role: string;
  };
}

interface RegisterResponse {
  message: string;
  userId: number;
}

export async function login(data: LoginData): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Login failed');
  }

  // Validasi bahwa user adalah driver
  if (result.user && result.user.role !== 'driver') {
    throw new Error('Akun ini bukan akun driver. Silakan gunakan aplikasi customer.');
  }

  return result;
}

export async function register(data: RegisterData): Promise<RegisterResponse> {
  const response = await fetch(`${API_URL}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...data,
      role: 'driver', // Auto-set role driver
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Registration failed');
  }

  return result;
}
