export default function TopicCard({ topic, isSelected, onClick, className = '' }) {
  return (
    <div 
      className={`topicCard ${isSelected ? 'selected' : ''} ${className}`}
      onClick={() => onClick(topic)}
    >
      {topic}
    </div>
  );
}
