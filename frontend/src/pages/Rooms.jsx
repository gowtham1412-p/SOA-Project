import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { roomApi } from '../api/api';
import RoomCard from '../components/RoomCard';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertMessage from '../components/AlertMessage';
import { Search, Calendar, Filter, RotateCcw, AlertTriangle } from 'lucide-react';

const Rooms = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Initialize query parameters from URL
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
  const [roomTypeFilter, setRoomTypeFilter] = useState(searchParams.get('type') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [searchTerm, setSearchTerm] = useState('');

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch rooms from Gateway port 8080
  const fetchRooms = async () => {
    try {
      setLoading(true);
      setErrorMsg('');

      let data;
      // If dates are provided, query /rooms/available
      if (checkIn && checkOut) {
        data = await roomApi.getAvailableRooms(checkIn, checkOut);
      } else {
        // Otherwise fetch all rooms
        data = await roomApi.getAllRooms();
      }

      setRooms(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('API Gateway error when retrieving rooms:', err);
      // If 401 or backend offline, inform the user with actionable message
      if (err.response?.status === 401) {
        setErrorMsg(
          'Viewing rooms requires authentication by the API Gateway. Please sign in to view live inventory.'
        );
      } else {
        setErrorMsg(
          err.response?.data?.message ||
          'Could not retrieve rooms from API Gateway at http://localhost:8080. Please ensure the backend services are running.'
        );
      }

      // Friendly demonstration catalog if backend isn't actively reachable
      setRooms([
        {
          roomId: 101,
          roomType: 'Presidential Ocean Suite',
          price: 550.0,
          availabilityStatus: 'AVAILABLE',
        },
        {
          roomId: 102,
          roomType: 'Deluxe Sunset Room',
          price: 280.0,
          availabilityStatus: 'AVAILABLE',
        },
        {
          roomId: 103,
          roomType: 'Executive Garden Villa',
          price: 420.0,
          availabilityStatus: 'AVAILABLE',
        },
        {
          roomId: 104,
          roomType: 'Classic King Room',
          price: 195.0,
          availabilityStatus: 'AVAILABLE',
        },
        {
          roomId: 105,
          roomType: 'Royal Penthouse Suite',
          price: 780.0,
          availabilityStatus: 'BOOKED',
        },
        {
          roomId: 106,
          roomType: 'Lagoon Bungalow',
          price: 360.0,
          availabilityStatus: 'AVAILABLE',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, [checkIn, checkOut]);

  // Handle filter submission
  const handleApplyFilter = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (roomTypeFilter) params.set('type', roomTypeFilter);
    if (maxPrice) params.set('maxPrice', maxPrice);
    setSearchParams(params);
    fetchRooms();
  };

  const handleReset = () => {
    setCheckIn('');
    setCheckOut('');
    setRoomTypeFilter('');
    setMaxPrice('');
    setSearchTerm('');
    setSearchParams({});
    fetchRooms();
  };

  // Client-side filtering by search term, category, and price cap
  const filteredRooms = rooms.filter((room) => {
    const matchesSearch =
      !searchTerm ||
      room.roomType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(room.roomId).includes(searchTerm);

    const matchesType =
      !roomTypeFilter ||
      room.roomType?.toLowerCase().includes(roomTypeFilter.toLowerCase());

    const matchesPrice = !maxPrice || Number(room.price) <= Number(maxPrice);

    return matchesSearch && matchesType && matchesPrice;
  });

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-8 text-center sm:text-left">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-600 block mb-1">
            Explore Accommodations
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900">
            Available Rooms & Suites
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Filter by your desired dates to view real-time availability and guaranteed rates.
          </p>
        </div>

        {/* Error / Alert notice */}
        {errorMsg && (
          <AlertMessage
            type="info"
            message={errorMsg}
            onClose={() => setErrorMsg('')}
          />
        )}

        {/* Filter & Search Bar */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm mb-10">
          <form onSubmit={handleApplyFilter} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Search keyword */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Search Room
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="e.g. Deluxe, Suite..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Check-in */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" /> Check-in
                </label>
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              {/* Check-out */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" /> Check-out
                </label>
                <input
                  type="date"
                  min={checkIn}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              {/* Room Category */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5 text-amber-500" /> Category
                </label>
                <select
                  value={roomTypeFilter}
                  onChange={(e) => setRoomTypeFilter(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                >
                  <option value="">All Categories</option>
                  <option value="Deluxe">Deluxe</option>
                  <option value="Suite">Suite</option>
                  <option value="Presidential">Presidential</option>
                  <option value="Classic">Classic</option>
                  <option value="Villa">Villa</option>
                </select>
              </div>

              {/* Max Price Cap */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Max Price (${maxPrice || 'Any'})
                </label>
                <input
                  type="number"
                  placeholder="e.g. 500"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>
            </div>

            {/* Filter Action Buttons */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500">
                Found <strong className="text-slate-900">{filteredRooms.length}</strong> matching accommodations
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition shadow-sm"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Room Grid */}
        {loading ? (
          <LoadingSpinner message="Searching room inventory..." />
        ) : filteredRooms.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8">
            <div className="w-12 h-12 mx-auto rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">No Rooms Found</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto mb-4">
              We could not find any rooms matching your current date and category filters. Try adjusting your dates or price range.
            </p>
            <button
              onClick={handleReset}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredRooms.map((room) => (
              <RoomCard
                key={room.roomId}
                room={room}
                checkIn={checkIn}
                checkOut={checkOut}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Rooms;
