import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { roomApi } from '../api/api';
import { getRoomImage, getRoomAmenities } from '../utils/roomImages';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertMessage from '../components/AlertMessage';
import { Star, ShieldCheck, ArrowLeft, Calendar, ArrowRight, Check, Sparkles, MapPin } from 'lucide-react';

const RoomDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Date selection for live pricing
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  const dayAfterTomorrow = new Date();
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 3);
  const dayAfterTomorrowStr = dayAfterTomorrow.toISOString().split('T')[0];

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || tomorrowStr);
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || dayAfterTomorrowStr);

  useEffect(() => {
    const fetchRoomDetails = async () => {
      try {
        setLoading(true);
        setErrorMsg('');
        // Calls Gateway port 8080
        const data = await roomApi.getRoomById(id);
        setRoom(data);
      } catch (err) {
        console.warn('Failed to load room details from Gateway:', err);
        setErrorMsg(
          err.response?.data?.message ||
          'Unable to load room details from API Gateway. Displaying representative preview.'
        );
        // Fallback room data for preview
        setRoom({
          roomId: Number(id),
          roomType: 'Presidential Ocean Suite',
          location: 'Oceanfront Wing',
          price: 550.0,
          availabilityStatus: 'AVAILABLE',
        });
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchRoomDetails();
    }
  }, [id]);

  // Calculate nights and total price
  const calculateNights = () => {
    if (!checkIn || !checkOut) return 1;
    const d1 = new Date(checkIn);
    const d2 = new Date(checkOut);
    const diffTime = d2.getTime() - d1.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 1;
  };

  const nights = calculateNights();
  const totalPrice = (room?.price || 0) * nights;
  const isAvailable = room?.availabilityStatus?.toUpperCase() === 'AVAILABLE';

  const handleProceedToBooking = () => {
    const params = new URLSearchParams({
      checkIn,
      checkOut,
    });
    navigate(`/booking/${room.roomId}?${params.toString()}`);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <LoadingSpinner message="Fetching suite details..." />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 text-center">
        <h2 className="text-2xl font-serif font-bold text-slate-900 mb-2">Room Not Found</h2>
        <p className="text-sm text-slate-500 mb-4">The room with ID #{id} could not be located.</p>
        <Link
          to="/rooms"
          className="px-4 py-2 bg-amber-400 text-slate-950 rounded-xl font-bold text-sm"
        >
          Back to Rooms
        </Link>
      </div>
    );
  }

  const imageUrl = getRoomImage(room.roomId, room.roomType);
  const amenities = getRoomAmenities(room.roomType);

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        <Link
          to="/rooms"
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-amber-600 transition mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Rooms Catalog</span>
        </Link>

        {errorMsg && <AlertMessage type="info" message={errorMsg} onClose={() => setErrorMsg('')} />}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left 2 Columns: Room Images and Details */}
          <div className="lg:col-span-2 space-y-8">
            {/* Main Hero Image */}
            <div className="relative rounded-3xl overflow-hidden shadow-xl h-96 sm:h-[480px] bg-slate-200">
              <img
                src={imageUrl}
                alt={room.roomType}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 bg-slate-950/70 backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-xl border border-white/20">
                Room #{room.roomId}
              </div>
              <div className="absolute top-4 right-4">
                <span
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide uppercase shadow-md flex items-center gap-1.5 ${
                    isAvailable ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  {room.availabilityStatus}
                </span>
              </div>
            </div>

            {/* Room Headline & Description */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
                <div>
                  <div className="flex items-center gap-2 text-amber-500 text-sm font-semibold mb-1">
                    <Star className="w-4 h-4 fill-amber-500" />
                    <span>5.0 (52 Guest Reviews)</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {room.location || 'Oceanfront Wing'}
                    </span>
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900">
                    {room.roomType}
                  </h1>
                </div>

                <div className="text-left sm:text-right">
                  <span className="text-xs text-slate-400 uppercase tracking-wider block">Nightly Rate</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-slate-900 font-serif">
                      ${Number(room.price).toFixed(2)}
                    </span>
                    <span className="text-sm text-slate-500">/ night</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h3 className="font-serif font-bold text-lg text-slate-900 mb-2">About This Accommodation</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Engineered for discerning travelers, this suite merges modern architectural finishes with coastal serenity. Featuring floor-to-ceiling glass doors, private veranda seating, bespoke Egyptian cotton linens, and state-of-the-art climate automation.
                </p>
              </div>

              {/* Amenities List */}
              <div>
                <h3 className="font-serif font-bold text-lg text-slate-900 mb-3">Included Suite Amenities</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {amenities.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs font-semibold text-slate-700"
                    >
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Resort Perks */}
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/60 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <span className="font-bold">Complimentary Resort Concierge:</span> All bookings include free high-speed valet parking, complimentary morning espresso service, and access to the Starlight Spa hydrotherapy thermal pools.
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Reservation Card */}
          <div className="lg:col-span-1">
            <div className="sticky top-28 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-amber-600 block mb-1">
                  Reserve This Suite
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-slate-900 font-serif">
                    ${Number(room.price).toFixed(2)}
                  </span>
                  <span className="text-sm text-slate-500 font-medium">/ night</span>
                </div>
              </div>

              {/* Date Selectors */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-500" />
                    Check-in Date
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-500" />
                    Check-out Date
                  </label>
                  <input
                    type="date"
                    min={checkIn || todayStr}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Price Calculation Breakdown */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>${Number(room.price).toFixed(2)} × {nights} {nights === 1 ? 'night' : 'nights'}</span>
                  <span className="font-semibold text-slate-900">${(room.price * nights).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Resort & Service Fee</span>
                  <span className="font-semibold text-emerald-600">Included</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-slate-900">
                  <span>Total Estimated Price</span>
                  <span className="font-serif text-lg text-slate-900">${totalPrice.toFixed(2)}</span>
                </div>
              </div>

              {/* Action Button */}
              {isAvailable ? (
                <button
                  type="button"
                  onClick={handleProceedToBooking}
                  className="w-full py-4 px-6 rounded-2xl text-slate-950 font-black text-sm bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 transition-all duration-200 shadow-xl shadow-amber-400/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Proceed to Booking</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  disabled
                  className="w-full py-4 px-6 rounded-2xl text-slate-400 bg-slate-100 font-bold text-sm cursor-not-allowed text-center"
                >
                  Currently Occupied
                </button>
              )}

              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Zero reservation fees • Instant confirmation</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoomDetails;
