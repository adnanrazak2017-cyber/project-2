# Makeup Appointment Management System

A simple appointment management system designed to help a makeup and beauty business organize client booking requests and manage appointment availability.

**Partner:** Independent beauty business (name withheld) · **Partner's role:** To be confirmed  
**Team:** Adnan Abdul Razak Iddrisu · **Course:** CMP 464/343 Product 2 · **Last updated:** December 8, 2026  
**Live demo:** To be added

---

## 1. About the Partner

My project partner operates a beauty business that provides makeup and hair services for different occasions. Her clients currently contact her through WhatsApp to inquire about appointments and arrange bookings.

Her business handles regular appointments as well as home-service and bridal-service bookings. Her current booking process involves checking appointment availability, communicating booking requirements, collecting deposits where required, sending policy forms, and recording confirmed appointments.

Through this project, I want to understand how she currently manages her appointments and identify an opportunity to make the process easier and more organized.

---

## 2. Discovery Log

### Conversation #1 · [Confirm date] · WhatsApp/messages · Business owner

- **Their goals:** Improve the management of appointments, particularly home-service and bridal-service bookings.
- **How the work happens today:** Clients contact her through WhatsApp to check availability. They provide their requested service and preferred time. For home-service appointments, an advance deposit is required. After payment, she sends the client a policy form. Once the client completes it, she records the appointment details in her notes.
- **Pain points (how often · what it costs):** Unexpected walk-ins and home-service appointments create challenges when managing the schedule. She reports spending a few hours managing bookings, depending on the situation. The exact frequency and time spent still need clarification.
- **Tools they use now:** WhatsApp and personal notes for checking availability and recording appointments.
- **What they've tried / wish existed:** Her previous experience with appointment management tools and her preferred improvements need further clarification. She expressed interest in improving home-service and bridal-service management.
- **Best quote:** "All booking appointments are made through WhatsApp."

---

## 3. Workflow Map (Today)

The following diagram represents the current booking process described by my project partner.

```mermaid
flowchart TD
    A["Client contacts business through WhatsApp"] --> B["Client asks about availability"]
    B --> C["Business checks personal notes"]
    C --> D["Client provides service and preferred time"]
    D --> E{"Home service?"}
    E -->|Yes| F["Advance deposit required"]
    E -->|No| G["Payment or booking arrangements"]
    F --> H["Client receives policy form"]
    G --> H
    H --> I["Client completes policy form"]
    I --> J["Business records appointment in notes"]
    J --> K["Appointment is scheduled"]
```

---

## 4. Problem Statement

## 4. Problem Statement

My project partner currently manages client appointments through WhatsApp and personal notes. Clients must contact her to ask about availability, and she has to manually check her records before confirming appointments.

This process can make appointment management time-consuming because booking requests, availability, and confirmed appointments are handled manually.

I want to create a simple appointment management system that allows clients to view available dates and submit booking requests while giving my project partner a central place to manage requests, confirm appointments, and update her availability.

## 5. Existing vs Desired Solutions

## 5. Existing vs Desired Solutions

### Existing Solution

My project partner currently uses WhatsApp to receive appointment requests and personal notes to keep track of confirmed bookings. Clients have to contact her directly to check availability, and she manually manages appointment requests and updates her records.

### Desired Solution

I want to create a simple appointment management website where:

- Clients can view available dates and times without having to contact her first.
- Clients can select a service and preferred appointment time.
- Clients can enter their name and contact number.
- Clients can use a notes section to briefly describe the service they want.
- My project partner can view incoming requests and client details in one dashboard.
- She can approve or decline appointment requests.
- She can view confirmed appointments in one place.
- She can mark dates and times as unavailable to prevent scheduling conflicts.

The goal is to make the booking process more organized and reduce the amount of manual appointment management.

## 6. Features & Benefits

## 6. Features & Benefits

### Client Features

- View available appointment dates and time slots.
- Select a preferred appointment date and time.
- Choose the type of service they want.
- Enter their full name and contact number.
- Add a short note describing the service they need.
- Submit an appointment request.
- Receive an email confirmation when their appointment is approved.

### Business Owner Features

- Access a simple appointment management dashboard.
- Choose which days to accept appointments.
- Set the number of appointments available for each day.
- Create specific appointment time slots.
- Mark individual dates or times as unavailable.
- View incoming appointment requests and client details.
- Approve or decline appointment requests.
- View and manage confirmed appointments.

### Benefits

- Makes it easier for clients to request appointments.
- Reduces the need for clients to contact the business just to check availability.
- Helps organize appointment requests and confirmed bookings.
- Gives the business owner control over her daily schedule.
- Helps prevent scheduling conflicts and double bookings.
- Reduces manual work involved in managing appointments.

## 7. Tech Stack & Architecture

## 7. Tech Stack & Architecture

### Technology Stack

- **React:** To build the client booking page and business owner dashboard.
- **Vite:** To set up and run the React application.
- **CSS:** To style the application and make it responsive on phones and computers.
- **Firebase Realtime Database:** To store appointment requests, confirmed bookings, and available time slots.
- **Firebase Authentication:** To secure the business owner's dashboard.

### Application Architecture

The application will have two main views: a client booking page and a private business owner dashboard.

Clients will use the booking page to view available appointment slots and submit requests with their contact information and service details. The requests will be stored in Firebase.

The business owner will use the dashboard to manage availability, review appointment requests, and approve or decline bookings. Changes to availability and appointment status will be reflected in the booking page.

The application will be built as a mobile-friendly web application that can be accessed through a link on phones and computers.

## 8. Solution Brief

## 8. Solution Brief

I plan to develop a simple, mobile-friendly appointment management website for my project partner's beauty business.

The website will have two main views. The client booking page will allow clients to view available dates and times, select a service, enter their name and contact number, add a short description of what they need, and submit an appointment request.

The business owner will have a private dashboard where she can manage her availability, choose the days and times she wants to accept appointments, set the number of available appointment slots, and review incoming requests. She will also be able to approve or decline requests and manage confirmed appointments.

Once an appointment is approved, the selected time slot will no longer appear as available to other clients.

My goal is to create a straightforward system that makes appointment scheduling easier for both the business owner and her clients without adding unnecessary features.

## 9. Demo

To be added during development.

## 10. Partner Feedback

To be completed after my partner tests the application.

## 11. Team

| Teammate | What I did |
|---|---|
| Adnan Abdul Razak Iddrisu | Partner discovery, project planning, development and testing |

## 12. What I Learned

To be completed throughout the project and after the final demonstration.