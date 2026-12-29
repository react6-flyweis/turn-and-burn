import { Router, Link } from './router';
import { UIProvider, useUI } from './ui';
import { AuthProvider, useAuth } from './lib/authStore';
import { UserMenu, HostMenu, LogoutModal } from './components/Layout';
import { SignUpModal, LoginModal, ForgotModal, OtpModal } from './components/AuthModals';
import { FeedbackModal } from './components/FeedbackModal';
import Home from './pages/Home';
import { About, Contact, Terms, Blogs } from './pages/InfoPages';
import { LegalDocPage, FaqPage } from './pages/LegalDocs';
import CarDetail from './pages/CarDetail';
import Inbox from './pages/Inbox';
import { Listing, Favorites } from './pages/user/Listing';
import { Book, BookingConfirmed, Bookings } from './pages/user/Booking';
import { SavedLocations, Profile, PaymentHistory, GiftCards, Referrals } from './pages/user/Account';
import HostLanding from './pages/host/HostLanding';
import Onboarding, { STEPS } from './pages/host/Onboarding';
import { HostCalendar, HostTrips, HostVehicles } from './pages/host/Dashboard';
import VehicleEdit from './pages/host/VehicleEdit';
import Analytics from './pages/host/Analytics';
import { Modal } from './ui';

