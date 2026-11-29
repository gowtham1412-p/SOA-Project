import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { roomApi } from '../api/api';
import RoomCard from '../components/RoomCard';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertMessage from '../components/AlertMessage';
import { Search, Calendar, Filter, RotateCcw, AlertTriangle, MapPin, DollarSign, SlidersHorizontal } from 'lucide-react';

const Rooms = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Initialize query parameters from URL
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
  const [roomTypeFilter, setRoomTypeFilter] = useState(
    searchParams.get('type') || searchParams.get('roomType') || ''
  );
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [searchTerm, setSearchTerm] = useState('');

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const todayStr = new Date().toISOString().split('T')[0];

  const validateInputs = () => {
    if (checkIn && checkIn < todayStr) {
      setErrorMsg('Check-in date cannot be in the past.');
      return false;
    }
    if (checkIn && checkOut && checkOut <= checkIn) {
      setErrorMsg('Check-out date must be strictly after check-in date.');
      return false;
    }
    if (checkOut && !checkIn) {
      setErrorMsg('Please select a check-in date when specifying a check-out date.');
      return false;
    }
    if (minPrice && Number(minPrice) < 0) {
      setErrorMsg('Minimum price cannot be negative.');
      return false;
    }
    if (maxPrice && Number(maxPrice) < 0) {
      setErrorMsg('Maximum price cannot be negative.');
      return false;
    }
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      setErrorMsg('Minimum price cannot exceed maximum price.');
      return false;
    }
    return true;
  };

  // Fetch rooms from Gateway port 8080 via /rooms/search
  const fetchRooms = async (overrideFilters = null) => {
    const cIn = overrideFilters ? overrideFilters.checkIn : checkIn;
    const cOut = overrideFilters ? overrideFilters.checkOut : checkOut;
    const rType = overrideFilters ? overrideFilters.roomType : (roomTypeFilter || searchTerm || '');
    const minP = overrideFilters ? overrideFilters.minPrice : minPrice;
    const maxP = overrideFilters ? overrideFilters.maxPrice : maxPrice;
    const loc = overrideFilters ? overrideFilters.location : location;

    if (cIn && cIn < todayStr) {
      setErrorMsg('Check-in date cannot be in the past.');
      setLoading(false);
      return;
    }
    if (cIn && cOut && cOut <= cIn) {
      setErrorMsg('Check-out date must be strictly after check-in date.');
      setLoading(false);
      return;
    }
    if (minP && maxP && Number(minP) > Number(maxP)) {
      setErrorMsg('Minimum price cannot exceed maximum price.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');

      const filters = {};
      if (rType) filters.roomType = rType;
      if (minP !== '' && minP !== null && minP !== undefined) filters.minPrice = Number(minP);
      if (maxP !== '' && maxP !== null && maxP !== undefined) filters.maxPrice = Number(maxP);
      if (loc) filters.location = loc;
      if (cIn) filters.checkIn = cIn;
      if (cOut) filters.checkOut = cOut;

      const data = await roomApi.searchRooms(filters);
      setRooms(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('API Gateway error when retrieving rooms:', err);
      if (err.response?.status === 400) {
        setErrorMsg(err.response?.data?.message || 'Invalid search parameters or dates.');
      } else if (err.response?.status === 401) {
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
          location: 'Oceanfront Wing',
          price: 550.0,
          availabilityStatus: 'AVAILABLE',
        },
        {
          roomId: 102,
          roomType: 'Deluxe Sunset Room',
          location: 'Sunset Beach Resort',
          price: 280.0,
          availabilityStatus: 'AVAILABLE',
        },
        {
          roomId: 103,
          roomType: 'Executive Garden Villa',
          location: 'Garden Villa Estate',
          price: 420.0,
          availabilityStatus: 'AVAILABLE',
        },
        {
          roomId: 104,
          roomType: 'Classic King Room',
          location: 'Main Resort Tower',
          price: 195.0,
          availabilityStatus: 'AVAILABLE',
        },
        {
          roomId: 105,
          roomType: 'Royal Penthouse Suite',
          location: 'Skyline Palm Tower',
          price: 780.0,
          availabilityStatus: 'BOOKED',
        },
        {
          roomId: 106,
          roomType: 'Lagoon Bungalow',
          location: 'Lagoon Bay',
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
    if (!validateInputs()) return;

    const params = new URLSearchParams();
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (roomTypeFilter) params.set('type', roomTypeFilter);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (location) params.set('location', location);
    setSearchParams(params);
    fetchRooms();
  };

  const handleReset = () => {
    setCheckIn('');
    setCheckOut('');
    setRoomTypeFilter('');
    setMinPrice('');
    setMaxPrice('');
    setLocation('');
    setSearchTerm('');
    setErrorMsg('');
    setSearchParams({});
    fetchRooms({
      checkIn: '',
      checkOut: '',
      roomType: '',
      minPrice: '',
      maxPrice: '',
      location: '',
    });
  };

  // Client-side filtering by search term, category, location, and price cap
  const filteredRooms = rooms.filter((room) => {
    const matchesSearch =
      !searchTerm ||
      room.roomType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      room.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(room.roomId).includes(searchTerm);

    const matchesType =
      !roomTypeFilter ||
      room.roomType?.toLowerCase().includes(roomTypeFilter.toLowerCase());

    const matchesLocation =
      !location ||
      room.location?.toLowerCase().includes(location.toLowerCase());

    const matchesMinPrice = !minPrice || Number(room.price) >= Number(minPrice);
    const matchesMaxPrice = !maxPrice || Number(room.price) <= Number(maxPrice);

    return matchesSearch && matchesType && matchesLocation && matchesMinPrice && matchesMaxPrice;
  });

  return (
    <div className="min-h-screen bg-ivory py-12">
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
            Search by room type, property location, price range, and reservation dates for guaranteed real-time availability.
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
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-amber-400/30 shadow-xl shadow-amber-950/5 mb-10">
          <form onSubmit={handleApplyFilter} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              {/* Room Type */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Search className="w-3.5 h-3.5 text-amber-500" /> Room Type
                </label>
                <input
                  type="text"
                  placeholder="e.g. Deluxe, Suite..."
                  value={roomTypeFilter}
                  onChange={(e) => setRoomTypeFilter(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              {/* Property / Location */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-500" /> Property / Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. Oceanfront, Beach..."
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              {/* Check-in */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" /> Check-in
                </label>
                <input
                  type="date"
                  min={todayStr}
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
                  min={checkIn || todayStr}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              {/* Min Price */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-amber-500" /> Min Price ($)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 150"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              {/* Max Price */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-amber-500" /> Max Price ($)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 600"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>
            </div>

            {/* Quick in-page filter or info */}
            <div className="flex flex-col sm:flex-row items-center justify-between pt-2 gap-3 border-t border-slate-100">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Quick filter results..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  Showing <strong className="text-slate-900">{filteredRooms.length}</strong> matching accommodations
                </span>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-slate-950 btn-gold-luxury rounded-xl transition shadow-md cursor-pointer"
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
              We could not find any rooms matching your current search parameters. Try adjusting your dates, price limits, or location filter.
            </p>
            <button
              onClick={handleReset}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition cursor-pointer"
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