import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import ToastContainer from './components/Toast';
import HomePage from './pages/HomePage';
import TripPage from './pages/TripPage';
import AuthPage from './pages/AuthPage';
import NotFoundPage from './pages/NotFoundPage';
import './styles/global.css';

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/trip/:tripId" element={<TripPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
          <ToastContainer />
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
