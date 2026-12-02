import { createBrowserRouter } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import PrivateRoute from './components/PrivateRoute';
import Home from './pages/Home';
import TripNew from './pages/TripNew';
import TripDetail from './pages/TripDetail';

export interface PlaceBase {
  name: string;
  day: number;
  visit_order: number;
  description?: string | null;
  latitude: number;
  longitude: number;
}

export interface PlaceOut extends PlaceBase {
  id: number;
  trip_id: number;
}

export interface TripBase {
  title: string;
  destination: string;
  start_date?: string | null;
  end_date?: string | null;
  days: number;
  theme?: string | null;
  itinerary?: string | null;
}

export interface TripCreate extends TripBase {
  places?: PlaceBase[];
}

export interface TripUpdate {
  title?: string | null;
  destination?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  days?: number | null;
  theme?: string | null;
  itinerary?: string | null;
  places?: PlaceBase[] | null;
}

export interface TripOut extends TripBase {
  id: number;
  created_at: string;
  updated_at: string;
  places: PlaceOut[];
}

export interface TripListItem {
  id: number;
  title: string;
  destination: string;
  start_date?: string | null;
  end_date?: string | null;
  days: number;
  theme?: string | null;
  created_at: string;
  place_count: number;
}

export const API_BASE = import.meta.env.VITE_API_URL ?? '';

export function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('japan_trip_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPasswordPage />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordPage />,
  },
  {
    element: <PrivateRoute />,
    children: [
      {
        path: '/',
        element: <Home />,
      },
      {
        path: '/trips/new',
        element: <TripNew />,
      },
      {
        path: '/trips/:id',
        element: <TripDetail />,
      },
    ],
  },
  {
    path: '*',
    element: <Home />,
  },
]);
