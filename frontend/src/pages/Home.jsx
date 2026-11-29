import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Search, Sparkles, Award, Shield, Compass, Heart, ArrowRight, Utensils, Waves, Coffee, Sun } from 'lucide-react';
import { roomApi } from '../api/api';
import RoomCard from '../components/RoomCard';
import LoadingSpinner from '../components/LoadingSpinner';

const Home = () => {
  const navigate = useNavigate();

  // Tomorrow as default check-in, 3 days later as check-out
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  const dayAfterTomorrow = new Date();
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 3);
  const dayAfterTomorrowStr = dayAfterTomorrow.toISOString().split('T')[0];

  const [checkIn, setCheckIn] = useState(tomorrowStr);
  const [checkOut, setCheckOut] = useState(dayAfterTomorrowStr);
  const [roomTypeFilter, setRoomTypeFilter] = useState('');
  const [featuredRooms, setFeaturedRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);

  // Fetch featured rooms from API Gateway
  useEffect(() => {
    const loadFeatured = async () => {
      try {
        setLoadingRooms(true);
        // Communicates strictly with Gateway port 8080
        const rooms = await roomApi.getAllRooms();
        if (Array.isArray(rooms)) {
          setFeaturedRooms(rooms.slice(0, 3));
        }
      } catch (err) {
        console.warn('Could not fetch rooms from Gateway (may require login or service offline):', err);
        // Provide friendly fallback rooms for visual presentation if service is initialising
        setFeaturedRooms([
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
        ]);
      } finally {
        setLoadingRooms(false);
      }
    };

    loadFeatured();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (checkIn && checkIn < todayStr) {
      alert('Check-in date cannot be in the past.');
      return;
    }
    if (checkIn && checkOut && checkOut <= checkIn) {
      alert('Check-out date must be strictly after check-in date.');
      return;
    }
    const params = new URLSearchParams();
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (roomTypeFilter) params.set('type', roomTypeFilter);
    navigate(`/rooms?${params.toString()}`);
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-[680px] flex items-center justify-center bg-slate-950 text-white overflow-hidden py-20 px-4">
        {/* Background Image with Overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 transform scale-105 transition-transform duration-1000"
          style={{
            backgroundImage:
              'url("https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=2000&q=80")',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-transparent" />

        {/* Hero Content Container */}
        <div className="relative z-10 max-w-5xl mx-auto text-center space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-bold tracking-widest uppercase shadow-lg backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 fill-amber-300" />
            <span>Welcome to Starlight Stays & Resorts</span>
          </div>

          {/* Slogan */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-serif font-black tracking-tight leading-tight">
            Luxury Redefined <br />
            <span className="gold-gradient-text">Under the Constellations</span>
          </h1>

          <p className="max-w-2xl mx-auto text-slate-300 text-base sm:text-lg font-normal leading-relaxed">
            Immerse yourself in tranquility, bespoke suites, and five-star hospitality. Your tranquil oceanfront escape begins here.
          </p>

          {/* Hotel Search Widget */}
          <div className="max-w-4xl mx-auto mt-8 bg-white/95 text-slate-900 rounded-3xl p-4 sm:p-6 shadow-2xl shadow-black/50 backdrop-blur-xl border border-white/20">
            <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end text-left">
              {/* Check-In Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  Check-in Date
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm font-medium transition"
                  required
                />
              </div>

              {/* Check-Out Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  Check-out Date
                </label>
                <input
                  type="date"
                  min={checkIn || todayStr}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm font-medium transition"
                  required
                />
              </div>

              {/* Room Preference */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-amber-500" />
                  Room Category
                </label>
                <select
                  value={roomTypeFilter}
                  onChange={(e) => setRoomTypeFilter(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm font-medium transition"
                >
                  <option value="">All Room Types</option>
                  <option value="Deluxe">Deluxe Rooms</option>
                  <option value="Suite">Suites</option>
                  <option value="Presidential">Presidential</option>
                  <option value="Standard">Standard</option>
                  <option value="Villa">Villas</option>
                </select>
              </div>

              {/* Search Button */}
              <div>
                <button
                  type="submit"
                  className="w-full py-3.5 px-6 rounded-xl text-slate-950 font-bold text-sm btn-gold-luxury flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Search className="w-4 h-4" />
                  <span>Search Rooms</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Resort Amenities Highlights */}
      <section className="py-16 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600 block mb-2">
              Bespoke Experiences
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900">
              Why Stay at Starlight Resorts?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center hover:shadow-md transition">
              <div className="w-12 h-12 mx-auto rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
                <Waves className="w-6 h-6" />
              </div>
              <h3 className="font-serif font-bold text-lg text-slate-900 mb-2">Infinity Pools</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Heated crystal lagoons overlooking the ocean horizon with cabana beverage service.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center hover:shadow-md transition">
              <div className="w-12 h-12 mx-auto rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
                <Utensils className="w-6 h-6" />
              </div>
              <h3 className="font-serif font-bold text-lg text-slate-900 mb-2">Michelin Dining</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Artisanal gastronomic courses prepared by master culinary chefs daily.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center hover:shadow-md transition">
              <div className="w-12 h-12 mx-auto rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
                <Sun className="w-6 h-6" />
              </div>
              <h3 className="font-serif font-bold text-lg text-slate-900 mb-2">Starlight Wellness</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Holistic spa treatments, sound baths, yoga decks, and hydrotherapy retreats.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center hover:shadow-md transition">
              <div className="w-12 h-12 mx-auto rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="font-serif font-bold text-lg text-slate-900 mb-2">Guaranteed Booking</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Real-time room availability powered by robust cloud architecture and zero overlaps.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Luxury Accommodations */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-600 block mb-2">
                Handcrafted Accommodations
              </span>
              <h2 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900">
                Featured Suites & Rooms
              </h2>
            </div>
            <button
              onClick={() => navigate('/rooms')}
              className="mt-4 sm:mt-0 text-sm font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1 group"
            >
              <span>Explore All Rooms</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {loadingRooms ? (
            <LoadingSpinner message="Curating available rooms..." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredRooms.map((room) => (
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
      </section>
    </div>
  );
};

export default Home;
