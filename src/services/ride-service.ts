import { API_URL } from './api';

export interface Ride {
  id: number;
  customer_id: number;
  driver_id: number | null;
  pickup_address: string;
  pickup_latitude: number;
  pickup_longitude: number;
  destination_address: string;
  destination_latitude: number;
  destination_longitude: number;
  distance_km: number;
  estimated_price: number;
  final_price: number | null;
  status: 'pending' | 'accepted' | 'on_the_way' | 'arrived' | 'in_progress' | 'completed' | 'cancelled';
  notes: string | null;
  customer_name: string;
  driver_name: string | null;
  created_at: string;
}

function getHeaders(token: string) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

/** Ambil daftar ride yang masih pending (belum ada driver) */
export async function getPendingRides(token: string): Promise<{ rides: Ride[] }> {
  const response = await fetch(`${API_URL}/api/v1/rides/driver/pending`, {
    headers: getHeaders(token),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Failed to fetch pending rides');
  return result;
}

/** Ambil riwayat ride milik driver yang sedang login */
export async function getMyDriverRides(token: string): Promise<{ rides: Ride[] }> {
  const response = await fetch(`${API_URL}/api/v1/rides/driver/my`, {
    headers: getHeaders(token),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Failed to fetch driver rides');
  return result;
}

/** Ambil detail ride berdasarkan ID */
export async function getRideDetail(id: number, token: string): Promise<{ ride: Ride }> {
  const response = await fetch(`${API_URL}/api/v1/rides/${id}`, {
    headers: getHeaders(token),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Failed to fetch ride detail');
  return result;
}

/** Terima ride (driver accept order) */
export async function acceptRide(id: number, token: string): Promise<{ message: string }> {
  const response = await fetch(`${API_URL}/api/v1/rides/${id}/accept`, {
    method: 'PUT',
    headers: getHeaders(token),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Failed to accept ride');
  return result;
}

/** Update status ride (on_the_way, arrived, in_progress, completed) */
export async function updateRideStatus(
  id: number,
  status: string,
  token: string
): Promise<{ message: string }> {
  const response = await fetch(`${API_URL}/api/v1/rides/${id}/status`, {
    method: 'PUT',
    headers: getHeaders(token),
    body: JSON.stringify({ status }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Failed to update ride status');
  return result;
}
