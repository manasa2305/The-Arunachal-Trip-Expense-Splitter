import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import ToastContainer from './components/Toast';
import HomePage from './pages/HomePage';
import TripPage from './pages/TripPage';
import NotFoundPage from './pages/NotFoundPage';
import './styles/global.css';

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/trip/:tripId" element={<TripPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
        <ToastContainer />
      </Router>
    </ErrorBoundary>
  );
}

export default App;
