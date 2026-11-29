import React, { useState, useEffect, useMemo } from 'react';
import { authApi, bookingApi, roomApi } from '../api/api';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertMessage from '../components/AlertMessage';
import {
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  Building,
  CheckCircle2,
  XCircle,
  DollarSign,
  X,
  CalendarCheck,
  Users,
  Search,
  Ban,
  Mail,
  User,
  Calendar,
  MapPin,
  Layers,
  Eye,
  Filter,
  Sparkles,
  TrendingUp,
  Check,
  ArrowRight,
  BarChart3,
} from 'lucide-react';

const calculateNights = (checkInDate, checkOutDate) => {
  if (!checkInDate || !checkOutDate) return 1;
  const d1 = new Date(checkInDate);
  const d2 = new Date(checkOutDate);
  const diffDays = Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 1;
};

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('rooms'); // 'rooms' | 'bookings'
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [usersMap, setUsersMap] = useState({});
  const [totalRegisteredUsers, setTotalRegisteredUsers] = useState(0);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [cancellingBookingId, setCancellingBookingId] = useState(null);
  const [alert, setAlert] = useState({ type: '', message: '' });

  // Booking Filters
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('ALL');

  // Date-wise Report State
  const [dateFilterStart, setDateFilterStart] = useState('');
  const [dateFilterEnd, setDateFilterEnd] = useState('');
  const [dateReportData, setDateReportData] = useState([]);
  const [dateReportLoading, setDateReportLoading] = useState(false);

  // Room-wise Report State
  const [selectedReportRoomId, setSelectedReportRoomId] = useState('');
  const [roomReportData, setRoomReportData] = useState(null);
  const [roomReportLoading, setRoomReportLoading] = useState(false);

  // Location-wise Availability Report State
  const [selectedAvailLocation, setSelectedAvailLocation] = useState('');
  const [availCheckIn, setAvailCheckIn] = useState('');
  const [availCheckOut, setAvailCheckOut] = useState('');
  const [locationAvailData, setLocationAvailData] = useState([]);
  const [locationAvailLoading, setLocationAvailLoading] = useState(false);

  // Location-wise Bookings Report State
  const [selectedLocBookingsProperty, setSelectedLocBookingsProperty] = useState('');
  const [locationBookingsData, setLocationBookingsData] = useState([]);
  const [locationBookingsLoading, setLocationBookingsLoading] = useState(false);

  // Room Add/Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [formData, setFormData] = useState({
    roomType: '',
    price: '',
    location: '',
    availabilityStatus: 'AVAILABLE',
  });

  // Load Rooms, Bookings, and Users from API Gateway
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [roomsRes, bookingsRes, usersRes] = await Promise.allSettled([
        roomApi.getAllRooms(),
        bookingApi.getAllBookings(),
        authApi.getAllUsers(),
      ]);

      const errors = [];

      if (roomsRes.status === 'fulfilled') {
        setRooms(Array.isArray(roomsRes.value) ? roomsRes.value : []);
      } else {
        setRooms([]);
        errors.push(
          roomsRes.reason?.response?.data?.message || 'Unable to load rooms from Room Service.'
        );
      }

      if (bookingsRes.status === 'fulfilled') {
        setBookings(Array.isArray(bookingsRes.value) ? bookingsRes.value : []);
      } else {
        setBookings([]);
        errors.push(
          bookingsRes.reason?.response?.data?.message ||
            'Unable to load bookings from Booking Service.'
        );
      }

      if (usersRes.status === 'fulfilled' && Array.isArray(usersRes.value)) {
        const uMap = {};
        usersRes.value.forEach((u) => {
          uMap[u.id] = u;
        });
        setUsersMap(uMap);
        setTotalRegisteredUsers(usersRes.value.length);
      } else {
        setUsersMap({});
        setTotalRegisteredUsers(0);
      }

      if (errors.length > 0) {
        setAlert({ type: 'error', message: errors.join(' ') });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const roomsMap = useMemo(() => {
    const map = {};
    rooms.forEach((r) => {
      map[r.roomId] = r;
    });
    return map;
  }, [rooms]);

  // Count active confirmed bookings per roomId so UI shows deletion constraints clearly
  const activeBookingsByRoom = useMemo(() => {
    const counts = {};
    bookings.forEach((b) => {
      if (b.status?.toUpperCase() === 'CONFIRMED') {
        counts[b.roomId] = (counts[b.roomId] || 0) + 1;
      }
    });
    return counts;
  }, [bookings]);

  // Open modal for Adding a Room
  const handleOpenAdd = () => {
    setEditingRoom(null);
    setFormData({
      roomType: '',
      price: '',
      location: '',
      availabilityStatus: 'AVAILABLE',
    });
    setModalOpen(true);
  };

  // Open modal for Editing an existing Room
  const handleOpenEdit = (room) => {
    setEditingRoom(room);
    setFormData({
      roomType: room.roomType,
      price: room.price,
      location: room.location || '',
      availabilityStatus: room.availabilityStatus || 'AVAILABLE',
    });
    setModalOpen(true);
  };

  // Handle Room Form Submit (Add or Edit)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: '', message: '' });

    if (!formData.roomType || !formData.price) {
      setAlert({ type: 'error', message: 'Please provide both room type and price.' });
      return;
    }

    const payload = {
      roomType: formData.roomType.trim(),
      price: parseFloat(formData.price),
      location: formData.location ? formData.location.trim() : 'Starlight Main Property',
      availabilityStatus: formData.availabilityStatus,
    };

    try {
      setActionLoading(true);

      if (editingRoom) {
        const updated = await roomApi.updateRoom(editingRoom.roomId, payload);
        setAlert({
          type: 'success',
          message: `Room #${editingRoom.roomId} updated successfully.`,
        });
        setRooms((prev) =>
          prev.map((r) => (r.roomId === editingRoom.roomId ? updated || { ...r, ...payload } : r))
        );
      } else {
        const created = await roomApi.createRoom(payload);
        setAlert({
          type: 'success',
          message: `New suite '${payload.roomType}' added to inventory.`,
        });
        if (created) {
          setRooms((prev) => [...prev, created]);
        } else {
          await fetchDashboardData();
        }
      }

      setModalOpen(false);
    } catch (err) {
      console.error('Room mutation error:', err);
      setAlert({
        type: 'error',
        message:
          err.response?.data?.message ||
          'Failed to save room. Check API Gateway status and ensure you are authenticated with an ADMIN token.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Delete Room: DELETE /rooms/{id}
  const handleDeleteRoom = async (roomId) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete Room #${roomId}? This cannot be undone.`
    );
    if (!confirmDelete) return;

    try {
      setActionLoading(true);
      setAlert({ type: '', message: '' });

      await roomApi.deleteRoom(roomId);

      setAlert({
        type: 'success',
        message: `Room #${roomId} was permanently removed from inventory.`,
      });
      setRooms((prev) => prev.filter((r) => r.roomId !== roomId));
    } catch (err) {
      console.error('Delete room error:', err);
      setAlert({
        type: 'error',
        message:
          err.response?.data?.message ||
          'Failed to delete room. Rooms with active confirmed bookings cannot be deleted.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Admin Cancel Booking: DELETE /bookings/{id}
  const handleCancelBooking = async (bookingId) => {
    const confirmCancel = window.confirm(
      `Cancel reservation #${bookingId}? The room dates will be released immediately.`
    );
    if (!confirmCancel) return;

    try {
      setCancellingBookingId(bookingId);
      setAlert({ type: '', message: '' });

      await bookingApi.cancelBooking(bookingId);

      setAlert({
        type: 'success',
        message: `Reservation #${bookingId} has been cancelled.`,
      });
      setBookings((prev) =>
        prev.map((b) => (b.bookingId === bookingId ? { ...b, status: 'CANCELLED' } : b))
      );
    } catch (err) {
      console.error('Cancel booking error:', err);
      setAlert({
        type: 'error',
        message:
          err.response?.data?.message || 'Failed to cancel reservation via API Gateway.',
      });
    } finally {
      setCancellingBookingId(null);
    }
  };

  // Enrich bookings with customer & room details (prefers backend OpenFeign fields, falls back to fetched maps)
  const enrichedBookings = useMemo(() => {
    return bookings.map((b) => {
      const user = usersMap[b.userId];
      const room = roomsMap[b.roomId];
      const customerName = b.customerName || user?.name || `Guest #${b.userId}`;
      const customerEmail = b.customerEmail || user?.email || 'Email unavailable';
      const roomType = b.roomType || room?.roomType || `Room #${b.roomId}`;
      const roomPrice = b.roomPrice ?? room?.price ?? null;
      const location = b.location || room?.location || 'Starlight Main Property';
      const nights = calculateNights(b.checkInDate, b.checkOutDate);
      const totalAmount = roomPrice != null ? Number(roomPrice) * nights : null;

      return {
        ...b,
        customerName,
        customerEmail,
        roomType,
        roomPrice,
        location,
        nights,
        totalAmount,
      };
    });
  }, [bookings, usersMap, roomsMap]);

  // Distinct property locations across rooms catalog
  const distinctLocations = useMemo(() => {
    const set = new Set();
    rooms.forEach((r) => {
      if (r.location && r.location.trim()) {
        set.add(r.location.trim());
      }
    });
    [
      'Oceanfront Wing',
      'Sunset Beach Resort',
      'Garden Villa Estate',
      'Main Resort Tower',
      'Skyline Palm Tower',
      'Lagoon Bay',
    ].forEach((l) => set.add(l));
    return Array.from(set).sort();
  }, [rooms]);

  // Fetch Report 1: Date-Wise Bookings
  const fetchDateWiseReport = async (start = dateFilterStart, end = dateFilterEnd) => {
    try {
      setDateReportLoading(true);
      const data = await bookingApi.getDateWiseReport(start || undefined, end || undefined);
      setDateReportData(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load date-wise report from Gateway:', err);
      const filtered = enrichedBookings.filter((b) => {
        if (!start && !end) return true;
        if (start && end) return b.checkInDate >= start && b.checkInDate <= end;
        if (start) return b.checkInDate >= start;
        if (end) return b.checkInDate <= end;
        return true;
      });
      setDateReportData(filtered);
    } finally {
      setDateReportLoading(false);
    }
  };

  // Fetch Report 2: Room-Wise Bookings
  const fetchRoomWiseReport = async (roomId) => {
    if (!roomId) return;
    try {
      setRoomReportLoading(true);
      const data = await bookingApi.getRoomWiseReport(roomId);
      setRoomReportData(data);
    } catch (err) {
      console.warn('Failed to load room-wise report from Gateway:', err);
      const targetRoom = roomsMap[roomId];
      const roomBookings = enrichedBookings.filter((b) => String(b.roomId) === String(roomId));
      const confirmed = roomBookings.filter((b) => b.status?.toUpperCase() === 'CONFIRMED');
      const cancelled = roomBookings.filter((b) => b.status?.toUpperCase() !== 'CONFIRMED');
      setRoomReportData({
        roomId: Number(roomId),
        roomType: targetRoom?.roomType || `Room #${roomId}`,
        location: targetRoom?.location || 'Starlight Main Property',
        price: targetRoom?.price || 0,
        availabilityStatus: targetRoom?.availabilityStatus || 'AVAILABLE',
        totalBookings: roomBookings.length,
        confirmedCount: confirmed.length,
        cancelledCount: cancelled.length,
        confirmedBookings: confirmed,
        cancelledBookings: cancelled,
      });
    } finally {
      setRoomReportLoading(false);
    }
  };

  // Fetch Report 3: Location Availability Report
  const fetchLocationAvailReport = async (
    location = selectedAvailLocation,
    checkIn = availCheckIn,
    checkOut = availCheckOut
  ) => {
    try {
      setLocationAvailLoading(true);
      const data = await bookingApi.getLocationAvailabilityReport(
        location || undefined,
        checkIn || undefined,
        checkOut || undefined
      );
      setLocationAvailData(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load location availability report:', err);
      const grouped = {};
      rooms.forEach((r) => {
        const loc = r.location || 'Starlight Main Property';
        if (location && !loc.toLowerCase().includes(location.toLowerCase())) return;
        if (!grouped[loc]) grouped[loc] = [];
        grouped[loc].push(r);
      });
      const report = Object.entries(grouped).map(([loc, roomList]) => {
        const total = roomList.length;
        const roomDetails = roomList.map((r) => {
          const isBooked =
            activeBookingsByRoom[r.roomId] > 0 ||
            r.availabilityStatus?.toUpperCase() !== 'AVAILABLE';
          return {
            roomId: r.roomId,
            roomType: r.roomType,
            price: r.price,
            status: isBooked ? 'BOOKED' : 'AVAILABLE',
            available: !isBooked,
          };
        });
        const booked = roomDetails.filter((d) => !d.available).length;
        return {
          location: loc,
          totalRooms: total,
          availableRooms: total - booked,
          bookedRooms: booked,
          checkInDate: checkIn || new Date().toISOString().split('T')[0],
          checkOutDate:
            checkOut || new Date(Date.now() + 86400000).toISOString().split('T')[0],
          rooms: roomDetails,
        };
      });
      setLocationAvailData(report);
    } finally {
      setLocationAvailLoading(false);
    }
  };

  // Fetch Report 4: Location-Wise Bookings Report
  const fetchLocationBookingsReport = async (location = selectedLocBookingsProperty) => {
    try {
      setLocationBookingsLoading(true);
      const data = await bookingApi.getLocationBookingsReport(location || undefined);
      setLocationBookingsData(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load location bookings report:', err);
      const grouped = {};
      enrichedBookings.forEach((b) => {
        const loc = b.location || roomsMap[b.roomId]?.location || 'Starlight Main Property';
        if (location && !loc.toLowerCase().includes(location.toLowerCase())) return;
        if (!grouped[loc]) grouped[loc] = [];
        grouped[loc].push({ ...b, location: loc });
      });
      const report = Object.entries(grouped).map(([loc, bList]) => {
        const total = bList.length;
        const confirmed = bList.filter((b) => b.status?.toUpperCase() === 'CONFIRMED').length;
        return {
          location: loc,
          totalBookings: total,
          confirmedCount: confirmed,
          cancelledCount: total - confirmed,
          bookings: bList,
        };
      });
      setLocationBookingsData(report);
    } finally {
      setLocationBookingsLoading(false);
    }
  };

  // Handle Tab Navigation with automatic initial report data loading
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'date-report' && dateReportData.length === 0) {
      fetchDateWiseReport();
    } else if (tab === 'room-report') {
      const targetId = selectedReportRoomId || (rooms.length > 0 ? rooms[0].roomId : '');
      if (targetId && !selectedReportRoomId) {
        setSelectedReportRoomId(targetId);
        fetchRoomWiseReport(targetId);
      } else if (targetId && !roomReportData) {
        fetchRoomWiseReport(targetId);
      }
    } else if (tab === 'location-availability' && locationAvailData.length === 0) {
      fetchLocationAvailReport();
    } else if (tab === 'location-bookings' && locationBookingsData.length === 0) {
      fetchLocationBookingsReport();
    }
  };

  const filteredBookings = useMemo(() => {
    const term = bookingSearch.trim().toLowerCase();
    return enrichedBookings.filter((b) => {
      const matchesStatus =
        bookingStatusFilter === 'ALL' ||
        b.status?.toUpperCase() === bookingStatusFilter;
      const matchesTerm =
        !term ||
        String(b.bookingId).includes(term) ||
        String(b.userId).includes(term) ||
        String(b.roomId).includes(term) ||
        b.customerName.toLowerCase().includes(term) ||
        b.customerEmail.toLowerCase().includes(term) ||
        b.roomType.toLowerCase().includes(term);
      return matchesStatus && matchesTerm;
    });
  }, [enrichedBookings, bookingSearch, bookingStatusFilter]);

  // Dashboard Summary Metrics
  const totalRooms = rooms.length;
  const availableRooms = rooms.filter(
    (r) => r.availabilityStatus?.toUpperCase() === 'AVAILABLE'
  ).length;
  const unavailableRooms = totalRooms - availableRooms;

  const totalBookings = bookings.length;
  const confirmedBookingsList = enrichedBookings.filter(
    (b) => b.status?.toUpperCase() === 'CONFIRMED'
  );
  const confirmedBookingsCount = confirmedBookingsList.length;
  const cancelledBookingsCount = totalBookings - confirmedBookingsCount;

  const confirmedRevenue = confirmedBookingsList.reduce(
    (sum, b) => sum + (b.totalAmount || 0),
    0
  );
  const avgPrice =
    totalRooms > 0
      ? rooms.reduce((acc, r) => acc + Number(r.price || 0), 0) / totalRooms
      : 0;
  const uniqueBookingCustomers = new Set(bookings.map((b) => b.userId)).size;

  return (
    <div className="min-h-screen bg-[#faf8f5] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
                Administrative Management Console
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900">
              Starlight Admin Dashboard
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage room inventory, inspect all reservations, and monitor customer activity.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboardData}
              className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer shadow-sm"
              title="Refresh Dashboard Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2.5 rounded-xl text-slate-950 font-bold text-xs btn-gold-luxury transition shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Room</span>
            </button>
          </div>
        </div>

        {alert.message && (
          <AlertMessage
            type={alert.type}
            message={alert.message}
            onClose={() => setAlert({ type: '', message: '' })}
          />
        )}

        {/* Dashboard Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="bg-gradient-to-br from-[#0a1128] via-[#101b3b] to-[#172554] text-white rounded-3xl p-6 border border-amber-400/30 shadow-xl flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
              <Building className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-amber-300/80 uppercase tracking-wider block">
                Room Inventory
              </span>
              <span className="text-2xl font-black text-white font-serif">{totalRooms}</span>
              <span className="text-[11px] text-slate-300 block">
                {availableRooms} available • {unavailableRooms} unavailable
              </span>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-lg shadow-black/5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Total Bookings
              </span>
              <span className="text-2xl font-black text-emerald-700 font-serif">
                {totalBookings}
              </span>
              <span className="text-[11px] text-slate-500 block">
                {confirmedBookingsCount} confirmed • {cancelledBookingsCount} cancelled
              </span>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-amber-400/30 shadow-lg shadow-black/5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Confirmed Revenue
              </span>
              <span className="text-2xl font-black text-slate-900 font-serif">
                ${confirmedRevenue.toFixed(2)}
              </span>
              <span className="text-[11px] text-slate-500 block">
                Avg rate: ${avgPrice.toFixed(2)}/night
              </span>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-lg shadow-black/5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Guest Base
              </span>
              <span className="text-2xl font-black text-slate-900 font-serif">
                {totalRegisteredUsers || uniqueBookingCustomers}
              </span>
              <span className="text-[11px] text-slate-500 block">
                {uniqueBookingCustomers} with reservations
              </span>
            </div>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center gap-2.5 mb-8">
          <button
            type="button"
            onClick={() => handleTabChange('rooms')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'rooms'
                ? 'bg-gradient-to-r from-[#0a1128] to-[#172554] text-amber-300 border border-amber-400/40 shadow-lg shadow-black/10'
                : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 hover:text-slate-950 shadow-sm'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Room Inventory ({totalRooms})</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('bookings')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-gradient-to-r from-[#0a1128] to-[#172554] text-amber-300 border border-amber-400/40 shadow-lg shadow-black/10'
                : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 hover:text-slate-950 shadow-sm'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>All Bookings ({totalBookings})</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('date-report')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'date-report'
                ? 'bg-gradient-to-r from-[#0a1128] to-[#172554] text-amber-300 border border-amber-400/40 shadow-lg shadow-black/10'
                : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 hover:text-slate-950 shadow-sm'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Date-Wise Report</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('room-report')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'room-report'
                ? 'bg-gradient-to-r from-[#0a1128] to-[#172554] text-amber-300 border border-amber-400/40 shadow-lg shadow-black/10'
                : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 hover:text-slate-950 shadow-sm'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>Room-Wise Report</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('location-availability')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'location-availability'
                ? 'bg-gradient-to-r from-[#0a1128] to-[#172554] text-amber-300 border border-amber-400/40 shadow-lg shadow-black/10'
                : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 hover:text-slate-950 shadow-sm'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Location Availability</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('location-bookings')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'location-bookings'
                ? 'bg-gradient-to-r from-[#0a1128] to-[#172554] text-amber-300 border border-amber-400/40 shadow-lg shadow-black/10'
                : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 hover:text-slate-950 shadow-sm'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Location Bookings</span>
          </button>
        </div>

        {/* TAB 1: Room Inventory Management */}
        {activeTab === 'rooms' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Room Catalog Management
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rooms with active confirmed bookings are protected against accidental deletion.
                </p>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                Synchronized with Room & Booking Services
              </span>
            </div>

            {loading ? (
              <LoadingSpinner message="Querying room microservice inventory..." />
            ) : rooms.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-sm">
                No rooms found in repository. Click "Add New Room" to initialize inventory.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-4">Room ID</th>
                      <th className="px-6 py-4">Suite / Category</th>
                      <th className="px-6 py-4">Location</th>
                      <th className="px-6 py-4">Price / Night</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Active Bookings</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rooms.map((room) => {
                      const isAvail = room.availabilityStatus?.toUpperCase() === 'AVAILABLE';
                      const activeCount = activeBookingsByRoom[room.roomId] || 0;
                      return (
                        <tr key={room.roomId} className="hover:bg-slate-50/80 transition">
                          <td className="px-6 py-4 font-mono font-bold text-slate-900">
                            #{room.roomId}
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-900">
                            {room.roomType}
                          </td>
                          <td className="px-6 py-4 text-xs text-slate-600 font-medium">
                            {room.location || 'Starlight Main Property'}
                          </td>
                          <td className="px-6 py-4 font-serif font-bold text-slate-900 text-base">
                            ${Number(room.price).toFixed(2)}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                isAvail
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isAvail ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              {room.availabilityStatus || 'AVAILABLE'}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            {activeCount > 0 ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                                {activeCount} Confirmed
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">None</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleOpenEdit(room)}
                                className="p-2 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition cursor-pointer"
                                title="Edit Room"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteRoom(room.roomId)}
                                disabled={actionLoading}
                                className={`p-2 rounded-lg transition cursor-pointer ${
                                  activeCount > 0
                                    ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                    : 'text-slate-600 hover:text-rose-600 hover:bg-rose-50'
                                }`}
                                title={
                                  activeCount > 0
                                    ? 'Delete blocked while active confirmed bookings exist'
                                    : 'Delete Room'
                                }
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Date-Wise Booking Information */}
        {activeTab === 'date-report' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Administrative Reporting
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Date-Wise Booking Report
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Filter reservations by check-in date or custom range. Inspect guest identity, assigned room, and booking status.
                </p>
              </div>

              {/* Date Filters Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">From:</span>
                  <input
                    type="date"
                    value={dateFilterStart}
                    onChange={(e) => setDateFilterStart(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">To:</span>
                  <input
                    type="date"
                    value={dateFilterEnd}
                    onChange={(e) => setDateFilterEnd(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => fetchDateWiseReport(dateFilterStart, dateFilterEnd)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition shadow-sm cursor-pointer"
                >
                  Filter
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDateFilterStart('');
                    setDateFilterEnd('');
                    fetchDateWiseReport('', '');
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Quick Filter Presets */}
            <div className="px-6 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                Quick Ranges:
              </span>
              <button
                type="button"
                onClick={() => {
                  const today = new Date().toISOString().split('T')[0];
                  setDateFilterStart(today);
                  setDateFilterEnd(today);
                  fetchDateWiseReport(today, today);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 font-medium cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  const start = new Date().toISOString().split('T')[0];
                  const end = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
                  setDateFilterStart(start);
                  setDateFilterEnd(end);
                  fetchDateWiseReport(start, end);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 font-medium cursor-pointer"
              >
                Next 7 Days
              </button>
              <button
                type="button"
                onClick={() => {
                  const start = new Date().toISOString().split('T')[0];
                  const end = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
                  setDateFilterStart(start);
                  setDateFilterEnd(end);
                  fetchDateWiseReport(start, end);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 font-medium cursor-pointer"
              >
                Next 30 Days
              </button>
              <span className="text-slate-400 ml-auto font-medium">
                Found <strong className="text-slate-900">{dateReportData.length}</strong> bookings for selected dates
              </span>
            </div>

            {dateReportLoading ? (
              <LoadingSpinner message="Generating date-wise booking report..." />
            ) : dateReportData.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-sm">
                No bookings found with check-in dates matching the selected range.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-4">Booking ID</th>
                      <th className="px-6 py-4">Guest Details</th>
                      <th className="px-6 py-4">Room & Property</th>
                      <th className="px-6 py-4">Stay Dates</th>
                      <th className="px-6 py-4">Total Amount</th>
                      <th className="px-6 py-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dateReportData.map((b) => {
                      const isConfirmed = b.status?.toUpperCase() === 'CONFIRMED';
                      const nights = calculateNights(b.checkInDate, b.checkOutDate);
                      const amount = b.roomPrice != null ? Number(b.roomPrice) * nights : null;
                      return (
                        <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                          <td className="px-6 py-4 font-mono font-bold text-amber-600">
                            #{b.bookingId}
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              {b.customerName || `Guest #${b.userId}`}
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Mail className="w-3 h-3 text-slate-400" />
                              {b.customerEmail || 'Email unavailable'}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900">{b.roomType || `Room #${b.roomId}`}</div>
                            <div className="flex items-center gap-1 text-xs text-amber-600 font-medium mt-0.5">
                              <MapPin className="w-3 h-3 text-amber-500" />
                              <span>{b.location || 'Starlight Main Property'}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-xs">
                            <div className="font-semibold text-slate-800 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-amber-500" />
                              {b.checkInDate} → {b.checkOutDate}
                            </div>
                            <span className="text-[11px] text-slate-400 block mt-0.5 font-medium">
                              {nights} {nights === 1 ? 'night' : 'nights'}
                              {b.roomPrice != null && ` • $${Number(b.roomPrice).toFixed(2)}/nt`}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-serif font-bold text-slate-900">
                            {amount != null ? `$${amount.toFixed(2)}` : '—'}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                isConfirmed
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isConfirmed ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              {b.status || 'CONFIRMED'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Room-Wise Booking Information */}
        {activeTab === 'room-report' && (
          <div className="space-y-6">
            {/* Top Selector Card */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Suite Specific Audit
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Room-Wise Booking Information
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a room to inspect its reservation history with confirmed and cancelled bookings displayed separately.
                </p>
              </div>

              {/* Room Dropdown Selector */}
              <div className="flex items-center gap-3">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider whitespace-nowrap">
                  Select Room:
                </label>
                <select
                  value={selectedReportRoomId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedReportRoomId(id);
                    fetchRoomWiseReport(id);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50 focus:ring-2 focus:ring-amber-500 cursor-pointer"
                >
                  <option value="">-- Choose a Suite --</option>
                  {rooms.map((r) => (
                    <option key={r.roomId} value={r.roomId}>
                      Room #{r.roomId} - {r.roomType} (${Number(r.price).toFixed(2)}) [{r.location || 'Starlight Main'}]
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {roomReportLoading ? (
              <LoadingSpinner message="Loading room booking report..." />
            ) : !selectedReportRoomId || !roomReportData ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                Please select a room from the dropdown above to inspect its confirmed and cancelled bookings.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Room Overview Card */}
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-3xl p-6 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
                      <span>Room #{roomReportData.roomId}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        {roomReportData.location || 'Starlight Main Property'}
                      </span>
                    </div>
                    <h3 className="text-2xl font-serif font-black">{roomReportData.roomType}</h3>
                    <div className="text-xs text-slate-400 mt-1">
                      Standard Rate: <strong className="text-amber-300 font-serif text-sm">${Number(roomReportData.price || 0).toFixed(2)}</strong> / night
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="bg-white/10 backdrop-blur-md rounded-2xl px-4 py-3 text-center border border-white/10">
                      <span className="text-[10px] uppercase font-bold text-slate-300 block">Total Bookings</span>
                      <span className="text-2xl font-black font-serif text-white">{roomReportData.totalBookings}</span>
                    </div>
                    <div className="bg-emerald-500/20 backdrop-blur-md rounded-2xl px-4 py-3 text-center border border-emerald-400/30">
                      <span className="text-[10px] uppercase font-bold text-emerald-300 block">Confirmed</span>
                      <span className="text-2xl font-black font-serif text-emerald-300">{roomReportData.confirmedCount}</span>
                    </div>
                    <div className="bg-rose-500/20 backdrop-blur-md rounded-2xl px-4 py-3 text-center border border-rose-400/30">
                      <span className="text-[10px] uppercase font-bold text-rose-300 block">Cancelled</span>
                      <span className="text-2xl font-black font-serif text-rose-300">{roomReportData.cancelledCount}</span>
                    </div>
                  </div>
                </div>

                {/* Section A: Confirmed Bookings Table */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <h4 className="text-sm font-bold text-emerald-950 uppercase tracking-wider">
                        Confirmed Reservations ({roomReportData.confirmedBookings?.length || 0})
                      </h4>
                    </div>
                    <span className="text-xs text-emerald-700 font-medium">
                      Active Guest Stays
                    </span>
                  </div>

                  {!roomReportData.confirmedBookings || roomReportData.confirmedBookings.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No active confirmed bookings on record for this suite.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                          <tr>
                            <th className="px-6 py-3.5">Booking ID</th>
                            <th className="px-6 py-3.5">Guest Name & Email</th>
                            <th className="px-6 py-3.5">Check-In → Check-Out</th>
                            <th className="px-6 py-3.5">Stay Total</th>
                            <th className="px-6 py-3.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {roomReportData.confirmedBookings.map((b) => {
                            const nights = calculateNights(b.checkInDate, b.checkOutDate);
                            const total = b.roomPrice != null ? Number(b.roomPrice) * nights : null;
                            return (
                              <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                                <td className="px-6 py-3.5 font-mono font-bold text-amber-600">
                                  #{b.bookingId}
                                </td>
                                <td className="px-6 py-3.5">
                                  <div className="font-semibold text-slate-900">{b.customerName || `Guest #${b.userId}`}</div>
                                  <div className="text-xs text-slate-400">{b.customerEmail || 'Email unavailable'}</div>
                                </td>
                                <td className="px-6 py-3.5 text-xs">
                                  <div className="font-semibold text-slate-800">{b.checkInDate} → {b.checkOutDate}</div>
                                  <span className="text-[11px] text-slate-400 block">{nights} {nights === 1 ? 'night' : 'nights'}</span>
                                </td>
                                <td className="px-6 py-3.5 font-serif font-bold text-slate-900">
                                  {total != null ? `$${total.toFixed(2)}` : '—'}
                                </td>
                                <td className="px-6 py-3.5">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    CONFIRMED
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Section B: Cancelled Bookings Table */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-rose-600" />
                      <h4 className="text-sm font-bold text-rose-950 uppercase tracking-wider">
                        Cancelled Bookings ({roomReportData.cancelledBookings?.length || 0})
                      </h4>
                    </div>
                    <span className="text-xs text-rose-700 font-medium">
                      Dates Released
                    </span>
                  </div>

                  {!roomReportData.cancelledBookings || roomReportData.cancelledBookings.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No cancelled reservations recorded for this suite.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                          <tr>
                            <th className="px-6 py-3.5">Booking ID</th>
                            <th className="px-6 py-3.5">Guest Details</th>
                            <th className="px-6 py-3.5">Originally Scheduled</th>
                            <th className="px-6 py-3.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {roomReportData.cancelledBookings.map((b) => (
                            <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                              <td className="px-6 py-3.5 font-mono font-bold text-slate-400">
                                #{b.bookingId}
                              </td>
                              <td className="px-6 py-3.5">
                                <div className="font-semibold text-slate-700">{b.customerName || `Guest #${b.userId}`}</div>
                                <div className="text-xs text-slate-400">{b.customerEmail || 'Email unavailable'}</div>
                              </td>
                              <td className="px-6 py-3.5 text-xs text-slate-500">
                                {b.checkInDate} → {b.checkOutDate}
                              </td>
                              <td className="px-6 py-3.5">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-100 text-rose-800">
                                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                  CANCELLED
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Location-Wise Room Availability */}
        {activeTab === 'location-availability' && (
          <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Capacity Analytics
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Location-Wise Room Availability
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a property and target stay dates to inspect total rooms, live available rooms, and booked capacity.
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={selectedAvailLocation}
                  onChange={(e) => setSelectedAvailLocation(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">All Properties / Locations</option>
                  {distinctLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">In:</span>
                  <input
                    type="date"
                    value={availCheckIn}
                    onChange={(e) => setAvailCheckIn(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">Out:</span>
                  <input
                    type="date"
                    value={availCheckOut}
                    onChange={(e) => setAvailCheckOut(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => fetchLocationAvailReport(selectedAvailLocation, availCheckIn, availCheckOut)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition shadow-sm cursor-pointer"
                >
                  Inspect
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedAvailLocation('');
                    setAvailCheckIn('');
                    setAvailCheckOut('');
                    fetchLocationAvailReport('', '', '');
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            {locationAvailLoading ? (
              <LoadingSpinner message="Calculating property occupancy and room availability..." />
            ) : locationAvailData.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                No location inventory records matched the selected property filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {locationAvailData.map((loc) => {
                  const occupancyRate =
                    loc.totalRooms > 0 ? Math.round((loc.bookedRooms / loc.totalRooms) * 100) : 0;
                  return (
                    <div
                      key={loc.location}
                      className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
                    >
                      {/* Property Header */}
                      <div className="p-6 bg-slate-50/70 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-1.5 text-amber-600 text-xs font-bold uppercase tracking-wider mb-1">
                            <MapPin className="w-4 h-4 text-amber-500" />
                            <span>Property Destination</span>
                          </div>
                          <h3 className="text-xl font-serif font-black text-slate-900">
                            {loc.location}
                          </h3>
                          {loc.checkInDate && loc.checkOutDate && (
                            <span className="text-xs text-slate-400 font-medium block mt-0.5">
                              Availability for: {loc.checkInDate} → {loc.checkOutDate}
                            </span>
                          )}
                        </div>

                        {/* KPI Metrics */}
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="px-4 py-2 bg-white rounded-2xl border border-slate-200 text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total</span>
                            <span className="text-lg font-black text-slate-900 font-serif">{loc.totalRooms}</span>
                          </div>
                          <div className="px-4 py-2 bg-emerald-50 rounded-2xl border border-emerald-200 text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-emerald-700 block">Available</span>
                            <span className="text-lg font-black text-emerald-800 font-serif">{loc.availableRooms}</span>
                          </div>
                          <div className="px-4 py-2 bg-rose-50 rounded-2xl border border-rose-200 text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-rose-700 block">Booked</span>
                            <span className="text-lg font-black text-rose-800 font-serif">{loc.bookedRooms}</span>
                          </div>
                          <div className="px-4 py-2 bg-slate-900 text-white rounded-2xl text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-amber-300 block">Occupancy</span>
                            <span className="text-lg font-black text-white font-serif">{occupancyRate}%</span>
                          </div>
                        </div>
                      </div>

                      {/* Rooms Detail Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-600">
                          <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                            <tr>
                              <th className="px-6 py-3">Room ID</th>
                              <th className="px-6 py-3">Suite Type</th>
                              <th className="px-6 py-3">Price / Night</th>
                              <th className="px-6 py-3">Date Availability Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {loc.rooms?.map((rm) => (
                              <tr key={rm.roomId} className="hover:bg-slate-50/80 transition">
                                <td className="px-6 py-3.5 font-mono font-bold text-slate-900">
                                  #{rm.roomId}
                                </td>
                                <td className="px-6 py-3.5 font-semibold text-slate-900">
                                  {rm.roomType}
                                </td>
                                <td className="px-6 py-3.5 font-serif font-bold text-slate-900">
                                  ${Number(rm.price).toFixed(2)}
                                </td>
                                <td className="px-6 py-3.5">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                      rm.available
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        rm.available ? 'bg-emerald-500' : 'bg-rose-500'
                                      }`}
                                    />
                                    {rm.available ? 'AVAILABLE' : 'BOOKED'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: Location-Wise Booking Information */}
        {activeTab === 'location-bookings' && (
          <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Property Grouping
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Location-Wise Booking Information
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reservations grouped by resort property. Monitor booking status, customer identities, and dates per location.
                </p>
              </div>

              {/* Property Filter */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider whitespace-nowrap">
                  Filter Location:
                </label>
                <select
                  value={selectedLocBookingsProperty}
                  onChange={(e) => {
                    const loc = e.target.value;
                    setSelectedLocBookingsProperty(loc);
                    fetchLocationBookingsReport(loc);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50 focus:ring-2 focus:ring-amber-500 cursor-pointer"
                >
                  <option value="">All Resort Properties</option>
                  {distinctLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {locationBookingsLoading ? (
              <LoadingSpinner message="Aggregating property booking records..." />
            ) : locationBookingsData.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                No bookings found for the selected property.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {locationBookingsData.map((group) => (
                  <div
                    key={group.location}
                    className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
                  >
                    {/* Location Group Header */}
                    <div className="p-6 bg-slate-50/70 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                          <Building className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-serif font-bold text-slate-900 flex items-center gap-1.5">
                            {group.location}
                          </h3>
                          <span className="text-xs text-slate-400 font-medium">
                            {group.totalBookings} total {group.totalBookings === 1 ? 'reservation' : 'reservations'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                          {group.confirmedCount} Confirmed
                        </span>
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                          {group.cancelledCount} Cancelled
                        </span>
                      </div>
                    </div>

                    {/* Bookings Table for this Property */}
                    {group.bookings.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs">
                        No bookings on record for this location.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-600">
                          <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                            <tr>
                              <th className="px-6 py-3.5">Booking ID</th>
                              <th className="px-6 py-3.5">Customer</th>
                              <th className="px-6 py-3.5">Room</th>
                              <th className="px-6 py-3.5">Stay Dates</th>
                              <th className="px-6 py-3.5">Total Amount</th>
                              <th className="px-6 py-3.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {group.bookings.map((b) => {
                              const isConfirmed = b.status?.toUpperCase() === 'CONFIRMED';
                              const nights = calculateNights(b.checkInDate, b.checkOutDate);
                              const amount = b.roomPrice != null ? Number(b.roomPrice) * nights : null;
                              return (
                                <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                                  <td className="px-6 py-3.5 font-mono font-bold text-amber-600">
                                    #{b.bookingId}
                                  </td>
                                  <td className="px-6 py-3.5">
                                    <div className="font-semibold text-slate-900">{b.customerName || `Guest #${b.userId}`}</div>
                                    <div className="text-xs text-slate-400">{b.customerEmail || 'Email unavailable'}</div>
                                  </td>
                                  <td className="px-6 py-3.5">
                                    <div className="font-semibold text-slate-900">{b.roomType || `Room #${b.roomId}`}</div>
                                    <span className="text-[11px] text-slate-400 font-mono">Room #{b.roomId}</span>
                                  </td>
                                  <td className="px-6 py-3.5 text-xs">
                                    <div className="font-semibold text-slate-800">{b.checkInDate} → {b.checkOutDate}</div>
                                    <span className="text-[11px] text-slate-400 block">{nights} {nights === 1 ? 'night' : 'nights'}</span>
                                  </td>
                                  <td className="px-6 py-3.5 font-serif font-bold text-slate-900">
                                    {amount != null ? `$${amount.toFixed(2)}` : '—'}
                                  </td>
                                  <td className="px-6 py-3.5">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                        isConfirmed
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-rose-100 text-rose-800'
                                      }`}
                                    >
                                      {isConfirmed ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                      ) : (
                                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                      )}
                                      {b.status || 'CONFIRMED'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: All Bookings & Customer Details */}
        {activeTab === 'bookings' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  All Reservations & Customer Details
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  View booking status, guest identity, suite assignment, and stay totals across all customers.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search guest, email, room, #ID..."
                    className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium w-full sm:w-64 focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 focus:ring-2 focus:ring-amber-500"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
            </div>

            {loading ? (
              <LoadingSpinner message="Retrieving reservations and customer records..." />
            ) : filteredBookings.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-sm">
                {bookings.length === 0
                  ? 'No bookings have been created yet.'
                  : 'No bookings match your current search or status filter.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-4">Booking ID</th>
                      <th className="px-6 py-4">Customer Details</th>
                      <th className="px-6 py-4">Room</th>
                      <th className="px-6 py-4">Stay Dates</th>
                      <th className="px-6 py-4">Total</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBookings.map((booking) => {
                      const isConfirmed = booking.status?.toUpperCase() === 'CONFIRMED';
                      const isCancelling = cancellingBookingId === booking.bookingId;
                      return (
                        <tr key={booking.bookingId} className="hover:bg-slate-50/80 transition">
                          <td className="px-6 py-4 font-mono font-bold text-amber-600">
                            #{booking.bookingId}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5 text-slate-400" />
                                {booking.customerName}
                              </span>
                              <span className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                                <Mail className="w-3 h-3 text-slate-400" />
                                {booking.customerEmail}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400 mt-0.5">
                                Customer ID: #{booking.userId}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900">{booking.roomType}</div>
                            <div className="text-xs text-slate-400 font-mono">
                              Room #{booking.roomId}
                              {booking.roomPrice != null &&
                                ` â€¢ $${Number(booking.roomPrice).toFixed(2)}/night`}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-xs">
                            <div className="flex items-center gap-1.5 font-medium text-slate-800">
                              <Calendar className="w-3.5 h-3.5 text-amber-500" />
                              <span>
                                {booking.checkInDate} â†’ {booking.checkOutDate}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400 block mt-0.5">
                              {booking.nights} {booking.nights === 1 ? 'night' : 'nights'}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-serif font-bold text-slate-900">
                            {booking.totalAmount != null
                              ? `$${booking.totalAmount.toFixed(2)}`
                              : 'â€”'}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                isConfirmed
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {isConfirmed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              )}
                              {booking.status || 'CONFIRMED'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {isConfirmed ? (
                              <button
                                onClick={() => handleCancelBooking(booking.bookingId)}
                                disabled={isCancelling}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition cursor-pointer disabled:opacity-50"
                                title="Cancel Booking"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>{isCancelling ? 'Cancelling...' : 'Cancel'}</span>
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400">Closed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Date-Wise Booking Information */}
        {activeTab === 'date-report' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Administrative Reporting
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Date-Wise Booking Report
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Filter reservations by check-in date or custom range. Inspect guest identity, assigned room, and booking status.
                </p>
              </div>

              {/* Date Filters Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">From:</span>
                  <input
                    type="date"
                    value={dateFilterStart}
                    onChange={(e) => setDateFilterStart(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">To:</span>
                  <input
                    type="date"
                    value={dateFilterEnd}
                    onChange={(e) => setDateFilterEnd(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => fetchDateWiseReport(dateFilterStart, dateFilterEnd)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition shadow-sm cursor-pointer"
                >
                  Filter
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDateFilterStart('');
                    setDateFilterEnd('');
                    fetchDateWiseReport('', '');
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Quick Filter Presets */}
            <div className="px-6 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                Quick Ranges:
              </span>
              <button
                type="button"
                onClick={() => {
                  const today = new Date().toISOString().split('T')[0];
                  setDateFilterStart(today);
                  setDateFilterEnd(today);
                  fetchDateWiseReport(today, today);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 font-medium cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  const start = new Date().toISOString().split('T')[0];
                  const end = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
                  setDateFilterStart(start);
                  setDateFilterEnd(end);
                  fetchDateWiseReport(start, end);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 font-medium cursor-pointer"
              >
                Next 7 Days
              </button>
              <button
                type="button"
                onClick={() => {
                  const start = new Date().toISOString().split('T')[0];
                  const end = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
                  setDateFilterStart(start);
                  setDateFilterEnd(end);
                  fetchDateWiseReport(start, end);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 font-medium cursor-pointer"
              >
                Next 30 Days
              </button>
              <span className="text-slate-400 ml-auto font-medium">
                Found <strong className="text-slate-900">{dateReportData.length}</strong> bookings for selected dates
              </span>
            </div>

            {dateReportLoading ? (
              <LoadingSpinner message="Generating date-wise booking report..." />
            ) : dateReportData.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-sm">
                No bookings found with check-in dates matching the selected range.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-4">Booking ID</th>
                      <th className="px-6 py-4">Guest Details</th>
                      <th className="px-6 py-4">Room & Property</th>
                      <th className="px-6 py-4">Stay Dates</th>
                      <th className="px-6 py-4">Total Amount</th>
                      <th className="px-6 py-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dateReportData.map((b) => {
                      const isConfirmed = b.status?.toUpperCase() === 'CONFIRMED';
                      const nights = calculateNights(b.checkInDate, b.checkOutDate);
                      const amount = b.roomPrice != null ? Number(b.roomPrice) * nights : null;
                      return (
                        <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                          <td className="px-6 py-4 font-mono font-bold text-amber-600">
                            #{b.bookingId}
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              {b.customerName || `Guest #${b.userId}`}
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Mail className="w-3 h-3 text-slate-400" />
                              {b.customerEmail || 'Email unavailable'}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900">{b.roomType || `Room #${b.roomId}`}</div>
                            <div className="flex items-center gap-1 text-xs text-amber-600 font-medium mt-0.5">
                              <MapPin className="w-3 h-3 text-amber-500" />
                              <span>{b.location || 'Starlight Main Property'}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-xs">
                            <div className="font-semibold text-slate-800 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-amber-500" />
                              {b.checkInDate} â†’ {b.checkOutDate}
                            </div>
                            <span className="text-[11px] text-slate-400 block mt-0.5 font-medium">
                              {nights} {nights === 1 ? 'night' : 'nights'}
                              {b.roomPrice != null && ` â€¢ $${Number(b.roomPrice).toFixed(2)}/nt`}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-serif font-bold text-slate-900">
                            {amount != null ? `$${amount.toFixed(2)}` : 'â€”'}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                isConfirmed
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isConfirmed ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              {b.status || 'CONFIRMED'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Room-Wise Booking Information */}
        {activeTab === 'room-report' && (
          <div className="space-y-6">
            {/* Top Selector Card */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Suite Specific Audit
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Room-Wise Booking Information
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a room to inspect its reservation history with confirmed and cancelled bookings displayed separately.
                </p>
              </div>

              {/* Room Dropdown Selector */}
              <div className="flex items-center gap-3">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider whitespace-nowrap">
                  Select Room:
                </label>
                <select
                  value={selectedReportRoomId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedReportRoomId(id);
                    fetchRoomWiseReport(id);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50 focus:ring-2 focus:ring-amber-500 cursor-pointer"
                >
                  <option value="">-- Choose a Suite --</option>
                  {rooms.map((r) => (
                    <option key={r.roomId} value={r.roomId}>
                      Room #{r.roomId} - {r.roomType} (${Number(r.price).toFixed(2)}) [{r.location || 'Starlight Main'}]
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {roomReportLoading ? (
              <LoadingSpinner message="Loading room booking report..." />
            ) : !selectedReportRoomId || !roomReportData ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                Please select a room from the dropdown above to inspect its confirmed and cancelled bookings.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Room Overview Card */}
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-3xl p-6 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
                      <span>Room #{roomReportData.roomId}</span>
                      <span>â€¢</span>
                      <span className="flex items-center gap-1 text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        {roomReportData.location || 'Starlight Main Property'}
                      </span>
                    </div>
                    <h3 className="text-2xl font-serif font-black">{roomReportData.roomType}</h3>
                    <div className="text-xs text-slate-400 mt-1">
                      Standard Rate: <strong className="text-amber-300 font-serif text-sm">${Number(roomReportData.price || 0).toFixed(2)}</strong> / night
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="bg-white/10 backdrop-blur-md rounded-2xl px-4 py-3 text-center border border-white/10">
                      <span className="text-[10px] uppercase font-bold text-slate-300 block">Total Bookings</span>
                      <span className="text-2xl font-black font-serif text-white">{roomReportData.totalBookings}</span>
                    </div>
                    <div className="bg-emerald-500/20 backdrop-blur-md rounded-2xl px-4 py-3 text-center border border-emerald-400/30">
                      <span className="text-[10px] uppercase font-bold text-emerald-300 block">Confirmed</span>
                      <span className="text-2xl font-black font-serif text-emerald-300">{roomReportData.confirmedCount}</span>
                    </div>
                    <div className="bg-rose-500/20 backdrop-blur-md rounded-2xl px-4 py-3 text-center border border-rose-400/30">
                      <span className="text-[10px] uppercase font-bold text-rose-300 block">Cancelled</span>
                      <span className="text-2xl font-black font-serif text-rose-300">{roomReportData.cancelledCount}</span>
                    </div>
                  </div>
                </div>

                {/* Section A: Confirmed Bookings Table */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <h4 className="text-sm font-bold text-emerald-950 uppercase tracking-wider">
                        Confirmed Reservations ({roomReportData.confirmedBookings?.length || 0})
                      </h4>
                    </div>
                    <span className="text-xs text-emerald-700 font-medium">
                      Active Guest Stays
                    </span>
                  </div>

                  {!roomReportData.confirmedBookings || roomReportData.confirmedBookings.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No active confirmed bookings on record for this suite.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                          <tr>
                            <th className="px-6 py-3.5">Booking ID</th>
                            <th className="px-6 py-3.5">Guest Name & Email</th>
                            <th className="px-6 py-3.5">Check-In â†’ Check-Out</th>
                            <th className="px-6 py-3.5">Stay Total</th>
                            <th className="px-6 py-3.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {roomReportData.confirmedBookings.map((b) => {
                            const nights = calculateNights(b.checkInDate, b.checkOutDate);
                            const total = b.roomPrice != null ? Number(b.roomPrice) * nights : null;
                            return (
                              <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                                <td className="px-6 py-3.5 font-mono font-bold text-amber-600">
                                  #{b.bookingId}
                                </td>
                                <td className="px-6 py-3.5">
                                  <div className="font-semibold text-slate-900">{b.customerName || `Guest #${b.userId}`}</div>
                                  <div className="text-xs text-slate-400">{b.customerEmail || 'Email unavailable'}</div>
                                </td>
                                <td className="px-6 py-3.5 text-xs">
                                  <div className="font-semibold text-slate-800">{b.checkInDate} â†’ {b.checkOutDate}</div>
                                  <span className="text-[11px] text-slate-400 block">{nights} {nights === 1 ? 'night' : 'nights'}</span>
                                </td>
                                <td className="px-6 py-3.5 font-serif font-bold text-slate-900">
                                  {total != null ? `$${total.toFixed(2)}` : 'â€”'}
                                </td>
                                <td className="px-6 py-3.5">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    CONFIRMED
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Section B: Cancelled Bookings Table */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-rose-600" />
                      <h4 className="text-sm font-bold text-rose-950 uppercase tracking-wider">
                        Cancelled Bookings ({roomReportData.cancelledBookings?.length || 0})
                      </h4>
                    </div>
                    <span className="text-xs text-rose-700 font-medium">
                      Dates Released
                    </span>
                  </div>

                  {!roomReportData.cancelledBookings || roomReportData.cancelledBookings.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No cancelled reservations recorded for this suite.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                          <tr>
                            <th className="px-6 py-3.5">Booking ID</th>
                            <th className="px-6 py-3.5">Guest Details</th>
                            <th className="px-6 py-3.5">Originally Scheduled</th>
                            <th className="px-6 py-3.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {roomReportData.cancelledBookings.map((b) => (
                            <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                              <td className="px-6 py-3.5 font-mono font-bold text-slate-400">
                                #{b.bookingId}
                              </td>
                              <td className="px-6 py-3.5">
                                <div className="font-semibold text-slate-700">{b.customerName || `Guest #${b.userId}`}</div>
                                <div className="text-xs text-slate-400">{b.customerEmail || 'Email unavailable'}</div>
                              </td>
                              <td className="px-6 py-3.5 text-xs text-slate-500">
                                {b.checkInDate} â†’ {b.checkOutDate}
                              </td>
                              <td className="px-6 py-3.5">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-100 text-rose-800">
                                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                  CANCELLED
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Location-Wise Room Availability */}
        {activeTab === 'location-availability' && (
          <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Capacity Analytics
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Location-Wise Room Availability
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a property and target stay dates to inspect total rooms, live available rooms, and booked capacity.
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={selectedAvailLocation}
                  onChange={(e) => setSelectedAvailLocation(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">All Properties / Locations</option>
                  {distinctLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">In:</span>
                  <input
                    type="date"
                    value={availCheckIn}
                    onChange={(e) => setAvailCheckIn(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">Out:</span>
                  <input
                    type="date"
                    value={availCheckOut}
                    onChange={(e) => setAvailCheckOut(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => fetchLocationAvailReport(selectedAvailLocation, availCheckIn, availCheckOut)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition shadow-sm cursor-pointer"
                >
                  Inspect
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedAvailLocation('');
                    setAvailCheckIn('');
                    setAvailCheckOut('');
                    fetchLocationAvailReport('', '', '');
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            {locationAvailLoading ? (
              <LoadingSpinner message="Calculating property occupancy and room availability..." />
            ) : locationAvailData.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                No location inventory records matched the selected property filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {locationAvailData.map((loc) => {
                  const occupancyRate =
                    loc.totalRooms > 0 ? Math.round((loc.bookedRooms / loc.totalRooms) * 100) : 0;
                  return (
                    <div
                      key={loc.location}
                      className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
                    >
                      {/* Property Header */}
                      <div className="p-6 bg-slate-50/70 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-1.5 text-amber-600 text-xs font-bold uppercase tracking-wider mb-1">
                            <MapPin className="w-4 h-4 text-amber-500" />
                            <span>Property Destination</span>
                          </div>
                          <h3 className="text-xl font-serif font-black text-slate-900">
                            {loc.location}
                          </h3>
                          {loc.checkInDate && loc.checkOutDate && (
                            <span className="text-xs text-slate-400 font-medium block mt-0.5">
                              Availability for: {loc.checkInDate} â†’ {loc.checkOutDate}
                            </span>
                          )}
                        </div>

                        {/* KPI Metrics */}
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="px-4 py-2 bg-white rounded-2xl border border-slate-200 text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total</span>
                            <span className="text-lg font-black text-slate-900 font-serif">{loc.totalRooms}</span>
                          </div>
                          <div className="px-4 py-2 bg-emerald-50 rounded-2xl border border-emerald-200 text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-emerald-700 block">Available</span>
                            <span className="text-lg font-black text-emerald-800 font-serif">{loc.availableRooms}</span>
                          </div>
                          <div className="px-4 py-2 bg-rose-50 rounded-2xl border border-rose-200 text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-rose-700 block">Booked</span>
                            <span className="text-lg font-black text-rose-800 font-serif">{loc.bookedRooms}</span>
                          </div>
                          <div className="px-4 py-2 bg-slate-900 text-white rounded-2xl text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-amber-300 block">Occupancy</span>
                            <span className="text-lg font-black text-white font-serif">{occupancyRate}%</span>
                          </div>
                        </div>
                      </div>

                      {/* Rooms Detail Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-600">
                          <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                            <tr>
                              <th className="px-6 py-3">Room ID</th>
                              <th className="px-6 py-3">Suite Type</th>
                              <th className="px-6 py-3">Price / Night</th>
                              <th className="px-6 py-3">Date Availability Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {loc.rooms?.map((rm) => (
                              <tr key={rm.roomId} className="hover:bg-slate-50/80 transition">
                                <td className="px-6 py-3.5 font-mono font-bold text-slate-900">
                                  #{rm.roomId}
                                </td>
                                <td className="px-6 py-3.5 font-semibold text-slate-900">
                                  {rm.roomType}
                                </td>
                                <td className="px-6 py-3.5 font-serif font-bold text-slate-900">
                                  ${Number(rm.price).toFixed(2)}
                                </td>
                                <td className="px-6 py-3.5">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                      rm.available
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        rm.available ? 'bg-emerald-500' : 'bg-rose-500'
                                      }`}
                                    />
                                    {rm.available ? 'AVAILABLE' : 'BOOKED'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: Location-Wise Booking Information */}
        {activeTab === 'location-bookings' && (
          <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Property Grouping
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Location-Wise Booking Information
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reservations grouped by resort property. Monitor booking status, customer identities, and dates per location.
                </p>
              </div>

              {/* Property Filter */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider whitespace-nowrap">
                  Filter Location:
                </label>
                <select
                  value={selectedLocBookingsProperty}
                  onChange={(e) => {
                    const loc = e.target.value;
                    setSelectedLocBookingsProperty(loc);
                    fetchLocationBookingsReport(loc);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50 focus:ring-2 focus:ring-amber-500 cursor-pointer"
                >
                  <option value="">All Resort Properties</option>
                  {distinctLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {locationBookingsLoading ? (
              <LoadingSpinner message="Aggregating property booking records..." />
            ) : locationBookingsData.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                No bookings found for the selected property.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {locationBookingsData.map((group) => (
                  <div
                    key={group.location}
                    className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
                  >
                    {/* Location Group Header */}
                    <div className="p-6 bg-slate-50/70 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                          <Building className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-serif font-bold text-slate-900 flex items-center gap-1.5">
                            {group.location}
                          </h3>
                          <span className="text-xs text-slate-400 font-medium">
                            {group.totalBookings} total {group.totalBookings === 1 ? 'reservation' : 'reservations'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                          {group.confirmedCount} Confirmed
                        </span>
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                          {group.cancelledCount} Cancelled
                        </span>
                      </div>
                    </div>

                    {/* Bookings Table for this Property */}
                    {group.bookings.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs">
                        No bookings on record for this location.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-600">
                          <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                            <tr>
                              <th className="px-6 py-3.5">Booking ID</th>
                              <th className="px-6 py-3.5">Customer</th>
                              <th className="px-6 py-3.5">Room</th>
                              <th className="px-6 py-3.5">Stay Dates</th>
                              <th className="px-6 py-3.5">Total Amount</th>
                              <th className="px-6 py-3.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {group.bookings.map((b) => {
                              const isConfirmed = b.status?.toUpperCase() === 'CONFIRMED';
                              const nights = calculateNights(b.checkInDate, b.checkOutDate);
                              const amount = b.roomPrice != null ? Number(b.roomPrice) * nights : null;
                              return (
                                <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                                  <td className="px-6 py-3.5 font-mono font-bold text-amber-600">
                                    #{b.bookingId}
                                  </td>
                                  <td className="px-6 py-3.5">
                                    <div className="font-semibold text-slate-900">{b.customerName || `Guest #${b.userId}`}</div>
                                    <div className="text-xs text-slate-400">{b.customerEmail || 'Email unavailable'}</div>
                                  </td>
                                  <td className="px-6 py-3.5">
                                    <div className="font-semibold text-slate-900">{b.roomType || `Room #${b.roomId}`}</div>
                                    <span className="text-[11px] text-slate-400 font-mono">Room #{b.roomId}</span>
                                  </td>
                                  <td className="px-6 py-3.5 text-xs">
                                    <div className="font-semibold text-slate-800">{b.checkInDate} â†’ {b.checkOutDate}</div>
                                    <span className="text-[11px] text-slate-400 block">{nights} {nights === 1 ? 'night' : 'nights'}</span>
                                  </td>
                                  <td className="px-6 py-3.5 font-serif font-bold text-slate-900">
                                    {amount != null ? `$${amount.toFixed(2)}` : 'â€”'}
                                  </td>
                                  <td className="px-6 py-3.5">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                        isConfirmed
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-rose-100 text-rose-800'
                                      }`}
                                    >
                                      {isConfirmed ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                      ) : (
                                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                      )}
                                      {b.status || 'CONFIRMED'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Date-Wise Booking Information */}
        {activeTab === 'date-report' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Administrative Reporting
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Date-Wise Booking Report
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Filter reservations by check-in date or custom range. Inspect guest identity, assigned room, and booking status.
                </p>
              </div>

              {/* Date Filters Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">From:</span>
                  <input
                    type="date"
                    value={dateFilterStart}
                    onChange={(e) => setDateFilterStart(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">To:</span>
                  <input
                    type="date"
                    value={dateFilterEnd}
                    onChange={(e) => setDateFilterEnd(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => fetchDateWiseReport(dateFilterStart, dateFilterEnd)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition shadow-sm cursor-pointer"
                >
                  Filter
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDateFilterStart('');
                    setDateFilterEnd('');
                    fetchDateWiseReport('', '');
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Quick Filter Presets */}
            <div className="px-6 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                Quick Ranges:
              </span>
              <button
                type="button"
                onClick={() => {
                  const today = new Date().toISOString().split('T')[0];
                  setDateFilterStart(today);
                  setDateFilterEnd(today);
                  fetchDateWiseReport(today, today);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 font-medium cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  const start = new Date().toISOString().split('T')[0];
                  const end = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
                  setDateFilterStart(start);
                  setDateFilterEnd(end);
                  fetchDateWiseReport(start, end);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 font-medium cursor-pointer"
              >
                Next 7 Days
              </button>
              <button
                type="button"
                onClick={() => {
                  const start = new Date().toISOString().split('T')[0];
                  const end = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
                  setDateFilterStart(start);
                  setDateFilterEnd(end);
                  fetchDateWiseReport(start, end);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 font-medium cursor-pointer"
              >
                Next 30 Days
              </button>
              <span className="text-slate-400 ml-auto font-medium">
                Found <strong className="text-slate-900">{dateReportData.length}</strong> bookings for selected dates
              </span>
            </div>

            {dateReportLoading ? (
              <LoadingSpinner message="Generating date-wise booking report..." />
            ) : dateReportData.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-sm">
                No bookings found with check-in dates matching the selected range.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-4">Booking ID</th>
                      <th className="px-6 py-4">Guest Details</th>
                      <th className="px-6 py-4">Room & Property</th>
                      <th className="px-6 py-4">Stay Dates</th>
                      <th className="px-6 py-4">Total Amount</th>
                      <th className="px-6 py-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dateReportData.map((b) => {
                      const isConfirmed = b.status?.toUpperCase() === 'CONFIRMED';
                      const nights = calculateNights(b.checkInDate, b.checkOutDate);
                      const amount = b.roomPrice != null ? Number(b.roomPrice) * nights : null;
                      return (
                        <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                          <td className="px-6 py-4 font-mono font-bold text-amber-600">
                            #{b.bookingId}
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              {b.customerName || `Guest #${b.userId}`}
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Mail className="w-3 h-3 text-slate-400" />
                              {b.customerEmail || 'Email unavailable'}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900">{b.roomType || `Room #${b.roomId}`}</div>
                            <div className="flex items-center gap-1 text-xs text-amber-600 font-medium mt-0.5">
                              <MapPin className="w-3 h-3 text-amber-500" />
                              <span>{b.location || 'Starlight Main Property'}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-xs">
                            <div className="font-semibold text-slate-800 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-amber-500" />
                              {b.checkInDate} → {b.checkOutDate}
                            </div>
                            <span className="text-[11px] text-slate-400 block mt-0.5 font-medium">
                              {nights} {nights === 1 ? 'night' : 'nights'}
                              {b.roomPrice != null && ` • $${Number(b.roomPrice).toFixed(2)}/nt`}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-serif font-bold text-slate-900">
                            {amount != null ? `$${amount.toFixed(2)}` : '—'}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                isConfirmed
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isConfirmed ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              {b.status || 'CONFIRMED'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Room-Wise Booking Information */}
        {activeTab === 'room-report' && (
          <div className="space-y-6">
            {/* Top Selector Card */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Suite Specific Audit
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Room-Wise Booking Information
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a room to inspect its reservation history with confirmed and cancelled bookings displayed separately.
                </p>
              </div>

              {/* Room Dropdown Selector */}
              <div className="flex items-center gap-3">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider whitespace-nowrap">
                  Select Room:
                </label>
                <select
                  value={selectedReportRoomId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedReportRoomId(id);
                    fetchRoomWiseReport(id);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50 focus:ring-2 focus:ring-amber-500 cursor-pointer"
                >
                  <option value="">-- Choose a Suite --</option>
                  {rooms.map((r) => (
                    <option key={r.roomId} value={r.roomId}>
                      Room #{r.roomId} - {r.roomType} (${Number(r.price).toFixed(2)}) [{r.location || 'Starlight Main'}]
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {roomReportLoading ? (
              <LoadingSpinner message="Loading room booking report..." />
            ) : !selectedReportRoomId || !roomReportData ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                Please select a room from the dropdown above to inspect its confirmed and cancelled bookings.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Room Overview Card */}
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-3xl p-6 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
                      <span>Room #{roomReportData.roomId}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        {roomReportData.location || 'Starlight Main Property'}
                      </span>
                    </div>
                    <h3 className="text-2xl font-serif font-black">{roomReportData.roomType}</h3>
                    <div className="text-xs text-slate-400 mt-1">
                      Standard Rate: <strong className="text-amber-300 font-serif text-sm">${Number(roomReportData.price || 0).toFixed(2)}</strong> / night
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="bg-white/10 backdrop-blur-md rounded-2xl px-4 py-3 text-center border border-white/10">
                      <span className="text-[10px] uppercase font-bold text-slate-300 block">Total Bookings</span>
                      <span className="text-2xl font-black font-serif text-white">{roomReportData.totalBookings}</span>
                    </div>
                    <div className="bg-emerald-500/20 backdrop-blur-md rounded-2xl px-4 py-3 text-center border border-emerald-400/30">
                      <span className="text-[10px] uppercase font-bold text-emerald-300 block">Confirmed</span>
                      <span className="text-2xl font-black font-serif text-emerald-300">{roomReportData.confirmedCount}</span>
                    </div>
                    <div className="bg-rose-500/20 backdrop-blur-md rounded-2xl px-4 py-3 text-center border border-rose-400/30">
                      <span className="text-[10px] uppercase font-bold text-rose-300 block">Cancelled</span>
                      <span className="text-2xl font-black font-serif text-rose-300">{roomReportData.cancelledCount}</span>
                    </div>
                  </div>
                </div>

                {/* Section A: Confirmed Bookings Table */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <h4 className="text-sm font-bold text-emerald-950 uppercase tracking-wider">
                        Confirmed Reservations ({roomReportData.confirmedBookings?.length || 0})
                      </h4>
                    </div>
                    <span className="text-xs text-emerald-700 font-medium">
                      Active Guest Stays
                    </span>
                  </div>

                  {!roomReportData.confirmedBookings || roomReportData.confirmedBookings.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No active confirmed bookings on record for this suite.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                          <tr>
                            <th className="px-6 py-3.5">Booking ID</th>
                            <th className="px-6 py-3.5">Guest Name & Email</th>
                            <th className="px-6 py-3.5">Check-In → Check-Out</th>
                            <th className="px-6 py-3.5">Stay Total</th>
                            <th className="px-6 py-3.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {roomReportData.confirmedBookings.map((b) => {
                            const nights = calculateNights(b.checkInDate, b.checkOutDate);
                            const total = b.roomPrice != null ? Number(b.roomPrice) * nights : null;
                            return (
                              <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                                <td className="px-6 py-3.5 font-mono font-bold text-amber-600">
                                  #{b.bookingId}
                                </td>
                                <td className="px-6 py-3.5">
                                  <div className="font-semibold text-slate-900">{b.customerName || `Guest #${b.userId}`}</div>
                                  <div className="text-xs text-slate-400">{b.customerEmail || 'Email unavailable'}</div>
                                </td>
                                <td className="px-6 py-3.5 text-xs">
                                  <div className="font-semibold text-slate-800">{b.checkInDate} → {b.checkOutDate}</div>
                                  <span className="text-[11px] text-slate-400 block">{nights} {nights === 1 ? 'night' : 'nights'}</span>
                                </td>
                                <td className="px-6 py-3.5 font-serif font-bold text-slate-900">
                                  {total != null ? `$${total.toFixed(2)}` : '—'}
                                </td>
                                <td className="px-6 py-3.5">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    CONFIRMED
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Section B: Cancelled Bookings Table */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-rose-600" />
                      <h4 className="text-sm font-bold text-rose-950 uppercase tracking-wider">
                        Cancelled Bookings ({roomReportData.cancelledBookings?.length || 0})
                      </h4>
                    </div>
                    <span className="text-xs text-rose-700 font-medium">
                      Dates Released
                    </span>
                  </div>

                  {!roomReportData.cancelledBookings || roomReportData.cancelledBookings.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No cancelled reservations recorded for this suite.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                          <tr>
                            <th className="px-6 py-3.5">Booking ID</th>
                            <th className="px-6 py-3.5">Guest Details</th>
                            <th className="px-6 py-3.5">Originally Scheduled</th>
                            <th className="px-6 py-3.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {roomReportData.cancelledBookings.map((b) => (
                            <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                              <td className="px-6 py-3.5 font-mono font-bold text-slate-400">
                                #{b.bookingId}
                              </td>
                              <td className="px-6 py-3.5">
                                <div className="font-semibold text-slate-700">{b.customerName || `Guest #${b.userId}`}</div>
                                <div className="text-xs text-slate-400">{b.customerEmail || 'Email unavailable'}</div>
                              </td>
                              <td className="px-6 py-3.5 text-xs text-slate-500">
                                {b.checkInDate} → {b.checkOutDate}
                              </td>
                              <td className="px-6 py-3.5">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-100 text-rose-800">
                                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                  CANCELLED
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Location-Wise Room Availability */}
        {activeTab === 'location-availability' && (
          <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Capacity Analytics
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Location-Wise Room Availability
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a property and target stay dates to inspect total rooms, live available rooms, and booked capacity.
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={selectedAvailLocation}
                  onChange={(e) => setSelectedAvailLocation(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">All Properties / Locations</option>
                  {distinctLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">In:</span>
                  <input
                    type="date"
                    value={availCheckIn}
                    onChange={(e) => setAvailCheckIn(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs text-slate-500 font-semibold">Out:</span>
                  <input
                    type="date"
                    value={availCheckOut}
                    onChange={(e) => setAvailCheckOut(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => fetchLocationAvailReport(selectedAvailLocation, availCheckIn, availCheckOut)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition shadow-sm cursor-pointer"
                >
                  Inspect
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedAvailLocation('');
                    setAvailCheckIn('');
                    setAvailCheckOut('');
                    fetchLocationAvailReport('', '', '');
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            {locationAvailLoading ? (
              <LoadingSpinner message="Calculating property occupancy and room availability..." />
            ) : locationAvailData.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                No location inventory records matched the selected property filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {locationAvailData.map((loc) => {
                  const occupancyRate =
                    loc.totalRooms > 0 ? Math.round((loc.bookedRooms / loc.totalRooms) * 100) : 0;
                  return (
                    <div
                      key={loc.location}
                      className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
                    >
                      {/* Property Header */}
                      <div className="p-6 bg-slate-50/70 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-1.5 text-amber-600 text-xs font-bold uppercase tracking-wider mb-1">
                            <MapPin className="w-4 h-4 text-amber-500" />
                            <span>Property Destination</span>
                          </div>
                          <h3 className="text-xl font-serif font-black text-slate-900">
                            {loc.location}
                          </h3>
                          {loc.checkInDate && loc.checkOutDate && (
                            <span className="text-xs text-slate-400 font-medium block mt-0.5">
                              Availability for: {loc.checkInDate} → {loc.checkOutDate}
                            </span>
                          )}
                        </div>

                        {/* KPI Metrics */}
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="px-4 py-2 bg-white rounded-2xl border border-slate-200 text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total</span>
                            <span className="text-lg font-black text-slate-900 font-serif">{loc.totalRooms}</span>
                          </div>
                          <div className="px-4 py-2 bg-emerald-50 rounded-2xl border border-emerald-200 text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-emerald-700 block">Available</span>
                            <span className="text-lg font-black text-emerald-800 font-serif">{loc.availableRooms}</span>
                          </div>
                          <div className="px-4 py-2 bg-rose-50 rounded-2xl border border-rose-200 text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-rose-700 block">Booked</span>
                            <span className="text-lg font-black text-rose-800 font-serif">{loc.bookedRooms}</span>
                          </div>
                          <div className="px-4 py-2 bg-slate-900 text-white rounded-2xl text-center shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-amber-300 block">Occupancy</span>
                            <span className="text-lg font-black text-white font-serif">{occupancyRate}%</span>
                          </div>
                        </div>
                      </div>

                      {/* Rooms Detail Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-600">
                          <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                            <tr>
                              <th className="px-6 py-3">Room ID</th>
                              <th className="px-6 py-3">Suite Type</th>
                              <th className="px-6 py-3">Price / Night</th>
                              <th className="px-6 py-3">Date Availability Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {loc.rooms?.map((rm) => (
                              <tr key={rm.roomId} className="hover:bg-slate-50/80 transition">
                                <td className="px-6 py-3.5 font-mono font-bold text-slate-900">
                                  #{rm.roomId}
                                </td>
                                <td className="px-6 py-3.5 font-semibold text-slate-900">
                                  {rm.roomType}
                                </td>
                                <td className="px-6 py-3.5 font-serif font-bold text-slate-900">
                                  ${Number(rm.price).toFixed(2)}
                                </td>
                                <td className="px-6 py-3.5">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                      rm.available
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        rm.available ? 'bg-emerald-500' : 'bg-rose-500'
                                      }`}
                                    />
                                    {rm.available ? 'AVAILABLE' : 'BOOKED'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: Location-Wise Booking Information */}
        {activeTab === 'location-bookings' && (
          <div className="space-y-6">
            {/* Header & Controls */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Property Grouping
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Location-Wise Booking Information
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reservations grouped by resort property. Monitor booking status, customer identities, and dates per location.
                </p>
              </div>

              {/* Property Filter */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider whitespace-nowrap">
                  Filter Location:
                </label>
                <select
                  value={selectedLocBookingsProperty}
                  onChange={(e) => {
                    const loc = e.target.value;
                    setSelectedLocBookingsProperty(loc);
                    fetchLocationBookingsReport(loc);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50 focus:ring-2 focus:ring-amber-500 cursor-pointer"
                >
                  <option value="">All Resort Properties</option>
                  {distinctLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {locationBookingsLoading ? (
              <LoadingSpinner message="Aggregating property booking records..." />
            ) : locationBookingsData.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                No bookings found for the selected property.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {locationBookingsData.map((group) => (
                  <div
                    key={group.location}
                    className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
                  >
                    {/* Location Group Header */}
                    <div className="p-6 bg-slate-50/70 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                          <Building className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-serif font-bold text-slate-900 flex items-center gap-1.5">
                            {group.location}
                          </h3>
                          <span className="text-xs text-slate-400 font-medium">
                            {group.totalBookings} total {group.totalBookings === 1 ? 'reservation' : 'reservations'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                          {group.confirmedCount} Confirmed
                        </span>
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                          {group.cancelledCount} Cancelled
                        </span>
                      </div>
                    </div>

                    {/* Bookings Table for this Property */}
                    {group.bookings.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs">
                        No bookings on record for this location.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-600">
                          <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                            <tr>
                              <th className="px-6 py-3.5">Booking ID</th>
                              <th className="px-6 py-3.5">Customer</th>
                              <th className="px-6 py-3.5">Room</th>
                              <th className="px-6 py-3.5">Stay Dates</th>
                              <th className="px-6 py-3.5">Total Amount</th>
                              <th className="px-6 py-3.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {group.bookings.map((b) => {
                              const isConfirmed = b.status?.toUpperCase() === 'CONFIRMED';
                              const nights = calculateNights(b.checkInDate, b.checkOutDate);
                              const amount = b.roomPrice != null ? Number(b.roomPrice) * nights : null;
                              return (
                                <tr key={b.bookingId} className="hover:bg-slate-50/80 transition">
                                  <td className="px-6 py-3.5 font-mono font-bold text-amber-600">
                                    #{b.bookingId}
                                  </td>
                                  <td className="px-6 py-3.5">
                                    <div className="font-semibold text-slate-900">{b.customerName || `Guest #${b.userId}`}</div>
                                    <div className="text-xs text-slate-400">{b.customerEmail || 'Email unavailable'}</div>
                                  </td>
                                  <td className="px-6 py-3.5">
                                    <div className="font-semibold text-slate-900">{b.roomType || `Room #${b.roomId}`}</div>
                                    <span className="text-[11px] text-slate-400 font-mono">Room #{b.roomId}</span>
                                  </td>
                                  <td className="px-6 py-3.5 text-xs">
                                    <div className="font-semibold text-slate-800">{b.checkInDate} → {b.checkOutDate}</div>
                                    <span className="text-[11px] text-slate-400 block">{nights} {nights === 1 ? 'night' : 'nights'}</span>
                                  </td>
                                  <td className="px-6 py-3.5 font-serif font-bold text-slate-900">
                                    {amount != null ? `$${amount.toFixed(2)}` : '—'}
                                  </td>
                                  <td className="px-6 py-3.5">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                        isConfirmed
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-rose-100 text-rose-800'
                                      }`}
                                    >
                                      {isConfirmed ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                      ) : (
                                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                      )}
                                      {b.status || 'CONFIRMED'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Room Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-white/20 relative">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-600 block mb-1">
                {editingRoom ? 'Update Suite' : 'Inventory Creation'}
              </span>
              <h3 className="text-2xl font-serif font-bold text-slate-900">
                {editingRoom ? `Edit Room #${editingRoom.roomId}` : 'Add New Room'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Room Type / Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Presidential Ocean Suite"
                  value={formData.roomType}
                  onChange={(e) => setFormData({ ...formData, roomType: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Property / Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. Oceanfront Wing, Sunset Beach Resort..."
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Price Per Night ($ USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="e.g. 350.00"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Availability Status
                </label>
                <select
                  value={formData.availabilityStatus}
                  onChange={(e) =>
                    setFormData({ ...formData, availabilityStatus: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="BOOKED">BOOKED</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2.5 rounded-xl text-slate-950 font-bold text-xs bg-amber-400 hover:bg-amber-300 transition shadow-md shadow-amber-400/20 cursor-pointer disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : editingRoom ? 'Update Room' : 'Add Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
