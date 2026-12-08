
import { useState } from "react";
import "./App.css";
import logo from "./assets/ss-beauty-zone.png";

function App() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    service: "",
    date: "",
    time: "",
    notes: "",
  });

  const [message, setMessage] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setMessage(
      "This is a preview. Booking submission will be connected next."
    );
  }

  return (
    <div className="app">
      <header className="header">
        <img
          src={logo}
          alt="SS Beauty Zone Logo"
          className="brand-logo"
        />

        <span className="header-subtitle">
          Makeup & Lash Services
        </span>
      </header>

      <main className="booking-container">
        <div className="booking-heading">
          <p className="eyebrow">WELCOME TO SS BEAUTY ZONE</p>

          <h1>Book Your Beauty Appointment</h1>

          <p>
            Select your preferred appointment date and time
            and tell us a little about the service you need.
          </p>
        </div>

        <form className="booking-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              type="text"
              id="name"
              name="name"
              placeholder="Enter your full name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="phone">Contact Number</label>
            <input
              type="tel"
              id="phone"
              name="phone"
              placeholder="Enter your phone number"
              value={form.phone}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="service">Service Type</label>
            <select
              id="service"
              name="service"
              value={form.service}
              onChange={handleChange}
              required
            >
              <option value="">Select a service</option>
              <option value="Makeup">Makeup</option>
              <option value="Lash Service">Lash Service</option>
              <option value="Bridal Makeup">Bridal Makeup</option>
              <option value="Home Service">Home Service</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="date">Appointment Date</label>
              <input
                type="date"
                id="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="time">Preferred Time</label>
              <input
                type="time"
                id="time"
                name="time"
                value={form.time}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="notes">Additional Notes</label>
            <textarea
              id="notes"
              name="notes"
              rows="4"
              placeholder="Tell us more about the makeup or lash service you need..."
              value={form.notes}
              onChange={handleChange}
            />
          </div>

          <button type="submit" className="submit-button">
            Submit Appointment Request
          </button>

          {message && (
            <p className="form-message">{message}</p>
          )}
        </form>
      </main>

      <footer className="footer">
        © SS Beauty Zone · All rights reserved
      </footer>
    </div>
  );
}

export default App;