/* Every Figma frame mapped to a route. [path, Component, props, Figma frame name] */
export const routes = [
  // ----- Guest (logged out) -----
  ['/', Home, { role: 'guest' }, 'MacBook Pro 14" - 1 · Home'],
  ['/about', About, { role: 'guest' }, 'MacBook Pro 14" - 2 · About us'],
  ['/contact', Contact, { role: 'guest' }, 'MacBook Pro 14" - 3 · Contact'],
  ['/terms', Terms, { role: 'guest' }, 'MacBook Pro 14" - 4 · Terms of Use'],
  ['/legal', LegalDocPage, { role: 'guest', slug: 'terms', title: 'Legal & Policies' }, 'Legal & Policies'],
  ['/privacy', LegalDocPage, { role: 'guest', slug: 'privacy' }, 'Privacy Policy'],
  ['/rental-agreement', LegalDocPage, { role: 'guest', slug: 'rental-agreement' }, 'Vehicle Rental Agreement'],
  ['/incidental-charges', LegalDocPage, { role: 'guest', slug: 'incidental-charges' }, 'Incidental Charges'],
  ['/trip-fees', LegalDocPage, { role: 'guest', slug: 'trip-fees' }, 'Trip Fees Policy'],
  ['/roadside-assistance', LegalDocPage, { role: 'guest', slug: 'roadside-assistance' }, 'Roadside Assistance Policy'],
  ['/check-in-guide', LegalDocPage, { role: 'guest', slug: 'check-in-guide' }, 'Check-In Guide'],
  ['/data-deletion', LegalDocPage, { role: 'guest', slug: 'data-deletion' }, 'Data Deletion Instructions'],
  ['/faq', FaqPage, { role: 'guest' }, 'FAQ'],
  ['/car/:id', CarDetail, { role: 'guest' }, 'MacBook Pro 14" - 5 · Car detail'],
  ['/cars', Listing, { role: 'guest' }, 'MacBook Pro 14" - 7 · Car listing + filters (guest)'],
  ['/blogs', Blogs, { role: 'guest' }, 'MacBook Pro 14" - 21 · Blogs'],

  // ----- Guest user (logged in) -----
  ['/app', Home, { role: 'user' }, 'MacBook Pro 14" - 6 · Home (logged in)'],
  ['/app/cars', Listing, {}, 'MacBook Pro 14" - 7 · Car listing + filters'],
  ['/app/car/:id', CarDetail, { role: 'user' }, 'MacBook Pro 14" - 8 · Car detail (logged in)'],
  ['/app/about', About, { role: 'user' }, 'MacBook Pro 14" - 9 · About us'],
  ['/app/contact', Contact, { role: 'user' }, 'MacBook Pro 14" - 10 · Contact'],
  ['/app/terms', Terms, { role: 'user' }, 'MacBook Pro 14" - 11 · Terms of Use'],
  ['/app/privacy', LegalDocPage, { role: 'user', slug: 'privacy' }, 'Privacy Policy (logged in)'],
  ['/app/rental-agreement', LegalDocPage, { role: 'user', slug: 'rental-agreement' }, 'Vehicle Rental Agreement (logged in)'],
  ['/app/incidental-charges', LegalDocPage, { role: 'user', slug: 'incidental-charges' }, 'Incidental Charges (logged in)'],
  ['/app/trip-fees', LegalDocPage, { role: 'user', slug: 'trip-fees' }, 'Trip Fees Policy (logged in)'],
  ['/app/roadside-assistance', LegalDocPage, { role: 'user', slug: 'roadside-assistance' }, 'Roadside Assistance Policy (logged in)'],
  ['/app/check-in-guide', LegalDocPage, { role: 'user', slug: 'check-in-guide' }, 'Check-In Guide (logged in)'],
  ['/app/data-deletion', LegalDocPage, { role: 'user', slug: 'data-deletion' }, 'Data Deletion Instructions (logged in)'],
  ['/app/faq', FaqPage, { role: 'user' }, 'FAQ (logged in)'],
  ['/app/book', Book, {}, 'MacBook Pro 14" - 12 · Booking / checkout'],
  ['/app/booking-confirmed', BookingConfirmed, {}, 'MacBook Pro 14" - 13 · Booking details'],
  ['/app/bookings', Bookings, {}, 'MacBook Pro 14" - 14 · My Bookings'],
  ['/app/favorites', Favorites, {}, 'MacBook Pro 14" - 15 · Favorites'],
  ['/app/inbox', Inbox, { role: 'user' }, 'MacBook Pro 14" - 16 · Inbox'],
  ['/app/saved-locations', SavedLocations, {}, 'MacBook Pro 14" - 17 · Saved Locations'],
  ['/app/legal', Terms, { role: 'user', title: 'Legal' }, 'MacBook Pro 14" - 18 · Legal'],
  ['/app/profile', Profile, { role: 'user' }, 'MacBook Pro 14" - 19 · Profile'],
  ['/app/payments', PaymentHistory, {}, 'MacBook Pro 14" - 20 · Payment History'],
  ['/app/blogs', Blogs, { role: 'user' }, 'MacBook Pro 14" - 22 · Blogs'],
  ['/app/gift-cards', GiftCards, {}, 'MacBook Pro 14" - 30 · Gift cards'],

  // ----- Host -----
  ['/app/referrals', Referrals, {}, 'Refer & Earn'],
  ['/host', HostLanding, {}, 'MacBook Pro 14" - 23 · Host landing'],
  ['/host/list/:step', Onboarding, {}, 'MacBook Pro 14" - 24…39 · List your car'],
  ['/host/calendar', HostCalendar, {}, 'MacBook Pro 14" - 40 · Calendar'],
  ['/host/trips', HostTrips, { tab: 'booked' }, 'MacBook Pro 14" - 41 / 42 · Trips (booked) + drawer'],
  ['/host/trips/history', HostTrips, { tab: 'history' }, 'MacBook Pro 14" - 43 / 44 · Trips (history) + drawer'],
  ['/host/inbox', Inbox, { role: 'host' }, 'MacBook Pro 14" - 45 · Inbox'],
  ['/host/vehicles', HostVehicles, {}, 'MacBook Pro 14" - 46 · Vehicles'],
  ['/host/vehicles/:id', VehicleEdit, { section: 'location' }, 'MacBook Pro 14" - 66 · Vehicle settings default'],
  ['/host/vehicles/:id/:section', VehicleEdit, {}, 'MacBook Pro 14" - 66…74 · Vehicle settings'],
  ['/host/vehicles/:id1/:id2/:section', VehicleEdit, {}, 'MacBook Pro 14" - 66…74 · Vehicle settings compound ID'],
  ['/host/analytics', Analytics, {}, 'MacBook Pro 14" - 47 · Analytics'],
  ['/host/more', Contact, { role: 'host', faq: true }, 'MacBook Pro 14" - 48 · More (Contact + FAQ)'],
  ['/host/about', About, { role: 'host' }, 'MacBook Pro 14" - 49 · About us'],
  ['/host/terms', Terms, { role: 'host' }, 'MacBook Pro 14" - 50 · Terms of Use'],
  ['/host/legal', LegalDocPage, { role: 'host', slug: 'terms', title: 'Legal & Policies' }, 'Legal & Policies (host)'],
  ['/host/privacy', LegalDocPage, { role: 'host', slug: 'privacy' }, 'Privacy Policy (host)'],
  ['/host/rental-agreement', LegalDocPage, { role: 'host', slug: 'rental-agreement' }, 'Vehicle Rental Agreement (host)'],
  ['/host/incidental-charges', LegalDocPage, { role: 'host', slug: 'incidental-charges' }, 'Incidental Charges (host)'],
  ['/host/trip-fees', LegalDocPage, { role: 'host', slug: 'trip-fees' }, 'Trip Fees Policy (host)'],
  ['/host/roadside-assistance', LegalDocPage, { role: 'host', slug: 'roadside-assistance' }, 'Roadside Assistance Policy (host)'],
  ['/host/check-in-guide', LegalDocPage, { role: 'host', slug: 'check-in-guide' }, 'Check-In Guide (host)'],
  ['/host/data-deletion', LegalDocPage, { role: 'host', slug: 'data-deletion' }, 'Data Deletion Instructions (host)'],
  ['/host/faq', FaqPage, { role: 'host' }, 'FAQ (host)'],
  ['/host/blogs', Blogs, { role: 'host' }, 'MacBook Pro 14" - 52 · Blogs'],
  ['/host/profile', Profile, { role: 'host' }, 'MacBook Pro 14" - 53 · Profile'],
];

