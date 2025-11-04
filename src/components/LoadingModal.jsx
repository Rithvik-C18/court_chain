import './LoadingModal.css';

function LoadingModal({ message }) {
  return (
    <div className="modal-backdrop">
      <div className="modal-content">
        <div className="spinner"></div>
        <p>{message}</p>
      </div>
    </div>
  );
}
export default LoadingModal;