export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  gstNumber?: string | null;
  role: 'USER' | 'ADMIN';
}

export interface RoomSearchTravelerConfig {
  adults: number;
  childrenAges: number[];
}
