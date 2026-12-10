
import { useEffect, useState } from "react";
import "./App.css";
import logo from "./assets/ss-beauty-zone.png";
import OwnerDashboard from "./pages/OwnerDashboard";
import {
  ref,
  onValue,
  push,
  set,
  runTransaction,
} from "firebase/database";
import { database } from "./firebase/config";

const WEEK_DAYS = 7;

function getLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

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

    slots.push(current);
    current = nextTime;
  }

  return slots;
}

function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes);

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function App() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    service: "",
    date: "",
    time: "",
    notes: "",
  });

  const [availability, setAvailability] = useState({});
  const [reservations, setReservations] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [lookupReference, setLookupReference] = useState("");
  const [checkedReference, setCheckedReference] = useState("");
  const [lookupStatus, setLookupStatus] = useState("");
  const [lookupMessage, setLookupMessage] = useState("");
  const [checking, setChecking] = useState(false);
  const [bookingReference, setBookingReference] = useState("");

  useEffect(() => {
    const availabilityRef = ref(database, "dailyAvailability");
    const reservationsRef = ref(database, "slotReservations");

    const unsubscribeAvailability = onValue(
      availabilityRef,
      (snapshot) => {
        setAvailability(snapshot.val() || {});
      }
    );

    const unsubscribeReservations = onValue(
      reservationsRef,
      (snapshot) => {
        setReservations(snapshot.val() || {});
      }
    );

    return () => {
      unsubscribeAvailability();
      unsubscribeReservations();
    };
  }, []);

  useEffect(() => {
    if (!checkedReference) return;

    const statusRef = ref(
      database,
      `statusLookup/${checkedReference}`
    );

    const unsubscribe = onValue(
      statusRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setLookupStatus(snapshot.val().status || "");
          setLookupMessage("");
        } else {
          setLookupStatus("");
          setLookupMessage("No appointment was found with that reference number.");
        }

        setChecking(false);
      },
      () => {
        setLookupStatus("");
        setLookupMessage("Unable to check your appointment. Please try again.");
        setChecking(false);
      }
    );

    return () => unsubscribe();
  }, [checkedReference]);

  if (window.location.pathname === "/owner") {
    return <OwnerDashboard />;
  }

  const today = new Date();

  const weekDates = Array.from({ length: WEEK_DAYS }, (_, index) => {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + index
    );

    return getLocalDate(date);
  });

  const availableDates = weekDates.filter(
    (date) => availability[date]?.enabled === true
  );

  const selectedAvailability = form.date
    ? availability[form.date]
    : null;

  const availableSlots = selectedAvailability?.enabled
    ? generateTimeSlots(
        selectedAvailability.startTime,
        selectedAvailability.endTime
      ).filter((time) => {
        const slotId = `${form.date}_${time.replace(":", "-")}`;
        const reservation = reservations[slotId];

        return !reservation || reservation.status === "declined";
      })
    : [];

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
      ...(name === "date" ? { time: "" } : {}),
    }));

    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setBookingReference("");

    if (!form.date || !form.time) {
      setMessage("Please select an available date and time.");
      return;
    }

    const slotId = `${form.date}_${form.time.replace(":", "-")}`;

    setSubmitting(true);
    setMessage("Submitting your appointment request...");

    try {
      const reservationRef = ref(database, `slotReservations/${slotId}`);

      const result = await runTransaction(reservationRef, (currentData) => {
        if (
          currentData === null ||
          currentData.status === "declined"
        ) {
          return {
            date: form.date,
            time: form.time,
            status: "pending",
          };
        }

        return;
      });

      if (!result.committed) {
        setMessage(
          "Sorry, this time slot has just been reserved. Please choose another time."
        );
        return;
      }

      const requestRef = push(ref(database, "bookingRequests"));
      const reference = requestRef.key;

      const bookingData = {
        ...form,
        status: "pending",
        createdAt: Date.now(),
      };

      await Promise.all([
        set(requestRef, bookingData),
        set(ref(database, `statusLookup/${reference}`), {
          status: "pending",
        }),
      ]);

      try {
        const emailResponse = await fetch("/api/send-booking-email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(bookingData),
        });

        if (!emailResponse.ok) {
          console.error("Booking was saved, but email notification failed.");
        }
      } catch (emailError) {
        console.error("Email notification error:", emailError);
      }

      setBookingReference(reference);
      setLookupReference(reference);
      setCheckedReference(reference);
      setLookupStatus("pending");
      setLookupMessage("");

      setMessage(
        "Your appointment request has been submitted successfully!"
      );

      setForm({
        name: "",
        phone: "",
        service: "",
        date: "",
        time: "",
        notes: "",
      });
    } catch (error) {
      console.error("Booking submission error:", error);
      setMessage(
        "Something went wrong. Please try again or contact SS GLAM."
      );
    } finally {
      setSubmitting(false);
    }
  }

  
