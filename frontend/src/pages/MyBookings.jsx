import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookingApi, roomApi } from '../api/api';
import { getRoomImage } from '../utils/roomImages';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertMessage from '../components/AlertMessage';
import { CalendarCheck, Calendar, Clock, Ban, CheckCircle2, AlertCircle, Compass, Building } from 'lucide-react';

const MyBookings = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [roomsMap, setRoomsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Load user bookings from API Gateway at http://localhost:8080/bookings/user/{userId}
  const loadUserBookings = async () => {
    if (!user?.userId) return;

    try {
      setLoading(true);
      setFeedback({ type: '', message: '' });

      // Fetch bookings for this user
      const data = await bookingApi.getBookingsByUserId(user.userId);
      setBookings(Array.isArray(data) ? data : []);

      // Pre-load room metadata so we can display friendly room names
      try {
        const allRooms = await roomApi.getAllRooms();
        if (Array.isArray(allRooms)) {
          const map = {};
          allRooms.forEach((r) => {
            map[r.roomId] = r;
          });
          setRoomsMap(map);
        }
      } catch (rErr) {
        console.warn('Could not map room titles:', rErr);
      }
    } catch (err) {
      console.warn('Could not fetch user bookings from Gateway:', err);
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          'Failed to load reservations from API Gateway. Displaying demo reservation.',
      });

      // Sample booking representation for visualization if service is initializing
      setBookings([
        {
          bookingId: 801,
          userId: user.userId,
          roomId: 101,
          checkInDate: '2026-10-15',
          checkOutDate: '2026-10-18',
          status: 'CONFIRMED',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUserBookings();
  }, [user]);

  // Cancel booking handler: DELETE http://localhost:8080/bookings/{id}
  const handleCancelBooking = async (bookingId) => {
    const confirmCancel = window.confirm(
      `Are you sure you want to cancel reservation #${bookingId}? The room will be released for other guests.`
    );
    if (!confirmCancel) return;

    try {
      setCancellingId(bookingId);
      setFeedback({ type: '', message: '' });

      await bookingApi.cancelBooking(bookingId);

      setFeedback({
        type: 'success',
        message: `Reservation #${bookingId} was successfully cancelled. Room inventory has been updated.`,
      });

      // Update booking status locally
      setBookings((prev) =>
        prev.map((b) =>
          b.bookingId === bookingId ? { ...b, status: 'CANCELLED' } : b
        )
      );
    } catch (err) {
      console.error('Error cancelling reservation:', err);
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          'Could not cancel reservation on API Gateway. Please try again.',
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600 block mb-1">
              Guest Portal
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-black text-slate-900">
              My Reservations
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage your upcoming stays, itinerary dates, and reservations.
            </p>
          </div>

          <Link
            to="/rooms"
            className="self-start sm:self-auto px-4 py-2.5 rounded-xl text-slate-950 font-bold text-xs bg-amber-400 hover:bg-amber-300 transition shadow-sm flex items-center gap-1.5"
          >
            <Compass className="w-4 h-4" />
            <span>Book Another Room</span>
          </Link>
        </div>

        {feedback.message && (
          <AlertMessage
            type={feedback.type}
            message={feedback.message}
            onClose={() => setFeedback({ type: '', message: '' })}
          />
        )}

        {/* Content */}
        {loading ? (
          <LoadingSpinner message="Retrieving your reservation records..." />
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-4 shadow-sm">
            <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
              <CalendarCheck className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-serif font-bold text-slate-900">
              No Bookings Found
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              You haven't reserved any accommodations yet. Explore our luxury suites and plan your next holiday today.
            </p>
            <div className="pt-2">
              <Link
                to="/rooms"
                className="px-6 py-3 rounded-xl text-slate-950 font-bold text-sm bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 transition shadow-md shadow-amber-400/20 inline-flex items-center gap-2"
              >
                <span>Browse Available Rooms</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => {
              const roomInfo = roomsMap[booking.roomId];
              const roomName = roomInfo ? roomInfo.roomType : `Room #${booking.roomId}`;
              const roomImg = getRoomImage(booking.roomId, roomName);
              const isConfirmed = booking.status?.toUpperCase() === 'CONFIRMED';
              const isCancelling = cancellingId === booking.bookingId;

              return (
                <div
                  key={booking.bookingId}
                  className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6"
                >
                  {/* Image */}
                  <div className="w-full md:w-56 h-44 rounded-2xl overflow-hidden shrink-0 bg-slate-100 relative">
                    <img
                      src={roomImg}
                      alt={roomName}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-md text-white text-xs font-bold px-2 py-0.5 rounded-md">
                      Room #{booking.roomId}
                    </div>
                  </div>

                  {/* Booking Details */}
                  <div className="flex-1 w-full space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xl font-serif font-bold text-slate-900">
                        {roomName}
                      </h3>

                      {/* Status Badge */}
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase flex items-center gap-1.5 ${
                          isConfirmed
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-100 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {isConfirmed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                        )}
                        <span>{booking.status || 'CONFIRMED'}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 pt-1">
                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Check-In
                          </span>
                          <span className="font-semibold text-slate-800">
                            {booking.checkInDate}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Check-Out
                          </span>
                          <span className="font-semibold text-slate-800">
                            {booking.checkOutDate}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Booking Reference
                          </span>
                          <span className="font-mono font-bold text-amber-600">
                            #{booking.bookingId}
                          </span>
                        </div>
                      </div>
                    </div>

                    {roomInfo?.price && (
                      <div className="text-xs text-slate-500 pt-1">
                        Rate: <strong className="text-slate-800 font-semibold">${Number(roomInfo.price).toFixed(2)}/night</strong>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="w-full md:w-auto flex md:flex-col items-center justify-end gap-2 shrink-0 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <Link
                      to={`/rooms/${booking.roomId}`}
                      className="w-full md:w-36 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition text-center"
                    >
                      View Suite
                    </Link>

                    {isConfirmed && (
                      <button
                        onClick={() => handleCancelBooking(booking.bookingId)}
                        disabled={isCancelling}
                        className="w-full md:w-36 px-3.5 py-2.5 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isCancelling ? (
                          <div className="w-3.5 h-3.5 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Ban className="w-3.5 h-3.5" />
                            <span>Cancel Stay</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookings;
