import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Wifi, Coffee, Check, ArrowRight, MapPin } from 'lucide-react';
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
    <div className="group bg-white rounded-3xl overflow-hidden luxury-card shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:shadow-[0_20px_40px_rgba(11,19,43,0.15)] transition-all duration-300 flex flex-col border border-slate-200/80 hover:border-amber-400/40">
      {/* Room Image & Badge */}
      <div className="relative h-60 w-full overflow-hidden bg-slate-100">
        <img
          src={imageUrl}
          alt={room.roomType}
          className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-80" />
        
        {/* Availability Badge */}
        <div className="absolute top-3.5 right-3.5">
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase shadow-lg backdrop-blur-md flex items-center gap-1.5 border ${
              isAvailable
                ? 'bg-emerald-600/90 border-emerald-400/30 text-white'
                : 'bg-rose-600/90 border-rose-400/30 text-white'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isAvailable ? 'bg-emerald-200' : 'bg-rose-200'} animate-pulse`} />
            {room.availabilityStatus || 'AVAILABLE'}
          </span>
        </div>

        {/* Room ID Tag */}
        <div className="absolute top-3.5 left-3.5 bg-slate-950/70 backdrop-blur-md text-amber-300 text-xs font-bold px-3 py-1 rounded-full border border-amber-400/30 shadow-md">
          Suite #{room.roomId}
        </div>

        {/* Rating Stars Overlay */}
        <div className="absolute bottom-3.5 left-3.5 flex items-center gap-1.5 text-amber-300 text-xs font-bold bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-amber-400/20 shadow-md">
          <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
          <span>5.0</span>
          <span className="text-slate-300 font-normal text-[10px] uppercase tracking-wider">(Luxury Collection)</span>
        </div>
      </div>

      {/* Room Details */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-amber-600 font-semibold mb-1.5">
            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">{room.location || 'Starlight Main Property'}</span>
          </div>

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
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-950 border border-slate-300 rounded-xl hover:bg-slate-100 transition shadow-sm"
            >
              Details
            </Link>

            {isAvailable ? (
              <Link
                to={`/booking/${room.roomId}${bookingQuery}`}
                className="btn-gold-luxury px-4 py-2 text-xs font-bold text-slate-950 rounded-xl transition-all shadow-md flex items-center gap-1.5"
              >
                <span>Reserve</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <button
                disabled
                className="px-4 py-2 text-xs font-medium text-slate-400 bg-slate-100 rounded-xl cursor-not-allowed"
              >
                Reserved
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoomCard;
