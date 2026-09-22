import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Wifi, Coffee, Check, ArrowRight } from 'lucide-react';
import { getRoomImage } from '../utils/roomImages';

const RoomCard = ({ room, checkIn, checkOut }) => {
  const isAvailable = room.availabilityStatus?.toUpperCase() === 'AVAILABLE';
  const imageUrl = getRoomImage(room.roomId, room.roomType);

  // Construct booking URL preserving selected dates if any
  const bookingParams = new URLSearchParams();
  if (checkIn) bookingParams.set('checkIn', checkIn);
  if (checkOut) bookingParams.set('checkOut', checkOut);
  const bookingQuery = bookingParams.toString() ? `?${bookingParams.toString()}` : '';

  return (
    <div className="group bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
      {/* Room Image & Badge */}
      <div className="relative h-56 w-full overflow-hidden bg-slate-100">
        <img
          src={imageUrl}
          alt={room.roomType}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-70" />
        
        {/* Availability Badge */}
        <div className="absolute top-3 right-3">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase shadow-md flex items-center gap-1.5 ${
              isAvailable
                ? 'bg-emerald-500 text-white'
                : 'bg-rose-500 text-white'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isAvailable ? 'bg-emerald-200' : 'bg-rose-200'} animate-pulse`} />
            {room.availabilityStatus || 'AVAILABLE'}
          </span>
        </div>

        {/* Room ID Tag */}
        <div className="absolute top-3 left-3 bg-black/40 backdrop-blur-md text-white text-xs font-medium px-2.5 py-1 rounded-lg border border-white/20">
          Room #{room.roomId}
        </div>

        {/* Rating Stars Overlay */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1 text-amber-400 text-xs font-semibold bg-black/50 backdrop-blur-sm px-2 py-1 rounded-md">
          <Star className="w-3.5 h-3.5 fill-amber-400" />
          <span>5.0</span>
          <span className="text-white/80 font-normal">(Luxury Rating)</span>
        </div>
      </div>

      {/* Room Details */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="text-xl font-bold text-slate-900 group-hover:text-amber-600 transition-colors font-serif">
            {room.roomType}
          </h3>

          <div className="flex items-center gap-3 text-xs text-slate-500 my-3">
            <span className="flex items-center gap-1">
              <Wifi className="w-3.5 h-3.5 text-amber-500" /> Free WiFi
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Coffee className="w-3.5 h-3.5 text-amber-500" /> Breakfast Option
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> Instant Confirm
            </span>
          </div>
        </div>

        {/* Pricing & Call to Action */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between mt-2">
          <div>
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider block">Price per night</span>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-slate-900 font-serif">
                ${Number(room.price).toFixed(2)}
              </span>
              <span className="text-xs text-slate-500">/ night</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/rooms/${room.roomId}`}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
            >
              Details
            </Link>

            {isAvailable ? (
              <Link
                to={`/booking/${room.roomId}${bookingQuery}`}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-amber-600 rounded-xl transition-all shadow-sm hover:shadow-md flex items-center gap-1.5"
              >
                <span>Book Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <button
                disabled
                className="px-4 py-2 text-xs font-medium text-slate-400 bg-slate-100 rounded-xl cursor-not-allowed"
              >
                Occupied
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoomCard;
