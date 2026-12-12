import { useParams } from 'react-router-dom';

function TripPage() {
  const { tripId } = useParams();

  return (
    <div className="trip-page">
      <h2>Trip Dashboard</h2>
      <p>Trip ID: {tripId}</p>
      <p className="placeholder-text">Trip details will be implemented in upcoming milestones.</p>
    </div>
  );
}

export default TripPage;
