
import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  ref,
  onValue,
  update,
  set,
  remove,
} from "firebase/database";
import { auth, database } from "../firebase/config";
import logo from "../assets/ss-beauty-zone.png";

const OWNER_UIDS = [
  "838cZmxMVGV6R3vQIDsHelKgR4V2",
  "OiatG1Q8cCPBRiGSQYOtX0Rtg6X2",
];

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function generateTimeSlots(startTime, endTime) {
  const slots = [];
  let current = startTime;

  while (true) {
    const [hours, minutes] = current.split(":").map(Number);
    const next = new Date(2000, 0, 1, hours + 1, minutes);

    const nextTime = `${String(next.getHours()).padStart(2, "0")}:${String(
      next.getMinutes()
    ).padStart(2, "0")}`;

    if (nextTime > endTime) break;

    slots.push(`${current} - ${nextTime}`);
    current = nextTime;
  }

  return slots;
}

function formatTime(time) {
  if (!time) return "";

  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes);

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(date) {
  if (!date) return "";

  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function OwnerDashboard() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [activeTab, setActiveTab] = useState("pending");
  const [availability, setAvailability] = useState({});
  const [selectedDate, setSelectedDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [today, setToday] = useState(getToday());

  useEffect(() => {
    const updateToday = () => setToday(getToday());
    const interval = setInterval(updateToday, 60000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let unsubscribeRequests;
    let unsubscribeAvailability;

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (unsubscribeRequests) unsubscribeRequests();
      if (unsubscribeAvailability) unsubscribeAvailability();

      unsubscribeRequests = null;
      unsubscribeAvailability = null;

      if (currentUser && OWNER_UIDS.includes(currentUser.uid)) {
        setUser(currentUser);
        setError("");

        unsubscribeRequests = onValue(
          ref(database, "bookingRequests"),
          (snapshot) => {
            const data = snapshot.val() || {};

            const requestList = Object.entries(data).map(
              ([id, request]) => ({ id, ...request })
            );

            requestList.sort(
              (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
            );

            setRequests(requestList);
          },
          () => setError("Unable to load appointment requests.")
        );

        unsubscribeAvailability = onValue(
          ref(database, "dailyAvailability"),
          (snapshot) => {
            setAvailability(snapshot.val() || {});
          },
          () => setError("Unable to load the calendar.")
        );
      } else {
        setUser(null);
        setRequests([]);
        setAvailability({});

        if (currentUser) {
          setError("This account is not authorized to access the dashboard.");
          signOut(auth);
        }
      }
    });

    return () => {
      unsubscribeAuth();

      if (unsubscribeRequests) unsubscribeRequests();
      if (unsubscribeAvailability) unsubscribeAvailability();
    };
  }, []);

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      setError("Login failed. Please check your email and password.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await signOut(auth);
    setEmail("");
    setPassword("");
    setRequests([]);
    setAvailability({});
  }

  function handleDateChange(event) {
    const date = event.target.value;

    setSelectedDate(date);

    const saved = availability[date];

    setStartTime(saved?.startTime || "");
    setEndTime(saved?.endTime || "");
    setEnabled(saved ? saved.enabled : true);
    setError("");
  }

  async function handleSaveAvailability(event) {
    event.preventDefault();
    setError("");

    if (!selectedDate) {
      setError("Please select a date.");
      return;
    }

    if (selectedDate < today) {
      setError("You cannot save availability for a past date.");
      return;
    }

    if (enabled && (!startTime || !endTime || startTime >= endTime)) {
      setError("Please choose a valid starting and ending time.");
      return;
    }

    setSaving(true);

    try {
      await set(ref(database, `dailyAvailability/${selectedDate}`), {
        startTime: enabled ? startTime : "",
        endTime: enabled ? endTime : "",
        enabled,
      });

      setError("");
    } catch (error) {
      setError("Unable to save availability. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id, status) {
    try {
      const request = requests.find((item) => item.id === id);

      if (!request) return;

      const slotId = `${request.date}_${request.time.replace(":", "-")}`;

      await Promise.all([
        update(ref(database, `bookingRequests/${id}`), { status }),
        update(ref(database, `slotReservations/${slotId}`), { status }),
        update(ref(database, `statusLookup/${id}`), { status }),
      ]);

      setError("");
    } catch (error) {
      console.error("Appointment update error:", error);
      setError("Unable to update the appointment. Please try again.");
    }
  }

  async function deleteAppointment(id) {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this appointment?"
    );

    if (!confirmed) return;

    try {
      const request = requests.find((item) => item.id === id);

      if (!request) return;

      const slotId = `${request.date}_${request.time.replace(":", "-")}`;

      await Promise.all([
        remove(ref(database, `bookingRequests/${id}`)),
        remove(ref(database, `slotReservations/${slotId}`)),
        remove(ref(database, `statusLookup/${id}`)),
      ]);

      setError("");
    } catch (error) {
      console.error("Delete appointment error:", error);
      setError("Unable to delete the appointment. Please try again.");
    }
  }

  const pendingRequests = requests.filter(
    (request) => request.status === "pending"
  );

  const confirmedRequests = requests.filter(
    (request) =>
      request.status === "approved" && request.date >= today
  );

  const historyRequests = requests.filter(
    (request) =>
      request.status === "declined" ||
      (request.status === "approved" && request.date < today)
  );

  const savedDates = Object.keys(availability)
    .filter((date) => {
      const day = availability[date];
      return date >= today && day?.enabled === true;
    })
    .sort();

  if (!user) {
    return (
      <div className="dashboard">
        <main className="login-container">
          <h1>SS Beauty Zone</h1>
          <p>Owner Login</p>

          <form onSubmit={handleLogin} className="booking-form">
            <div className="form-group">
              <label htmlFor="owner-email">Email Address</label>
              <input
                id="owner-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="owner-password">Password</label>
              <input
                id="owner-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? "Logging in..." : "Log In"}
            </button>

            {error && <p className="login-error">{error}</p>}
          </form>
        </main>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="owner-brand">
          <img src={logo} alt="SS Beauty Zone Logo" className="owner-logo" />

          <div>
            <h1>SS Beauty Zone</h1>
            <p>Owner Dashboard</p>
          </div>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          Log Out
        </button>
      </header>

      <main className="dashboard-content">
        <div className="dashboard-welcome">
          <h2>Welcome Back!</h2>
          <p>Manage your appointments and availability.</p>
        </div>

        <div className="dashboard-stats">
          <div className="stat-card">
            <h3>{pendingRequests.length}</h3>
            <p>Pending Requests</p>
          </div>

          <div className="stat-card">
            <h3>{confirmedRequests.length}</h3>
            <p>Confirmed Appointments</p>
          </div>

          <div className="stat-card">
            <h3>{savedDates.length}</h3>
            <p>Available Days</p>
          </div>
        </div>

        <section className="dashboard-section">
          <h2>My Availability Calendar</h2>
          <p>Select a date and set the hours you are available to work.</p>

          <form onSubmit={handleSaveAvailability} className="booking-form">
            <div className="form-group">
              <label htmlFor="availability-date">Choose a Date</label>
              <input
                id="availability-date"
                type="date"
                min={today}
                value={selectedDate}
                onChange={handleDateChange}
                required
              />
            </div>

            <label className="availability-toggle">
              <input
                type="checkbox"
                checked={!enabled}
                onChange={(event) => setEnabled(!event.target.checked)}
              />
              Mark this day as unavailable
            </label>

            {enabled && (
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="start-time">Starting Time</label>
                  <input
                    id="start-time"
                    type="time"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="end-time">Ending Time</label>
                  <input
                    id="end-time"
                    type="time"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {enabled && startTime && endTime && startTime < endTime && (
              <div className="slot-preview">
                <h3>One-hour appointment slots</h3>

                {generateTimeSlots(startTime, endTime).length === 0 ? (
                  <p>The selected hours do not create a full one-hour slot.</p>
                ) : (
                  generateTimeSlots(startTime, endTime).map((slot) => (
                    <p key={slot}>{slot}</p>
                  ))
                )}
              </div>
            )}

            <button
              type="submit"
              className="submit-button"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Daily Availability"}
            </button>
          </form>

          <div className="appointment-list">
            <div className="appointment-list-heading">
              <div>
                <h3>Saved Availability</h3>
                <p>View the dates and hours you have made available for booking.</p>
              </div>

              <span className="section-count accepted-count">
                {savedDates.length} Available Days
              </span>
            </div>

            <div className="appointments-table-wrapper">
              <table className="appointments-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Available Hours</th>
                    <th>Appointment Slots</th>
                  </tr>
                </thead>

                <tbody>
                  {savedDates.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="empty-table">
                        No upcoming available dates have been added.
                      </td>
                    </tr>
                  ) : (
                    savedDates.map((date) => {
                      const day = availability[date];

                      return (
                        <tr key={date}>
                          <td>{formatDate(date)}</td>
                          <td>
                            {formatTime(day.startTime)} – {formatTime(day.endTime)}
                          </td>
                          <td>
                            {generateTimeSlots(day.startTime, day.endTime).length} slots
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="dashboard-section">
          <h2>Manage Appointments</h2>

          <div className="appointment-tabs">
            <button
              className={activeTab === "pending" ? "active" : ""}
              onClick={() => setActiveTab("pending")}
            >
              Pending ({pendingRequests.length})
            </button>

            <button
              className={activeTab === "confirmed" ? "active" : ""}
              onClick={() => setActiveTab("confirmed")}
            >
              Confirmed ({confirmedRequests.length})
            </button>

            <button
              className={activeTab === "history" ? "active" : ""}
              onClick={() => setActiveTab("history")}
            >
              History ({historyRequests.length})
            </button>
          </div>

          {activeTab === "pending" && (
            <div className="appointment-list">
              <div className="appointment-list-heading">
                <div>
                  <h3>Pending Appointments</h3>
                  <p>Review and respond to new booking requests.</p>
                </div>
                <span className="section-count pending-count">
                  {pendingRequests.length} Requests
                </span>
              </div>

              <div className="appointments-table-wrapper">
                <table className="appointments-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Service</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {pendingRequests.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="empty-table">
                          No pending appointment requests.
                        </td>
                      </tr>
                    ) : (
                      pendingRequests.map((request) => (
                        <tr key={request.id}>
                          <td>{request.name}</td>
                          <td>{request.phone}</td>
                          <td>{request.service}</td>
                          <td>{request.date}</td>
                          <td>{request.time}</td>
                          <td>
                            <span className="status-badge status-pending">
                              Pending
                            </span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                className="accept-button"
                                onClick={() => updateStatus(request.id, "approved")}
                              >
                                Approve
                              </button>

                              <button
                                className="decline-button"
                                onClick={() => updateStatus(request.id, "declined")}
                              >
                                Decline
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "confirmed" && (
            <div className="appointment-list">
              <div className="appointment-list-heading">
                <div>
                  <h3>Confirmed Appointments</h3>
                  <p>Your upcoming accepted bookings.</p>
                </div>

                <span className="section-count accepted-count">
                  {confirmedRequests.length} Appointments
                </span>
              </div>

              <div className="appointments-table-wrapper">
                <table className="appointments-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Service</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {confirmedRequests.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="empty-table">
                          No upcoming confirmed appointments.
                        </td>
                      </tr>
                    ) : (
                      confirmedRequests.map((request) => (
                        <tr key={request.id}>
                          <td>{request.name}</td>
                          <td>{request.phone}</td>
                          <td>{request.service}</td>
                          <td>{request.date}</td>
                          <td>{request.time}</td>
                          
<td>
  <span className="status-badge status-accepted">
    Accepted
  </span>
</td>
<td>
  <button
    type="button"
    className="delete-button"
    title="Delete appointment"
    aria-label={`Delete appointment for ${request.name}`}
    onClick={() => deleteAppointment(request.id)}
  >
    🗑
  </button>
</td>

                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "history" && (
            <div className="appointment-list">
              <div className="appointment-list-heading">
                <div>
                  <h3>Appointment History</h3>
                  <p>View declined and completed appointments.</p>
                </div>

                <span className="section-count history-count">
                  {historyRequests.length} Records
                </span>
              </div>

              <div className="appointments-table-wrapper">
                <table className="appointments-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Service</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Status</th>
                      <th>Delete</th>
                    </tr>
                  </thead>

                  <tbody>
                    {historyRequests.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="empty-table">
                          No previous appointments in your history.
                        </td>
                      </tr>
                    ) : (
                      historyRequests.map((request) => (
                        <tr key={request.id}>
                          <td>{request.name}</td>
                          <td>{request.phone}</td>
                          <td>{request.service}</td>
                          <td>{request.date}</td>
                          <td>{request.time}</td>
                          <td>
                            {request.status === "declined" ? (
                              <span className="status-badge status-declined">
                                Declined
                              </span>
                            ) : (
                              <span className="status-badge status-completed">
                                Completed
                              </span>
                            )}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="delete-button"
                              title="Delete appointment"
                              aria-label={`Delete appointment for ${request.name}`}
                              onClick={() => deleteAppointment(request.id)}
                            >
                              🗑
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {error && <p className="login-error">{error}</p>}
      </main>
    </div>
  );
}

export default OwnerDashboard;
