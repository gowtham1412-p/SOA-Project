-- PostgreSQL initialization script for Starlight Stays & Resorts
-- Automatically executed on initial container startup when postgres data directory is empty

CREATE DATABASE starlight_room_db;
CREATE DATABASE starlight_booking_db;

GRANT ALL PRIVILEGES ON DATABASE starlight_user_db TO postgres;
GRANT ALL PRIVILEGES ON DATABASE starlight_room_db TO postgres;
GRANT ALL PRIVILEGES ON DATABASE starlight_booking_db TO postgres;