const vehicleSections = ['location', 'vin', 'profile', 'license', 'goals', 'availability', 'details', 'photos', 'pricing'];
const vehicleFrames = ['66', '67', '68', '69', '70', '71', '72', '73', '74'];
const stepFrames = ['24', '25', '26', '27', '28', '29', '31', '32', '33', '35', '36', '37', '38', '39'];

/* Index of every screen — handy for QA and client review (#/screens) */
function Screens() {
  const groups = [
    ['Guest (logged out)', routes.filter(([p]) => !p.startsWith('/app') && !p.startsWith('/host'))],
    ['Guest (logged in)', routes.filter(([p]) => p.startsWith('/app'))],
    ['Host', routes.filter(([p]) => p.startsWith('/host'))],
  ];
  const href = (p) => p.replace(':id', '1').replace(':step', 'location').replace(':section', 'location');
  return (
    <div className="screens">
      <h1>Turn and Burn — all screens</h1>
      <p>Each link opens the React implementation of a Figma frame. Popups (login, sign up, menus, calendars, filters, drawers, success dialogs) open from the buttons inside those screens.</p>
      {groups.map(([g, list]) => (
        <section key={g}>
          <h2>{g}</h2>
          <ul>
            {list.map(([p, , , name]) => (
              <li key={p}>
                <Link to={href(p)}>{name}</Link>
                <code>#{href(p)}</code>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h2>List your car — every step</h2>
        <ul>
          {STEPS.map((s, i) => (
            <li key={s.key}>
              <Link to={`/host/list/${s.key}`}>
                MacBook Pro 14" - {stepFrames[i]} · {s.key}
              </Link>
              <code>#/host/list/{s.key}</code>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Vehicle settings — every tab</h2>
        <ul>
          {vehicleSections.map((s, i) => (
            <li key={s}>
              <Link to={`/host/vehicles/1/${s}`}>
                MacBook Pro 14" - {vehicleFrames[i]} · {s}
              </Link>
              <code>#/host/vehicles/1/{s}</code>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function NotFound() {
  return (
    <div className="screens">
      <h1>Page not found</h1>
      <p>
        <Link to="/">Go home</Link> · <Link to="/screens">All screens</Link>
      </p>
    </div>
  );
}

function GlobalModals() {
  const { modal, open, close } = useUI();
  if (!modal) return null;
  const go = (name) => open(name);
  switch (modal.name) {
    case 'signup':
      return <SignUpModal onClose={close} go={go} initialRole={modal?.props?.role || 'guest'} />;
    case 'login':
      return <LoginModal onClose={close} go={go} initialRole={modal?.props?.role || 'guest'} />;
    case 'forgot':
      return <ForgotModal onClose={close} go={go} />;
    case 'otp':
      return <OtpModal onClose={close} go={go} />;
    case 'userMenu':
      return (
        <Modal onClose={close} width={638} align="top-right" bare>
          <UserMenu onClose={close} />
        </Modal>
      );
    case 'hostMenu':
      return (
        <Modal onClose={close} width={638} align="top-right" bare>
          <HostMenu onClose={close} />
        </Modal>
      );
    case 'logout':
      return <LogoutModal onClose={close} />;
    case 'feedback':
      return <FeedbackModal onClose={close} />;
    default:
      return null;
  }
}

function SessionExpiredBanner() {
  const { sessionExpired, clearExpiredNotice } = useAuth();
  const { open } = useUI();
  if (!sessionExpired) return null;
  return (
    <div
      role="alert"
      style={{
        position: 'fixed',
        bottom: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 10000,
        background: '#0f172a',
        color: '#fff',
        padding: '12px 18px',
        borderRadius: 12,
        boxShadow: '0 10px 30px rgba(15, 23, 42, 0.28)',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        fontSize: 14,
      }}
    >
      <span>Your session has expired. Please log in again.</span>
      <button
        type="button"
        onClick={() => {
          clearExpiredNotice();
          open('login');
        }}
        style={{
          background: '#0075ff',
          color: '#fff',
          borderRadius: 8,
          padding: '6px 12px',
          fontWeight: 600,
          fontSize: 13,
        }}
      >
        Log in
      </button>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={clearExpiredNotice}
        style={{ color: '#94a3b8', fontSize: 18, lineHeight: 1 }}
      >
        ×
      </button>
    </div>
  );
}

function AppShell() {
  const { open } = useUI();
  const table = [...routes.map(([p, C, props]) => [p, C, props]), ['/screens', Screens]];
  return (
    <AuthProvider onExpired={() => open('login')}>
      <Router routes={table} fallback={NotFound} />
      <GlobalModals />
      <SessionExpiredBanner />
    </AuthProvider>
  );
}

export default function App() {
  return (
    <UIProvider>
      <AppShell />
    </UIProvider>
  );
}
