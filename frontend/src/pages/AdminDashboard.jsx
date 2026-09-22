import React, { useState, useEffect } from 'react';
import { roomApi } from '../api/api';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertMessage from '../components/AlertMessage';
import {
  ShieldCheck,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  Building,
  CheckCircle2,
  XCircle,
  DollarSign,
  X,
  Sparkles,
} from 'lucide-react';

const AdminDashboard = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null); // null when adding, room obj when editing
  const [formData, setFormData] = useState({
    roomType: '',
    price: '',
    availabilityStatus: 'AVAILABLE',
  });

  // Fetch all rooms from API Gateway at http://localhost:8080/rooms
  const fetchRooms = async () => {
    try {
      setLoading(true);
      const data = await roomApi.getAllRooms();
      setRooms(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load rooms for admin console:', err);
      setAlert({
        type: 'error',
        message:
          err.response?.data?.message ||
          'Could not retrieve inventory from API Gateway at http://localhost:8080. Displaying mock data for inspection.',
      });

      // Demo rooms fallback for administrative testing
      setRooms([
        { roomId: 101, roomType: 'Presidential Ocean Suite', price: 550.0, availabilityStatus: 'AVAILABLE' },
        { roomId: 102, roomType: 'Deluxe Sunset Room', price: 280.0, availabilityStatus: 'AVAILABLE' },
        { roomId: 103, roomType: 'Executive Garden Villa', price: 420.0, availabilityStatus: 'AVAILABLE' },
        { roomId: 104, roomType: 'Classic King Room', price: 195.0, availabilityStatus: 'AVAILABLE' },
        { roomId: 105, roomType: 'Royal Penthouse Suite', price: 780.0, availabilityStatus: 'BOOKED' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // Open modal for Adding a Room
  const handleOpenAdd = () => {
    setEditingRoom(null);
    setFormData({
      roomType: '',
      price: '',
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
      availabilityStatus: room.availabilityStatus || 'AVAILABLE',
    });
    setModalOpen(true);
  };

  // Handle Form Submit (Add or Edit)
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
      availabilityStatus: formData.availabilityStatus,
    };

    try {
      setActionLoading(true);

      if (editingRoom) {
        // PUT /rooms/{id}
        const updated = await roomApi.updateRoom(editingRoom.roomId, payload);
        setAlert({
          type: 'success',
          message: `Room #${editingRoom.roomId} updated successfully.`,
        });
        setRooms((prev) =>
          prev.map((r) => (r.roomId === editingRoom.roomId ? { ...r, ...payload } : r))
        );
      } else {
        // POST /rooms
        const created = await roomApi.createRoom(payload);
        setAlert({
          type: 'success',
          message: `New suite '${payload.roomType}' added to inventory.`,
        });
        setRooms((prev) => [...prev, created || { ...payload, roomId: Date.now() }]);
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
  const handleDelete = async (roomId) => {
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
        message: `Room #${roomId} was permanently removed.`,
      });
      setRooms((prev) => prev.filter((r) => r.roomId !== roomId));
    } catch (err) {
      console.error('Delete room error:', err);
      setAlert({
        type: 'error',
        message:
          err.response?.data?.message ||
          'Failed to delete room. Check that you have an ADMIN token with role permissions.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Metrics
  const totalRooms = rooms.length;
  const availableRooms = rooms.filter(
    (r) => r.availabilityStatus?.toUpperCase() === 'AVAILABLE'
  ).length;
  const occupiedRooms = totalRooms - availableRooms;
  const avgPrice =
    totalRooms > 0
      ? rooms.reduce((acc, r) => acc + Number(r.price || 0), 0) / totalRooms
      : 0;

  return (
    <div className="min-h-screen bg-slate-50 py-10">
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
              Room Inventory Dashboard
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Create, modify, monitor, and remove suites across the resort ecosystem.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchRooms}
              className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition"
              title="Refresh Inventory"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2.5 rounded-xl text-slate-950 font-bold text-xs bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 transition shadow-md shadow-amber-400/20 flex items-center gap-1.5 cursor-pointer"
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

        {/* Analytics & Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
              <Building className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Total Rooms
              </span>
              <span className="text-2xl font-black text-slate-900 font-serif">{totalRooms}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Available Suites
              </span>
              <span className="text-2xl font-black text-emerald-600 font-serif">
                {availableRooms}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Occupied / Reserved
              </span>
              <span className="text-2xl font-black text-rose-600 font-serif">{occupiedRooms}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Avg Nightly Rate
              </span>
              <span className="text-2xl font-black text-slate-900 font-serif">
                ${avgPrice.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Room Inventory Table */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-xl font-serif font-bold text-slate-900">
              Room Catalog Management
            </h2>
            <span className="text-xs text-slate-500 font-medium">
              Synchronized with Spring Boot Room Service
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
                    <th className="px-6 py-4">Price / Night</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rooms.map((room) => {
                    const isAvail = room.availabilityStatus?.toUpperCase() === 'AVAILABLE';
                    return (
                      <tr key={room.roomId} className="hover:bg-slate-50/80 transition">
                        <td className="px-6 py-4 font-mono font-bold text-slate-900">
                          #{room.roomId}
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-900">
                          {room.roomType}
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
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEdit(room)}
                              className="p-2 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                              title="Edit Room"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(room.roomId)}
                              className="p-2 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Delete Room"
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
      </div>

      {/* Add / Edit Room Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-white/20 relative">
            {/* Close Button */}
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1 rounded-lg"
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
              {/* Room Type */}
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

              {/* Price per night */}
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

              {/* Availability Status */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Availability Status
                </label>
                <select
                  value={formData.availabilityStatus}
                  onChange={(e) => setFormData({ ...formData, availabilityStatus: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="BOOKED">BOOKED</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                </select>
              </div>

              {/* Submit / Cancel Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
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
