const formatTime = (seconds) => {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainingSeconds = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
};

export default function Timer({ timeRemaining }) {
  return <div className="timer"><span>Time remaining</span><strong>{formatTime(timeRemaining)}</strong></div>;
}
