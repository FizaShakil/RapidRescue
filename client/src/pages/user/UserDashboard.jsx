import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyBookings } from "../../services/booking.service";
import useAuth from "../../hooks/useAuth";
import BookingCard from "../../components/user/BookingCard";
import Loader from "../../components/common/Loader";
import PageHeading from "../../components/common/PageHeading";
import EmptyState from "../../components/common/EmptyState";
import getErrorMessage from "../../utils/getErrorMessage";

const StatCard = ({ label, value, color }) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
    <p className="text-sm text-gray-500 mb-1">{label}</p>
    <p className={`text-3xl font-bold ${color}`}>{value}</p>
  </div>
);

const ACTIVE_STATUSES = ["pending", "confirmed", "en_route", "arrived", "transporting"];

const UserDashboard = () => {
  const { user } = useAuth();
  const [allBookings, setAllBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        // Fetch enough to compute stats; limit 50 covers most users
        const res = await getMyBookings({ limit: 50, page: 1 });
        setAllBookings(res.data.data.bookings);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const totalBookings    = allBookings.length;
  const activeBookings   = allBookings.filter((b) => ACTIVE_STATUSES.includes(b.status)).length;
  const completedBookings = allBookings.filter((b) => b.status === "completed").length;
  const recentBookings   = allBookings.slice(0, 5);

  if (loading) return <Loader />;

  return (
    <div>
      <PageHeading
        title={`Welcome, ${user?.fullName?.split(" ")[0]}`}
        subtitle="Here's an overview of your ambulance bookings."
        action={
          <Link
            to="/user/book"
            className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition"
          >
            Book an Ambulance
          </Link>
        }
      />

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard label="Total Bookings"     value={totalBookings}     color="text-gray-900" />
        <StatCard label="Active Bookings"    value={activeBookings}    color="text-blue-600" />
        <StatCard label="Completed Bookings" value={completedBookings} color="text-green-600" />
      </div>

      {/* Recent bookings */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-gray-800">Recent Bookings</h2>
        {allBookings.length > 5 && (
          <Link to="/user/bookings" className="text-sm text-red-600 hover:underline">
            View all
          </Link>
        )}
      </div>

      {recentBookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="You haven't made any ambulance booking requests yet."
          action={
            <Link to="/user/book" className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition">
              Book Now
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {recentBookings.map((b) => (
            <BookingCard key={b._id} booking={b} />
          ))}
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
