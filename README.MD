# Personal Organizer Pro - Enhanced v2.0

![App Screenshot](https://via.placeholder.com/800x400?text=Personal+Organizer+Pro) <!-- Replace with actual screenshot if available -->

A comprehensive, offline-capable web application for managing personal finances, tasks, shopping lists, and more. Built with HTML, CSS, and JavaScript – no backend required. Data is stored locally in your browser for privacy and convenience.

## Description

Personal Organizer Pro is a single-page application (SPA) designed to help users track income/expenses, manage to-do lists, maintain shopping lists, and monitor budgets. It features a modern, responsive UI with dark mode, charts, notifications, and secure PIN locking. All data is persisted using browser local storage, with options for backup/restore and exports.

Developed by Santosh Phuyal as a personal productivity tool. Version 2.0 adds enhanced features like bulk actions, reminders, and improved dashboards.

## Features

### Core Features
- **Dashboard**: Overview stats, quick actions, budget progress, charts (income vs expense, category breakdown, 7-day trends), recent activities, upcoming tasks, and reminder alerts.
- **Income Tracker**: Add/edit income entries with categories, sources, amounts, notes, and file attachments. Filters, search, bulk import/export.
- **Spending Tracker**: Track expenses with descriptions, categories, payment methods, amounts, notes, and attachments. Auto-add from shopping list.
- **To-Do List**: Manage tasks with priorities (high/medium/low), categories, due dates, reminders, notes, and attachments. Mark complete; filters by status/priority.
- **Shopping List**: Add items with quantities, categories, estimated/actual prices, reminders, and notes. Mark purchased; auto-add to expenses.
- **Settings**: Customize categories, budget limits, currency, defaults, display options, notifications, theme, and PIN security.

### Advanced Features
- **Security**: PIN lock screen for app access.
- **Data Management**: Auto-save, undo/redo, JSON backup/restore (merge or replace), clear data, reset settings.
- **Notifications**: Browser push notifications for task/shopping reminders (configurable timing).
- **File Handling**: Upload/preview images/PDFs as attachments.
- **Bulk Operations**: Select multiple items for deletion; CSV bulk import.
- **Exports**: Excel, CSV, PDF for all data sections.
- **UI/UX**: Dark/light themes, responsive design, empty states, alerts, progress bars, badges, and animations.
- **Charts & Analytics**: Visual insights into finances and trends using Chart.js.
- **Offline Support**: Fully functional without internet; uses local storage.

## Installation and Usage

1. **Download the File**: Save the HTML file (e.g., `personal-organizer-pro.html`) to your local machine.
2. **Open in Browser**: Double-click the file or open it in any modern web browser (Chrome, Firefox, Edge recommended).
3. **Initial Setup**:
   - Set up a PIN in Settings for security (optional).
   - Customize categories, budget, and notifications as needed.
4. **Data Persistence**: All data is saved automatically in your browser's local storage. Use Backup/Restore for transfers.
5. **Notifications**: Enable in Settings and grant browser permission for reminders to work.
6. **Tips**:
   - Use Ctrl+Z / Ctrl+Y for undo/redo (or buttons in header).
   - Lock the app when not in use.
   - Export data regularly for backups.

No installation or dependencies required – it's a self-contained HTML file.

## Dependencies
- External CDNs (loaded via script tags):
  - Font Awesome 6.4.0 (icons)
  - Chart.js (charts)
  - jsPDF 2.5.1 (PDF export)
  - SheetJS (XLSX) 0.18.5 (Excel/CSV export)
- All are fetched from CDNs; no local installs needed.

## Browser Compatibility
- Tested on Chrome, Firefox, Edge (latest versions).
- Requires JavaScript enabled.
- Notifications require HTTPS or localhost (or grant permission manually).

## Developer Info
- **Developed by**: Santosh Phuyal
- **Email**: XYZ@gmail.com
- **Contact**: +977-123456789
- **Version**: 2.0 (2024)
- **License**: MIT License (free to use, modify, and distribute).

## Contributing
This is a personal project, but feel free to fork and submit pull requests on GitHub (if hosted). Suggestions welcome via email.

## License
MIT License

Copyright (c) 2024 Santosh Phuyal

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