function handleStatusCheck(event) {
  event.preventDefault();

  const reference = lookupReference.trim();

  if (!reference) {
    setLookupMessage("Please enter your booking reference number.");
    return;
  }

  if (reference === checkedReference) {
    setChecking(false);
    return;
  }

  setLookupStatus("");
  setLookupMessage("");
  setChecking(true);
  setCheckedReference(reference);
}


  function getStatusLabel(status) {
    if (status === "approved") return "Accepted";
    if (status === "declined") return "Declined";
    if (status === "pending") return "Pending";
    return "";
  }

  return (
    <div className="app">
      <header className="header">
        <img src={logo} alt="SS GLAM" className="brand-logo" />
        <p className="header-subtitle">Beauty for Every Occasion</p>
      </header>

      <main className="booking-container">
        <div className="booking-heading">
          <p className="eyebrow">WELCOME TO SS GLAM</p>
          <h1>Book Your Appointment</h1>
          <p>
            Choose your service, select an available date and time, and send
            your appointment request.
          </p>
        </div>

        <form className="booking-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="phone">Phone Number</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter your phone number"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="service">Choose a Service</label>
            <select
              id="service"
              name="service"
              value={form.service}
              onChange={handleChange}
              required
            >
              <option value="">Select a service</option>
              <option value="Makeup Walk In">Makeup Walk In</option>
              <option value="Makeup Home Service">Makeup Home Service</option>
              <option value="Lashes Walk In">Lashes Walk In</option>
              <option value="Lashes Home Service">Lashes Home Service</option>
              <option value="Bridal Makeup">Bridal Makeup</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label>Available Dates</label>

            {availableDates.length === 0 ? (
              <p>
                No appointment dates are available this week. Please check
                again later.
              </p>
            ) : (
              <div className="available-date-list">
                {availableDates.map((date) => (
                  <button
                    key={date}
                    type="button"
                    className={`date-option ${
                      form.date === date ? "selected" : ""
                    }`}
                    onClick={() => {
                      setForm((previousForm) => ({
                        ...previousForm,
                        date,
                        time: "",
                      }));
                      setMessage("");
                    }}
                  >
                    {new Date(`${date}T12:00:00`).toLocaleDateString(
                      "en-US",
                      {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      }
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {form.date && (
            <div className="form-group">
              <label htmlFor="time">Available Appointment Times</label>

              <select
                id="time"
                name="time"
                value={form.time}
                onChange={handleChange}
                required
              >
                <option value="">Choose an available time</option>
                {availableSlots.map((time) => (
                  <option key={time} value={time}>
                    {formatTime(time)}
                  </option>
                ))}
              </select>

              {availableSlots.length === 0 && (
                <p>No appointment times remain for this date.</p>
              )}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="notes">Additional Notes (Optional)</label>
            <textarea
              id="notes"
              name="notes"
              value={form.notes}
              onChange={handleChange}
              placeholder="Any additional information?"
              rows="4"
            />
          </div>

          <button
            type="submit"
            className="submit-button"
            disabled={submitting}
          >
            {submitting ? "Submitting..." : "Submit Appointment Request"}
          </button>

          {message && <p className="form-message">{message}</p>}

          {bookingReference && (
            <div className="booking-reference-box">
              <h3>Your Booking Reference</h3>
              <p>Keep this number safe. You will need it to check your appointment status.</p>
              <strong>{bookingReference}</strong>
            </div>
          )}
        </form>

        <section className="status-checker">
          <div className="status-checker-heading">
            <p className="eyebrow">BOOKING UPDATES</p>
            <h2>Check Your Appointment Status</h2>
            <p>
              Enter the booking reference you received after submitting your
              appointment request.
            </p>
          </div>

          <form onSubmit={handleStatusCheck}>
            <div className="form-group">
              <label htmlFor="booking-reference">Booking Reference</label>
              <input
                id="booking-reference"
                type="text"
                value={lookupReference}
                onChange={(event) => setLookupReference(event.target.value)}
                placeholder="Enter your booking reference"
                required
              />
            </div>

            <button
              type="submit"
              className="submit-button"
              disabled={checking}
            >
              {checking ? "Checking..." : "Check Appointment"}
            </button>
          </form>

          {lookupMessage && (
            <p className="status-message status-error">{lookupMessage}</p>
          )}

          {lookupStatus && (
            <div className="status-result">
              <p>Your appointment status:</p>
              <span className={`status-badge status-${lookupStatus}`}>
                {getStatusLabel(lookupStatus)}
              </span>

              {lookupStatus === "pending" && (
                <p>Your request is waiting for the owner's response.</p>
              )}

              {lookupStatus === "approved" && (
                <p>Great news! Your appointment has been accepted.</p>
              )}

              {lookupStatus === "declined" && (
                <p>Your appointment request was declined. Please contact us if you need assistance.</p>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>©ssglam. All Rights Reserved.</p>

        <div className="social-links">
          <a
            href="https://www.instagram.com/ss_glam213?fqnt=MXB2dzJqeGN2bDZxcw=="
            target="_blank"
            rel="noreferrer"
          >
            Instagram
          </a>

          <a
            href="https://snapchat.com/t/6O0KAfj3"
            target="_blank"
            rel="noreferrer"
          >
            Snapchat
          </a>

          <a
            href="https://www.tiktok.com/@ss_glam?_r=1&_t=ZP-9C5AiCSsEPt"
            target="_blank"
            rel="noreferrer"
          >
            TikTok
          </a>

          <a
            href="https://l.instagram.com/?u=https%3A%2F%2Fwa.me%2F233267777895%2F&e=AUBidtjWQg7YzdUYEZS3cMxGD7MoPsKEn_cukn4E_bpCvGKAD_p_SrQYjY41uBUuDRd5ZWKtVZWjfr1Izam56K5AKbHiuCvm97tiHc_fHC39nPdmk-Zn38qhPQjbKGzcNIrNnubJKZyDCtcvU0AcFZEFWTXsseyN1J63m8nBycg"
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
