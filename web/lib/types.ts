export type Role = 'student' | 'staff';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Resource {
  id: number;
  name: string;
  description: string;
  category: string;
  totalQty: number;
  availableQty: number;
}

export interface Booking {
  id: number;
  resourceId: number;
  resourceName: string;
  userName: string;
  quantity: number;
  dueDate: string;
  status: BookingStatus;
  createdAt: string;
}

export interface Page<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface NewBooking {
  resourceId: number;
  quantity: number;
  dueDate: string;
}
