# 0xLearn Frontend

A React-based frontend application for the 0xLearn platform with Google OAuth integration.

## Setup Instructions

1. Clone the repository
```bash
git clone <repository-url>
cd learnai_frontend
```

2. Install dependencies
```bash
npm install
```

3. Environment Setup
Create a `.env` file in the root directory with the following variables:
```bash
REACT_APP_API_URL=http://localhost:9000
REACT_APP_GOOGLE_CLIENT_ID=your_google_client_id_here
```

4. Start the development server
```bash
npm start
```

The application will be available at `http://localhost:3000`

## Project Structure

```
src/
├── components/          # React components
│   ├── Login/          # Login related components
│   └── UserProfile/    # User profile components
├── context/            # React context providers
├── services/           # API services
├── config/             # Configuration files
└── App.js              # Main application component
```

## Features

- Google OAuth integration
- User profile display
- Secure authentication
- Responsive design

## Environment Variables

- `REACT_APP_API_URL`: Backend API URL
- `REACT_APP_GOOGLE_CLIENT_ID`: Google OAuth Client ID

## Available Scripts

- `npm start`: Runs the app in development mode
- `npm test`: Launches the test runner
- `npm run build`: Builds the app for production
- `npm run eject`: Ejects from create-react-app

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a new Pull Request
