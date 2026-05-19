# Taskflow - Modern To-Do List Application

A professional, fully interactive task management web application built with HTML5, CSS3, and Vanilla JavaScript. Designed to demonstrate strong frontend architecture, state management, and DOM manipulation skills.

## Features

- **Full CRUD Functionality**: Create, Read, Update, and Delete tasks efficiently.
- **Local Storage Persistence**: App state is automatically saved strictly in `window.localStorage`. Tasks remain intact even after closing the browser.
- **State Management**: Centralized JavaScript array acts as the single source of truth, synchronizing UI and storage instantly.
- **Dynamic Filtering System**: Instant sorting between All, Active, and Completed tasks.
- **Modern UI/UX**: 
  - CSS3 variables with fluid layout and animations.
  - Native Dark/Light mode depending on system preference with a manual override toggle.
  - Empty states, focus outlines, and accessible coloring.
- **Event Delegation**: Highly optimized DOM event listener architecture ensuring scalability and low memory overhead.
- **Advanced Features**: In-line task editing via double-click or button press, custom toast notifications, and easy "Clear Completed" functionality.

## Project Structure

```text
/project-root
│
├── index.html       # Semantic HTML5 layout and templates
├── /css
│   └── style.css    # Custom CSS3 styles, variables, mode specifics
├── /js
│   └── app.js       # Core application logic and state management
└── README.md        # Project documentation
```

## Setup & Running

This project requires zero dependencies to run. 

1. Simply clone the repository or download the files.
2. Open `index.html` in any modern web browser.
3. Start adding tasks!

## Technical Implementation Details

- **Responsive Design**: Utilizing media queries (`@media`), Flexible Box modules, and max-width thresholds ensuring proper padding and form rendering from Mobile devices up to 4K displays.
- **Accessibility (a11y)**: Usage of `aria-labels`, `aria-live="polite"` for dynamic lists, semantic tag structuring (`<header>`, `<main>`, `<section>`), and `sr-only` utility classes.
- **Security**: Added custom `escapeHTML` sanitation to prevent Cross-Site Scripting (XSS) threats when injecting dynamic task inputs into the DOM.
- **Performance**: Document Fragment API utilized for mass rendering updates and minimized CSS reflows via logical element hiding (`.hidden` class toggling).

## Developed for 

Showcasing robust foundational web development practices suitable for software engineering portfolios. No frameworks or external UI libraries were used.
