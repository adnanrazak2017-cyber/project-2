
export default async function handler(req, res) {
    if (req.method !== "POST") {
      return res.status(405).json({ error: "Method not allowed" });
    }
  
    try {
      const { name, phone, service, date, time, notes } = req.body;
  
      if (!name || !phone || !service || !date || !time) {
        return res.status(400).json({ error: "Missing booking details" });
      }
  
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "SS Glam <onboarding@resend.dev>",
          to: [process.env.BOOKING_NOTIFICATION_EMAIL],
          subject: "New Appointment Request - SS Glam",
          text: `
  A new appointment request has been submitted.
  
  Customer: ${name}
  Phone: ${phone}
  Service: ${service}
  Date: ${date}
  Time: ${time}
  Notes: ${notes || "None"}
          `,
        }),
      });
  
      const result = await response.json();
  
      if (!response.ok) {
        console.error("Resend error:", result);
        return res.status(500).json({ error: "Email could not be sent" });
      }
  
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Email notification error:", error);
      return res.status(500).json({ error: "Server error" });
    }
  }
  