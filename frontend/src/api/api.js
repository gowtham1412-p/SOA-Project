import axios from 'axios';

/**
 * Starlight Stays & Resorts - Centralized Axios Client
 * 
 * IMPORTANT ARCHITECTURE RULE:
 * This client communicates ONLY with the Spring Cloud API Gateway at:
 * http://localhost:8080
 * 
 * Downstream microservices (Room Service, Booking Service, User Service)
 * are NEVER called directly.
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL !== undefined 
  ? import.meta.env.VITE_API_BASE_URL 
  : 'http://localhost:8080';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request Interceptor: Attach JWT Bearer token if available in localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('starlight_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Gracefully handle unauthorized (401) sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token expired or invalid
      console.warn('Session expired or unauthorized. Clearing stored credentials.');
      // Only clear if token was present to avoid clearing during failed login attempts
      if (localStorage.getItem('starlight_token')) {
        localStorage.removeItem('starlight_token');
        localStorage.removeItem('starlight_user');
      }
    }
    return Promise.reject(error);
  }
);

// --- User & Auth API Endpoints (Handled by user-service via Gateway) ---
export const authApi = {
  login: async (credentials) => {
    const response = await api.post('/users/login', credentials);
    return response.data;
  },
  register: async (userData) => {
    const response = await api.post('/users/register', userData);
    return response.data;
  },
  getUserById: async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },
  getAllUsers: async () => {
    const response = await api.get('/users');
    return response.data;
  },
};

// --- Room Inventory API Endpoints (Handled by room-service via Gateway) ---
export const roomApi = {
  getAllRooms: async () => {
    const response = await api.get('/rooms');
    return response.data;
  },
  searchRooms: async (filters = {}) => {
    const params = {};
    if (filters.roomType) params.roomType = filters.roomType;
    if (filters.minPrice !== undefined && filters.minPrice !== null && filters.minPrice !== '') {
      params.minPrice = filters.minPrice;
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== null && filters.maxPrice !== '') {
      params.maxPrice = filters.maxPrice;
    }
    if (filters.location) params.location = filters.location;
    if (filters.checkIn) params.checkIn = filters.checkIn;
    if (filters.checkOut) params.checkOut = filters.checkOut;
    const response = await api.get('/rooms/search', { params });
    return response.data;
  },
  getAvailableRooms: async (checkIn, checkOut) => {
    const params = {};
    if (checkIn) params.checkIn = checkIn;
    if (checkOut) params.checkOut = checkOut;
    const response = await api.get('/rooms/available', { params });
    return response.data;
  },
  getRoomById: async (id) => {
    const response = await api.get(`/rooms/${id}`);
    return response.data;
  },
  createRoom: async (roomData) => {
    const response = await api.post('/rooms', roomData);
    return response.data;
  },
  updateRoom: async (id, roomData) => {
    const response = await api.put(`/rooms/${id}`, roomData);
    return response.data;
  },
  deleteRoom: async (id) => {
    const response = await api.delete(`/rooms/${id}`);
    return response.data;
  },
};

// --- Booking API Endpoints (Handled by booking-service via Gateway) ---
export const bookingApi = {
  createBooking: async (bookingData) => {
    const response = await api.post('/bookings', bookingData);
    return response.data;
  },
  getBookingsByUserId: async (userId) => {
    const response = await api.get(`/bookings/user/${userId}`);
    return response.data;
  },
  getAllBookings: async () => {
    const response = await api.get('/bookings');
    return response.data;
  },
  getBookingById: async (id) => {
    const response = await api.get(`/bookings/${id}`);
    return response.data;
  },
  cancelBooking: async (id) => {
    const response = await api.delete(`/bookings/${id}`);
    return response.data;
  },
  getDateWiseReport: async (startDate, endDate, checkInDate) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (checkInDate) params.checkInDate = checkInDate;
    const response = await api.get('/bookings/reports/date-wise', { params });
    return response.data;
  },
  getRoomWiseReport: async (roomId) => {
    const response = await api.get(`/bookings/reports/room-wise/${roomId}`);
    return response.data;
  },
  getLocationAvailabilityReport: async (location, checkIn, checkOut) => {
    const params = {};
    if (location) params.location = location;
    if (checkIn) params.checkIn = checkIn;
    if (checkOut) params.checkOut = checkOut;
    const response = await api.get('/bookings/reports/location-availability', { params });
    return response.data;
  },
  getLocationBookingsReport: async (location) => {
    const params = {};
    if (location) params.location = location;
    const response = await api.get('/bookings/reports/location-bookings', { params });
    return response.data;
  },
};

export default api;
