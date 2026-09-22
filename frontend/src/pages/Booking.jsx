import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookingApi, roomApi } from '../api/api';
import { getRoomImage } from '../utils/roomImages';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertMessage from '../components/AlertMessage';
import { Calendar, CheckCircle, ShieldCheck, ArrowRight, User, Mail, CreditCard, Sparkles, Building } from 'lucide-react';

const Booking = () => {
  const { roomId: paramRoomId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Dates
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  const dayAfterTomorrow = new Date();
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 3);
  const dayAfterTomorrowStr = dayAfterTomorrow.toISOString().split('T')[0];

  const [roomId, setRoomId] = useState(paramRoomId || '');
  const [checkInDate, setCheckInDate] = useState(searchParams.get('checkIn') || tomorrowStr);
  const [checkOutDate, setCheckOutDate] = useState(searchParams.get('checkOut') || dayAfterTomorrowStr);

  const [room, setRoom] = useState(null);
  const [allRooms, setAllRooms] = useState([]);
  const [loadingRoom, setLoadingRoom] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successBooking, setSuccessBooking] = useState(null);

  // Load all rooms so user can switch rooms if desired
  useEffect(() => {
    const loadRooms = async () => {
      try {
        const rooms = await roomApi.getAllRooms();
        if (Array.isArray(rooms)) {
          setAllRooms(rooms);
          if (!roomId && rooms.length > 0) {
            setRoomId(rooms[0].roomId);
          }
        }
      } catch (err) {
        console.warn('Could not load rooms list:', err);
      }
    };
    loadRooms();
  }, []);

  // Fetch specific room details when roomId changes
  useEffect(() => {
    if (!roomId) return;

    const fetchSelectedRoom = async () => {
      try {
        setLoadingRoom(true);
        setErrorMsg('');
        const data = await roomApi.getRoomById(roomId);
        setRoom(data);
      } catch (err) {
        console.warn('Could not fetch room details from Gateway:', err);
        // Fallback representation if room service is mocking or returning sample
        const matching = allRooms.find((r) => String(r.roomId) === String(roomId));
        if (matching) {
          setRoom(matching);
        } else {
          setRoom({
            roomId: Number(roomId),
            roomType: 'Deluxe Ocean View Room',
            price: 280.0,
            availabilityStatus: 'AVAILABLE',
          });
        }
      } finally {
        setLoadingRoom(false);
      }
    };

    fetchSelectedRoom();
  }, [roomId]);

  // Compute stay length and price
  const calculateNights = () => {
    if (!checkInDate || !checkOutDate) return 1;
    const d1 = new Date(checkInDate);
    const d2 = new Date(checkOutDate);
    const diffTime = d2.getTime() - d1.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 1;
  };

  const nights = calculateNights();
  const roomPrice = Number(room?.price || 0);
  const totalCost = roomPrice * nights;

  // Submit booking to API Gateway at http://localhost:8080/bookings
  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (new Date(checkOutDate) <= new Date(checkInDate)) {
      setErrorMsg('Check-out date must be after check-in date.');
      return;
    }

    if (!user?.userId) {
      setErrorMsg('User ID not found in session. Please log in again.');
      return;
    }

    const payload = {
      userId: Number(user.userId),
      roomId: Number(roomId),
      checkInDate: checkInDate,
      checkOutDate: checkOutDate,
    };

    try {
      setSubmitting(true);
      // ONLY calls API Gateway on port 8080
      const bookingResult = await bookingApi.createBooking(payload);
      setSuccessBooking(bookingResult);
    } catch (err) {
      console.error('Booking submission error:', err);
      const serverMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to confirm booking. The room may already be booked for this period or the API Gateway is unavailable.';
      setErrorMsg(serverMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const imageUrl = getRoomImage(room?.roomId, room?.roomType);

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 text-center sm:text-left">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-600 block mb-1">
            Complete Reservation
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900">
            Confirm Your Luxury Stay
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review your dates, suite configuration, and total calculated price.
          </p>
        </div>

        {/* Success Modal / State */}
        {successBooking ? (
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-2xl text-center space-y-6 animate-fadeIn">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/10">
              <CheckCircle className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Reservation Confirmed
              </span>
              <h2 className="text-3xl font-serif font-bold text-slate-900 mt-1">
                We Can't Wait to Welcome You!
              </h2>
              <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
                Your reservation has been securely recorded through the Starlight API Gateway.
              </p>
            </div>

            {/* Booking Details Card */}
            <div className="max-w-md mx-auto bg-slate-50 rounded-2xl p-6 border border-slate-200 text-left space-y-3 text-sm">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Booking Reference:</span>
                <span className="font-mono font-bold text-amber-600">
                  #{successBooking.bookingId || 'CONF-8821'}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Suite:</span>
                <span className="font-bold text-slate-800">{room?.roomType || `Room #${roomId}`}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Stay Duration:</span>
                <span className="font-medium text-slate-800">{checkInDate} to {checkOutDate} ({nights} nights)</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Guest:</span>
                <span className="font-medium text-slate-800">{user?.name} ({user?.email})</span>
              </div>
              <div className="flex justify-between pt-1 font-bold text-base text-slate-900">
                <span>Total Amount:</span>
                <span className="text-amber-600 font-serif">${totalCost.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <button
                onClick={() => navigate('/my-bookings')}
                className="w-full sm:w-auto px-6 py-3 rounded-xl text-slate-950 font-bold text-sm bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 transition shadow-md shadow-amber-400/25 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>View My Bookings</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/rooms"
                className="w-full sm:w-auto px-6 py-3 rounded-xl text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 font-semibold text-sm transition text-center"
              >
                Browse Other Suites
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left 2 Cols: Form */}
            <div className="lg:col-span-2 space-y-6">
              <AlertMessage type="error" message={errorMsg} onClose={() => setErrorMsg('')} />

              <form onSubmit={handleConfirmBooking} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
                {/* Section 1: Room Selection */}
                <div>
                  <h3 className="font-serif font-bold text-lg text-slate-900 mb-4 flex items-center gap-2">
                    <Building className="w-5 h-5 text-amber-500" />
                    <span>Selected Suite</span>
                  </h3>

                  {allRooms.length > 0 ? (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Choose Suite / Room
                      </label>
                      <select
                        value={roomId}
                        onChange={(e) => setRoomId(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-800"
                        required
                      >
                        {allRooms.map((r) => (
                          <option key={r.roomId} value={r.roomId}>
                            Room #{r.roomId} - {r.roomType} (${Number(r.price).toFixed(2)}/night)
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800">
                      Room #{roomId} {room?.roomType && `- ${room.roomType}`}
                    </div>
                  )}
                </div>

                {/* Section 2: Dates */}
                <div className="pt-4 border-t border-slate-100">
                  <h3 className="font-serif font-bold text-lg text-slate-900 mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-amber-500" />
                    <span>Reservation Dates</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Check-in Date
                      </label>
                      <input
                        type="date"
                        min={todayStr}
                        value={checkInDate}
                        onChange={(e) => setCheckInDate(e.target.value)}
                        required
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Check-out Date
                      </label>
                      <input
                        type="date"
                        min={checkInDate || todayStr}
                        value={checkOutDate}
                        onChange={(e) => setCheckOutDate(e.target.value)}
                        required
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 3: Guest Profile */}
                <div className="pt-4 border-t border-slate-100">
                  <h3 className="font-serif font-bold text-lg text-slate-900 mb-4 flex items-center gap-2">
                    <User className="w-5 h-5 text-amber-500" />
                    <span>Primary Guest Details</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Guest Name
                      </label>
                      <div className="px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700">
                        {user?.name || 'Guest User'}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Contact Email
                      </label>
                      <div className="px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700">
                        {user?.email}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit button */}
                <div className="pt-4 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-4 px-6 rounded-2xl text-slate-950 font-black text-sm bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 transition-all duration-200 shadow-xl shadow-amber-400/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <ShieldCheck className="w-5 h-5 text-slate-950" />
                        <span>Confirm Booking (${totalCost.toFixed(2)})</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Right 1 Col: Summary Card */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg space-y-5 sticky top-28">
                <span className="text-xs font-bold uppercase tracking-widest text-amber-600 block">
                  Reservation Summary
                </span>

                {loadingRoom ? (
                  <LoadingSpinner message="Calculating..." size="sm" />
                ) : (
                  <>
                    {/* Room Thumbnail */}
                    <div className="relative rounded-2xl overflow-hidden h-40 bg-slate-100">
                      <img
                        src={imageUrl}
                        alt={room?.roomType}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2.5 left-2.5 bg-black/60 backdrop-blur-md text-white text-xs font-bold px-2 py-0.5 rounded-md">
                        Room #{roomId}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-serif font-bold text-lg text-slate-900">
                        {room?.roomType || `Room #${roomId}`}
                      </h4>
                      <p className="text-xs text-slate-500">Starlight Oceanfront Wing</p>
                    </div>

                    {/* Cost Breakdown */}
                    <div className="border-t border-slate-100 pt-4 space-y-2 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Nightly Rate</span>
                        <span className="font-semibold text-slate-900">${roomPrice.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Duration</span>
                        <span className="font-semibold text-slate-900">{nights} {nights === 1 ? 'Night' : 'Nights'}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Resort Services & Taxes</span>
                        <span className="font-semibold text-emerald-600">Complimentary</span>
                      </div>
                      <div className="pt-3 border-t border-slate-200 flex justify-between text-base font-bold text-slate-900">
                        <span>Total Due</span>
                        <span className="font-serif text-xl text-amber-600">${totalCost.toFixed(2)}</span>
                      </div>
                    </div>
                  </>
                )}

                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/60 text-[11px] text-amber-900 leading-relaxed">
                  <span className="font-bold">Flexible Cancellation:</span> Cancel your reservation penalty-free anytime prior to check-in via your My Bookings dashboard.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Booking;
