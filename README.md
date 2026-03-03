# Nexus Log Analyzer Dashboard 📊

![Log Analyzer Dashboard](https://img.shields.io/badge/Status-Active-success) ![Vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla-yellow) ![UI Design](https://img.shields.io/badge/UI-Glassmorphism-blue)

A stunning, premium, vanilla HTML/CSS/JS dashboard that allows users to upload log files, parses them, and visualizes the data through charts, metric cards, and a filterable log table.

## ✨ Features
- **Zero Dependencies (mostly)**: Built using pure HTML, CSS, and JavaScript. The only external libraries used are `Chart.js` for data visualization and Font Awesome for icons.
- **Premium Glassmorphism UI**: Beautiful dark mode aesthetic with animated background glow orbs, translucent panels, and responsive layouts.
- **Client-Side Parsing**: Logs are parsed entirely in the browser using the JavaScript File API. No server necessary!
- **Data Visualization**: Timeline bar chart displaying the frequency of Error, Warn, Info, and Debug logs over time.
- **Advanced Filtering**: Search globally across all log properties, or filter specifically by log levels.
- **Log generation**: Don't have a log file handy? Click "Load Sample Data" to generate 1,500 realistic log entries instantly to demo the dashboard.

## 🚀 Getting Started

### Prerequisites
You only need a modern web browser to run this application.

### Installation & Usage
1. Clone the repository:
   ```bash
   git clone https://github.com/rajshevde-01/log-analyzer.git
   ```
2. Navigate into the directory:
   ```bash
   cd log-analyzer
   ```
3. Since it's a vanilla project, simply open `index.html` in your favorite browser, or serve it using a local development server like `npx serve`:
   ```bash
   npx serve .
   ```
   Then navigate to `http://localhost:3000`.

## 📁 File Structure
- `index.html` - The core dashboard layout and HTML structure.
- `styles.css` - Custom CSS implementation including CSS variables, glassmorphism utilities, grid layouts, and micro-animations.
- `app.js` - Logic for file handling, RegEx log parsing, sample data generation, table pagination/filtering, and Chart.js integration.

## 📝 Log Format Support
The parser is designed to handle standard structured logs out of the box. It primarily looks for:
- **Timestamps** (e.g., ISO 8601 formats)
- **Levels** (`ERROR`, `WARN`, `INFO`, `DEBUG`)
- **Components/Services** enclosed in brackets or directly preceding the message
- **Message string**

If the parser cannot determine a specific timestamp, it will default to the current time, but it will still attempt to aggressively match the severity level globally.

---
*Developed as a demonstration of high-end frontend capabilities without full frameworks.*
