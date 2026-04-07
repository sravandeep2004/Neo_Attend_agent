/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: 'class', // Enable Class-based Dark Mode
    theme: {
        extend: {
            colors: {
                neo: {
                    // LIGHT MODE (Warm Cream)
                    bg: '#fdfbf7',
                    surface: '#ffffff',

                    // DARK MODE (Zinc Neutral - "Tasteful")
                    'dark-bg': '#09090b',      // Zinc 950
                    'dark-surface': '#18181b', // Zinc 900
                    'dark-border': '#27272a',  // Zinc 800
                    'dark-text': '#e4e4e7',    // Zinc 200

                    // BRAND (Shared)
                    navy: '#253c78',
                    blue: '#2b59c3',
                    cyan: '#00cfc1',
                    crm: '#ffeecf',
                    red: '#d62839',

                    text: '#1e293b',
                    subtext: '#64748b',
                    border: '#e2e8f0',
                }
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
