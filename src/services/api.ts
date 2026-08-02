import { Platform } from 'react-native';

// URL API Backend (sesuaikan dengan emulator atau device)
// - Emulator Android biasanya mapping localhost ke 10.0.2.2
// - iOS Simulator dan Web menggunakan localhost
// Catatan: Jika Anda menggunakan device fisik (HP), ganti dengan IP Address WiFi komputer Anda (misal: 192.168.1.5)
export const API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
