CivicEye
CivicEye is an AI-powered civic hazard reporting platform for Indian cities. It helps citizens document local infrastructure and public-safety issues, assess reported hazards, and view reports on a public map.
Features
- Civic hazard reporting: Submit reports for potholes, damaged roads, exposed wires, broken streetlights, open manholes, garbage, and other issues.
- AI-assisted image analysis: Uses the Google Gemini API to analyse submitted hazard images and provide a severity assessment.
- Public hazard map: View public reports with their locations and status.
- Municipal information and grounding: Server endpoints provide Google Search and Google Maps grounding, with directory fallbacks for supported cities.
- Citizen accounts: Firebase Authentication is used for sign-in.
- Cloud data storage: Cloud Firestore stores user profiles and hazard reports.
- Complaint support: Includes a complaint-letter page to help citizens prepare a formal complaint.
Tech stack
- React 19 and TypeScript
- Vite
- Tailwind CSS
- Express
- Google Gemini API via @google/genai
- Firebase Authentication and Cloud Firestore
- Leaflet / React Leaflet and Three.js
Project structure
.
├── server.ts                   # Express server and API endpoints
├── package.json                # Dependencies and scripts
├── vite.config.ts              # Vite configuration
├── firebase-applet-config.json # Firebase app configuration
├── firestore.rules             # Firestore security rules
├── .env.example                # Environment variable template
└── src/
    ├── App.tsx
    ├── components/             # App pages and reusable UI components
    ├── data/                   # Sample hazard data
    ├── lib/                    # Firebase, Firestore and location helpers
    ├── three/                  # Three.js scene and hazard models
    └── types/                  # TypeScript types
Getting started
Prerequisites
- Node.js (a current LTS release is recommended)
- npm
- A Firebase project configured for Authentication and Cloud Firestore
- A Google Gemini API key for AI image analysis
- A Google Maps API key if you want to use the Google Maps integration
1. Clone the repository
git clone https://github.com/pushkarbpsvv-web/civiceye3.git
cd civiceye3
2. Install dependencies
npm install
3. Configure environment variables
Create a local .env file from the example:

Windows PowerShell
Copy-Item .env.example .env
macOS / Linux
cp .env.example .env
Set the values required by your deployment:
Variable	Purpose
GEMINI_API_KEY	Server-side key used for Gemini AI requests.
APP_URL	Base URL where the app is hosted.
VITE_GOOGLE_MAPS_API_KEY	Google Maps browser API key used by the frontend.


Do not commit real API keys or other secrets. Keep your local .env file out of version control.

The Firebase client configuration is read from firebase-applet-config.json. Make sure it points to the Firebase project you intend to use and that Authentication and Firestore are enabled.
4. Start the development server
npm run dev
The Express server starts the Vite development middleware. By default, the app is served at:
http://localhost:3000
You can check the server health at:
http://localhost:3000/api/health
5. Create a production frontend build
npm run build
The Vite production output is generated in the dist/ directory.
API endpoints
The Express server currently defines these endpoints:
Method	Endpoint	Purpose
GET	/api/health	Check server health.
POST	/api/analyze	Analyse a hazard image using Gemini.
POST	/api/grounding/search	Retrieve grounded civic information using Google Search.
POST	/api/grounding/maps	Retrieve grounded location information using Google Maps.
GET	/api/hazards	Read reports held by the server's in-memory list.
POST	/api/hazards	Add a report to the server's in-memory list.


Data storage note: The /api/hazards Express endpoints use an in-memory list, which is temporary and resets when the server restarts. The frontend also contains Firestore helpers for user profiles and public hazard reports. These are separate data paths.

Firestore security
The repository includes firestore.rules, firestore.rules.test.ts, and security_spec.md. Review and deploy the rules to your own Firebase project before using the app with real users or data.
Important security notes
- Never publish Gemini or other private API keys.
- Restrict browser API keys (including the Maps key) to the required APIs and application origins in Google Cloud.
- Review Firebase Authentication providers, Firestore rules, and authorized domains before deployment.
- Do not treat AI-generated hazard classifications or severity assessments as a substitute for an on-site inspection by the relevant authority.
Current project status
This repository contains both the React frontend and an Express server, along with Gemini and Firebase integration code. Actual functionality depends on correctly configuring the required API keys, Firebase project, and deployment environment.
License
No license file is currently included. Unless a license is added, the repository's code is not automatically granted an open-source license for reuse.
