import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  calculateDistanceKm,
  estimateEnvironmentalImpact,
  formatTimeRemaining,
  getAvailableQuantity,
  validateImageFile,
} from '../lib/formatters';
import DonationCard from '../components/ui/DonationCard';
import DataTable from '../components/ui/DataTable';
import LandingPage from '../pages/public/LandingPage';
import RegisterPage from '../pages/public/RegisterPage';
import LoginPage from '../pages/public/LoginPage';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import { MotionRoot } from '../components/motion/MotionPrimitives';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';

function renderWithProviders(ui, route = '/') {
  return render(
    <MotionRoot>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </MotionRoot>
  );
}

describe('FoodLoop Core Business Logic', () => {
  it('computes available quantity accurately without going negative', () => {
    expect(
      getAvailableQuantity({
        quantity_total: 50,
        quantity_reserved: 20,
        quantity_collected: 10,
      })
    ).toBe(20);

    expect(
      getAvailableQuantity({
        quantity_total: 10,
        quantity_reserved: 12,
        quantity_collected: 0,
      })
    ).toBe(0);
  });

  it('calculates Haversine distance in kilometers', () => {
    const dist = calculateDistanceKm(12.9716, 77.5946, 12.9716, 77.5946);
    expect(dist).toBe(0);

    const far = calculateDistanceKm(12.9716, 77.5946, 13.0827, 80.2707);
    expect(far).toBeGreaterThan(280);
    expect(far).toBeLessThan(310);
  });

  it('detects expired and urgent deadlines accurately', () => {
    const past = new Date(Date.now() - 60000).toISOString();
    expect(formatTimeRemaining(past).isExpired).toBe(true);

    const urgent = new Date(Date.now() + 30 * 60000).toISOString();
    const res = formatTimeRemaining(urgent);
    expect(res.isExpired).toBe(false);
    expect(res.isUrgent).toBe(true);
  });

  it('validates image file types and size limits', () => {
    const badType = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateImageFile(badType).valid).toBe(false);

    const goodImg = new File(['abc'], 'food.webp', { type: 'image/webp' });
    expect(validateImageFile(goodImg).valid).toBe(true);
  });

  it('separates measured collected units from estimated environmental impact', () => {
    const impact = estimateEnvironmentalImpact(100);
    expect(impact.measuredUnitsCollected).toBe(100);
    expect(impact.estimatedKgRescued).toBe(45);
    expect(impact.estimatedCo2SavedKg).toBe(112.5);
  });
});

describe('FoodLoop UI & Security Guards', () => {
  it('renders Landing Page with redesigned hero heading, CTAs, and FAQ', async () => {
    renderWithProviders(<LandingPage />);
    expect(
      screen.getByRole('heading', { name: /Good Food Deserves a Second Chance\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Donate Food/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore Donations/i })).toBeInTheDocument();
    expect(screen.getByText(/Frequently Asked Questions/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/No active surplus food listings right now\./i)).toBeInTheDocument();
    });
  });

  it('supports Forgot Password toggle and password visibility on LoginPage', async () => {
    renderWithProviders(<LoginPage />);
    const toggleBtn = screen.getByRole('button', { name: /Show password/i });
    expect(toggleBtn).toBeInTheDocument();
    fireEvent.click(toggleBtn);
    expect(screen.getByRole('button', { name: /Hide password/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Forgot password\?/i }));
    expect(
      await screen.findByRole('heading', { name: /Reset Your Password/i })
    ).toBeInTheDocument();
  });

  it('paginates rows cleanly in DataTable', () => {
    const rows = Array.from({ length: 12 }, (_, idx) => ({
      id: `id-${idx + 1}`,
      name: `Item ${idx + 1}`,
    }));
    renderWithProviders(
      <DataTable
        rows={rows}
        pageSize={5}
        columns={[{ key: 'name', label: 'Name' }]}
      />
    );
    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.queryByText('Item 6')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText('Item 6')).toBeInTheDocument();
  });

  it('redirects unauthenticated access to protected routes to /login', async () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin']}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <div>Secret Admin Panel</div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome Back/i })).toBeInTheDocument();
    });
    expect(screen.queryByText('Secret Admin Panel')).not.toBeInTheDocument();
  });

  it('never allows selecting admin role on public Register page', () => {
    renderWithProviders(<RegisterPage />);
    expect(screen.getByText('Food Donor')).toBeInTheDocument();
    expect(screen.getByText('Food Receiver / NGO')).toBeInTheDocument();
    expect(screen.getByText('Pickup Volunteer')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /admin/i })).not.toBeInTheDocument();
  });

  it('renders DonationCard with live quantity and status', () => {
    const future = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
    renderWithProviders(
      <DonationCard
        donation={{
          id: 'don-1',
          food_name: 'Fresh Sourdough Loaves',
          quantity_total: 30,
          quantity_reserved: 5,
          quantity_collected: 5,
          unit: 'loaves',
          status: 'Partially Reserved',
          safe_pickup_deadline: future,
          pickup_address: '123 Bakery Lane',
          category: { category_name: 'Bakery & Pastries' },
          donor: { organization_name: 'Artisan Hearth' },
        }}
        detailPath="/explore"
        distanceKm={2.4}
      />
    );
    expect(screen.getByText('Fresh Sourdough Loaves')).toBeInTheDocument();
    expect(screen.getByText('20 / 30 loaves')).toBeInTheDocument();
    expect(screen.getByText('2.4 km')).toBeInTheDocument();
  });
});
