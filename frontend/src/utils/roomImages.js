/**
 * Helper utility providing realistic luxury hotel assets, imagery, and amenities
 * based on room type and room ID.
 */

const ROOM_IMAGE_COLLECTION = [
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80', // Presidential / Suite
  'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80', // Deluxe Room
  'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80', // Modern Luxury King
  'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80', // Boutique Suite
  'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80', // Ocean View Room
  'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80', // Villa
];

export const getRoomImage = (roomId, roomType = '') => {
  const type = roomType.toLowerCase();
  if (type.includes('presidential')) {
    return 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80';
  }
  if (type.includes('suite')) {
    return 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80';
  }
  if (type.includes('deluxe')) {
    return 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80';
  }
  if (type.includes('villa')) {
    return 'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80';
  }
  if (type.includes('ocean')) {
    return 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80';
  }
  
  // Deterministic fallback based on roomId
  const index = Math.abs(Number(roomId || 0)) % ROOM_IMAGE_COLLECTION.length;
  return ROOM_IMAGE_COLLECTION[index];
};

export const getRoomAmenities = (roomType = '') => {
  const type = roomType.toLowerCase();
  const base = ['High-Speed Wi-Fi', 'King Size Bed', 'Smart Climate Control', 'Ensuite Marble Bath'];
  
  if (type.includes('presidential')) {
    return [...base, 'Private Infinity Plunge Pool', 'Personal Butler Service', 'Panoramic Ocean View', 'Complimentary Champagne'];
  }
  if (type.includes('suite')) {
    return [...base, 'Separate Living Lounge', 'Balcony with Sunset View', 'Espresso Bar', 'Late Checkout'];
  }
  if (type.includes('deluxe')) {
    return [...base, 'Private Balcony', 'Nespresso Coffee Maker', 'Luxury Bathrobes', 'Turn-Down Service'];
  }
  return base;
};
