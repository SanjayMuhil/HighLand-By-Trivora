export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'HOSPITALITY' | 'SECURITY' | 'CUSTOMER';

export type AccountStatus = 'ACTIVE' | 'INACTIVE';

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  gstNumber?: string | null;
  role: UserRole;
  status?: AccountStatus;
}

export interface RoomSearchTravelerConfig {
  adults: number;
  childrenAges: number[];
}
