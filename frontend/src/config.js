// Using import.meta.env for Vite environment variables
// In production, VITE_API_URL should be set to the Render backend URL (e.g. https://timetabletracker2.onrender.com)
// In development, it defaults to an empty string to use the local Vite proxy
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Push alerts while the app is closed. Off: the university is only contacted when you sign in or update,
// because a second open session blanks the menu on its website.
// To turn on, also set BACKGROUND_CHECKS=on on the backend.
export const BACKGROUND_ALERTS = false;
