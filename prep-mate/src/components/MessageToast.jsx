export default function MessageToast({ message, messageType = 'info' }) {
  if (!message) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        padding: '15px',
        borderRadius: '5px',
        color: 'white',
        zIndex: 1000,
        background: messageType === 'success' ? '#28a745' : 
                   messageType === 'error' ? '#dc3545' : '#007bff',
        maxWidth: '300px',
        wordWrap: 'break-word'
      }}
    >
      {message}
    </div>
  );
}
