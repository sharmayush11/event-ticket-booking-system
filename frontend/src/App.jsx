import { useEffect, useState } from "react";
import "./index.css";

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [isRegister, setIsRegister] = useState(false);

  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [search, setSearch] = useState({
    name: "",
    category: "",
  });

  const [tickets, setTickets] = useState({});

  const [eventForm, setEventForm] = useState({
    eventCode: "",
    name: "",
    venue: "",
    category: "concert",
    date: "",
    ticketPrice: "",
    seatsAvailable: "",
  });

  const [editingId, setEditingId] = useState(null);

  const request = async (endpoint, options = {}) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  };

  const fetchEvents = async () => {
    try {
      const data = await request("/events");
      setEvents(data.events || []);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const fetchBookings = async () => {
    try {
      const data = await request("/bookings/me");
      setBookings(data.bookings || []);
    } catch (error) {
      setMessage(error.message);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (token) {
      fetchBookings();
    } else {
      setBookings([]);
    }
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";

      const data = await request(endpoint, {
        method: "POST",
        body: JSON.stringify(authForm),
      });

      if (isRegister) {
        setMessage("Registration successful! Please login.");
        setIsRegister(false);
      } else {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        setToken(data.token);
        setUser(data.user);
        setMessage("Login successful!");
      }

      setAuthForm({ name: "", email: "", password: "" });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken("");
    setUser(null);
    setBookings([]);
    setMessage("Logged out successfully");
  };

  const handleSearch = async (e) => {
    e.preventDefault();

    try {
      const params = new URLSearchParams();

      if (search.name) params.append("name", search.name);
      if (search.category) params.append("category", search.category);

      const endpoint = params.toString()
        ? `/events/search?${params.toString()}`
        : "/events";

      const data = await request(endpoint);
      setEvents(data.events || []);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const bookTicket = async (eventId) => {
    if (!token) {
      setMessage("Please login to book tickets");
      return;
    }

    try {
      const ticketCount = Number(tickets[eventId] || 1);

      const data = await request(`/events/${eventId}/book`, {
        method: "POST",
        body: JSON.stringify({ tickets: ticketCount }),
      });

      setMessage(data.message || "Tickets booked successfully");

      await fetchEvents();
      await fetchBookings();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const cancelBooking = async (bookingId) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) {
      return;
    }

    try {
      const data = await request(`/bookings/${bookingId}/cancel`, {
        method: "POST",
      });

      setMessage(data.message || "Booking cancelled");

      await fetchBookings();
      await fetchEvents();
    } catch (error) {
      setMessage(error.message);
    }
  };

 const handleEventSubmit = async (e) => {
  e.preventDefault();

  try {
    const payload = {
      ...eventForm,
      ticketPrice: Number(eventForm.ticketPrice),
    };

    if (!editingId) {
      payload.seatsAvailable = Number(eventForm.seatsAvailable);
    } else {
      delete payload.seatsAvailable;
    }

    const endpoint = editingId
      ? `/events/${editingId}`
      : "/events";

    const data = await request(endpoint, {
      method: editingId ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });

    setMessage(data.message || "Event saved successfully");

    setEventForm({
      eventCode: "",
      name: "",
      venue: "",
      category: "concert",
      date: "",
      ticketPrice: "",
      seatsAvailable: "",
    });

    setEditingId(null);
    fetchEvents();
  } catch (error) {
    setMessage(error.message);
  }
};

  const editEvent = (event) => {
    setEditingId(event._id);

    setEventForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date: new Date(event.date).toISOString().slice(0, 16),
      ticketPrice: event.ticketPrice,
      seatsAvailable: event.seatsAvailable,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteEvent = async (eventId) => {
    if (!window.confirm("Are you sure you want to delete this event?")) {
      return;
    }

    try {
      const data = await request(`/events/${eventId}`, {
        method: "DELETE",
      });

      setMessage(data.message || "Event deleted");
      fetchEvents();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const addSeats = async (eventId) => {
    const seats = Number(
      window.prompt("Enter number of seats to add:")
    );

    if (!Number.isInteger(seats) || seats <= 0) return;

    try {
      const data = await request(`/events/${eventId}/add-seats`, {
        method: "POST",
        body: JSON.stringify({ seats }),
      });

      setMessage(data.message || "Seats added successfully");
      fetchEvents();
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <nav className="bg-slate-900 text-white px-6 py-4 flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-2xl font-bold">
          Event<span className="text-blue-400">Book</span>
        </h1>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <span className="text-sm">
                Welcome, {user.name}
              </span>
              <button
                onClick={logout}
                className="bg-red-500 px-4 py-2 rounded-lg"
              >
                Logout
              </button>
            </>
          ) : (
            <span className="text-sm">Please login to book tickets</span>
          )}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-5 py-8">
        {message && (
          <div className="mb-5 p-3 bg-blue-100 text-blue-800 rounded-lg flex justify-between">
            <span>{message}</span>
            <button onClick={() => setMessage("")}>✕</button>
          </div>
        )}

        {!user && (
          <section className="bg-white rounded-xl shadow p-6 max-w-md mx-auto mb-10">
            <h2 className="text-2xl font-bold mb-5 text-center">
              {isRegister ? "Create Account" : "Login"}
            </h2>

            <form onSubmit={handleAuth} className="space-y-4">
              {isRegister && (
                <input
                  type="text"
                  placeholder="Full Name"
                  required
                  value={authForm.name}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, name: e.target.value })
                  }
                  className="w-full border p-3 rounded-lg"
                />
              )}

              <input
                type="email"
                placeholder="Email Address"
                required
                value={authForm.email}
                onChange={(e) =>
                  setAuthForm({ ...authForm, email: e.target.value })
                }
                className="w-full border p-3 rounded-lg"
              />

              <input
                type="password"
                placeholder="Password"
                required
                value={authForm.password}
                onChange={(e) =>
                  setAuthForm({ ...authForm, password: e.target.value })
                }
                className="w-full border p-3 rounded-lg"
              />

              <button
                disabled={loading}
                className="w-full bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading
                  ? "Please wait..."
                  : isRegister
                    ? "Register"
                    : "Login"}
              </button>
            </form>

            <p className="text-center mt-4 text-sm">
              {isRegister
                ? "Already have an account?"
                : "Don't have an account?"}

              <button
                onClick={() => {
                  setIsRegister(!isRegister);
                  setMessage("");
                }}
                className="text-blue-600 ml-2 font-semibold"
              >
                {isRegister ? "Login" : "Register"}
              </button>
            </p>
          </section>
        )}

        {user?.role === "admin" && (
          <section className="bg-white rounded-xl shadow p-6 mb-10">
            <h2 className="text-2xl font-bold mb-5">
              {editingId ? "Update Event" : "Create New Event"}
            </h2>

            <form
              onSubmit={handleEventSubmit}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              {[
                ["eventCode", "Event Code"],
                ["name", "Event Name"],
                ["venue", "Venue"],
                ["ticketPrice", "Ticket Price"],
                ["seatsAvailable", "Available Seats"],
              ].map(([field, label]) => (
                <input
                  key={field}
                  placeholder={label}
                  type={
                    field === "ticketPrice" || field === "seatsAvailable"
                      ? "number"
                      : "text"
                  }
                  required
                  value={eventForm[field]}
                  onChange={(e) =>
                    setEventForm({
                      ...eventForm,
                      [field]: e.target.value,
                    })
                  }
                  className="border p-3 rounded-lg"
                />
              ))}

              <select
                value={eventForm.category}
                onChange={(e) =>
                  setEventForm({
                    ...eventForm,
                    category: e.target.value,
                  })
                }
                className="border p-3 rounded-lg"
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>

              <input
                type="datetime-local"
                required
                value={eventForm.date}
                onChange={(e) =>
                  setEventForm({
                    ...eventForm,
                    date: e.target.value,
                  })
                }
                className="border p-3 rounded-lg"
              />

              <button className="bg-green-600 text-white p-3 rounded-lg">
                {editingId ? "Update Event" : "Create Event"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setEventForm({
                      eventCode: "",
                      name: "",
                      venue: "",
                      category: "concert",
                      date: "",
                      ticketPrice: "",
                      seatsAvailable: "",
                    });
                  }}
                  className="bg-gray-500 text-white p-3 rounded-lg"
                >
                  Cancel Edit
                </button>
              )}
            </form>
          </section>
        )}

        <section className="mb-8">
          <h2 className="text-3xl font-bold mb-5">
            Upcoming Events
          </h2>

          <form
            onSubmit={handleSearch}
            className="flex flex-wrap gap-3 mb-6"
          >
            <input
              placeholder="Search event name..."
              value={search.name}
              onChange={(e) =>
                setSearch({ ...search, name: e.target.value })
              }
              className="border p-3 rounded-lg flex-1 min-w-40"
            />

            <select
              value={search.category}
              onChange={(e) =>
                setSearch({ ...search, category: e.target.value })
              }
              className="border p-3 rounded-lg"
            >
              <option value="">All Categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>

            <button className="bg-blue-600 text-white px-6 rounded-lg">
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setSearch({ name: "", category: "" });
                fetchEvents();
              }}
              className="bg-gray-500 text-white px-6 rounded-lg"
            >
              Reset
            </button>
          </form>

          {events.length === 0 ? (
            <p className="text-gray-500">No upcoming events found.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
                <div
                  key={event._id}
                  className="bg-white rounded-xl shadow p-5"
                >
                  <span className="text-xs uppercase bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
                    {event.category}
                  </span>

                  <h3 className="text-xl font-bold mt-4">
                    {event.name}
                  </h3>

                  <p className="text-gray-600 mt-2">
                    📍 {event.venue}
                  </p>

                  <p className="text-gray-600 mt-2">
                    📅 {new Date(event.date).toLocaleString()}
                  </p>

                  <p className="font-semibold mt-3">
                    ₹{event.ticketPrice} / ticket
                  </p>

                  <p className="text-sm text-gray-500 mt-1">
                    {event.seatsAvailable} seats available
                  </p>

                  <div className="flex gap-2 mt-4">
                    <input
                      type="number"
                      min="1"
                      max={event.seatsAvailable}
                      value={tickets[event._id] || 1}
                      onChange={(e) =>
                        setTickets({
                          ...tickets,
                          [event._id]: e.target.value,
                        })
                      }
                      className="border rounded-lg p-2 w-20"
                    />

                    <button
                      onClick={() => bookTicket(event._id)}
                      disabled={event.seatsAvailable === 0}
                      className="bg-blue-600 text-white rounded-lg px-4 py-2 flex-1 disabled:bg-gray-400"
                    >
                      Book Tickets
                    </button>
                  </div>

                  {user?.role === "admin" && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      <button
                        onClick={() => editEvent(event)}
                        className="bg-yellow-500 text-white px-3 py-2 rounded-lg text-sm"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => addSeats(event._id)}
                        className="bg-green-600 text-white px-3 py-2 rounded-lg text-sm"
                      >
                        Add Seats
                      </button>

                      <button
                        onClick={() => deleteEvent(event._id)}
                        className="bg-red-600 text-white px-3 py-2 rounded-lg text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {user && (
          <section className="mt-12">
            <h2 className="text-3xl font-bold mb-5">
              My Bookings
            </h2>

            {bookings.length === 0 ? (
              <p className="text-gray-500">You have no bookings yet.</p>
            ) : (
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <div
                    key={booking._id}
                    className="bg-white rounded-xl shadow p-5 flex flex-wrap justify-between items-center gap-4"
                  >
                    <div>
                      <h3 className="font-bold text-lg">
                        {booking.event?.name || "Event"}
                      </h3>

                      <p className="text-gray-600">
                        Tickets: {booking.tickets}
                      </p>

                      <p className="text-gray-600">
                        Total: ₹
                        {booking.priceAtBooking * booking.tickets}
                      </p>

                      <p className="text-sm mt-1">
                        Status:{" "}
                        <span
                          className={
                            booking.status === "booked"
                              ? "text-green-600"
                              : "text-red-600"
                          }
                        >
                          {booking.status}
                        </span>
                      </p>
                    </div>

                    {booking.status === "booked" && (
                      <button
                        onClick={() => cancelBooking(booking._id)}
                        className="bg-red-500 text-white px-4 py-2 rounded-lg"
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="bg-slate-900 text-white text-center p-5 mt-12">
        EventBook - Event Ticket Booking System
      </footer>
    </div>
  );
}

export default App;